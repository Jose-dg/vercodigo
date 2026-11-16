/**
 * Credits the company wallet for top-ups that DevDiem reports as credited.
 *
 * DevDiem owns the collection (who paid, review, confirmation); this service
 * owns only the wallet entry. It is idempotent: the unique
 * WalletTransaction.gatewayTransactionId makes a second credit of the same
 * top-up impossible, and the acknowledgement tells DevDiem the entry exists
 * (DevDiem reports any credited top-up left unacknowledged).
 */
import { Prisma } from '@prisma/client';

import { companyIdFromCommercialAccountCode } from '@/lib/devdiem/fulfillment';
import prisma from '@/lib/prisma';
import {
    acknowledgeTopUp,
    getTopUp,
    listPendingTopUps,
    listTopUps,
    type TopUp,
} from '@/lib/devdiem/stored-value';
import { AppError } from '@/lib/errors';
import { creditedAmountOf, shortTopUpReference, topUpWalletReference } from '@/lib/wallet/topups';

import { recharge } from './wallet.service';

/**
 * The bank transfer behind a credited top-up was already credited to this
 * wallet by hand. It is never credited twice and never acknowledged: it stays
 * pending in DevDiem (platform view, health monitor) until a person resolves it.
 */
export class TopUpAlreadyCreditedError extends Error {
    constructor(public readonly topUpId: string, public readonly bankReference: string) {
        super(`La transferencia ${bankReference} de la recarga ${shortTopUpReference(topUpId)} ya fue abonada manualmente`);
        this.name = 'TopUpAlreadyCreditedError';
    }
}


async function findCredit(topUpId: string) {
    return prisma.walletTransaction.findUnique({ where: { gatewayTransactionId: topUpId } });
}

/** Records the wallet entry for one credited top-up and acknowledges it. */
export async function creditTopUp(companyId: string, topUp: TopUp, actorId?: string) {
    if (topUp.state !== 'credited') return null;
    let entry = await findCredit(topUp.id);
    if (!entry) {
        // The movement takes the time DevDiem confirmed the payment. Without it
        // the credit waits for the next sync instead of using the current time.
        const confirmedAt = topUp.credited_at ? new Date(topUp.credited_at) : null;
        if (!confirmedAt || Number.isNaN(confirmedAt.getTime())) {
            throw new Error(`DevDiem reportó la recarga ${topUp.id} acreditada sin credited_at`);
        }
        const externalReference = topUpWalletReference(topUp);
        try {
            ({ transaction: entry } = await recharge({
                companyId,
                amount: creditedAmountOf(topUp),
                occurredAt: confirmedAt,
                occurredAtSource: 'GATEWAY_CONFIRMATION',
                method: 'BRE_B',
                gatewayTransactionId: topUp.id,
                externalReference,
                description: `Recarga Bre-B ${shortTopUpReference(topUp.id)}`,
                actorId,
            }));
        } catch (error) {
            // A concurrent sync credited it first: the unique index kept one entry.
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                entry = await findCredit(topUp.id);
            } else if (
                error instanceof AppError
                && error.code === 'CONFLICT'
                && (error.details as { externalReference?: string } | undefined)?.externalReference === externalReference
            ) {
                // Same bank reference already in the wallet: it was credited by hand.
                throw new TopUpAlreadyCreditedError(topUp.id, externalReference);
            } else {
                throw error;
            }
        }
    }
    if (entry && !topUp.partner_acknowledged_at) {
        await acknowledgeTopUp(companyId, topUp.id, entry.id);
    }
    return entry;
}

/** Reads one top-up from DevDiem and credits it if it became credited. */
export async function syncTopUp(companyId: string, topUpId: string, actorId?: string): Promise<TopUp> {
    const topUp = await getTopUp(companyId, topUpId);
    await creditTopUp(companyId, topUp, actorId);
    return topUp;
}

/**
 * Recovery used before statement closing: every credited top-up DevDiem still
 * sees as not acknowledged gets its wallet entry (or just the acknowledgement).
 */
export async function syncPendingCredits(companyIds: string[]) {
    const stats = { companies: 0, credited: 0, errors: 0 };
    for (const companyId of companyIds) {
        stats.companies += 1;
        try {
            for (const topUp of await listTopUps(companyId, { pendingCredit: true })) {
                await creditTopUp(companyId, topUp);
                stats.credited += 1;
            }
        } catch (error) {
            stats.errors += 1;
            console.error('[wallet-topups] sync failed for company', companyId, error);
        }
    }
    return stats;
}

const TOPUPS_ENABLED_KEY = 'WALLET_TOPUPS_ENABLED';

/**
 * Las recargas por pasarela se habilitan como decisión de negocio, en base de datos
 * (SystemConfig WALLET_TOPUPS_ENABLED = 'true'), cuando DevDiem tiene el canal listo.
 * Apagadas: no se ofrece el botón y el cierre de estados de cuenta no consulta DevDiem.
 */
export async function topUpsEnabled(): Promise<boolean> {
    const row = await prisma.systemConfig.findUnique({ where: { key: TOPUPS_ENABLED_KEY } });
    return row?.value === 'true';
}

/**
 * Records every top-up DevDiem already credited for the company before a
 * statement closes its period. false when they could not be verified; true
 * when top-ups are not configured for this deployment (nothing can be pending).
 */
export async function syncCreditedTopUpsBeforeClosing(companyId: string): Promise<boolean> {
    if (!(await topUpsEnabled())) return true;
    const stats = await syncPendingCredits([companyId]);
    return stats.errors === 0;
}

export type TopUpStateWebhook = {
    event_id: string;
    type: 'topup.state_changed';
    topup_id: string;
    account_code: string;
    state: string;
};

export function parseTopUpStateWebhook(body: unknown): TopUpStateWebhook | null {
    if (!body || typeof body !== 'object') return null;
    const row = body as Record<string, unknown>;
    if (
        row.type !== 'topup.state_changed'
        || typeof row.event_id !== 'string'
        || typeof row.topup_id !== 'string'
        || typeof row.account_code !== 'string'
        || typeof row.state !== 'string'
    ) {
        return null;
    }
    return row as TopUpStateWebhook;
}

/**
 * DevDiem says a top-up was decided. The hint is never trusted for money: the
 * top-up is re-read from DevDiem and credited through the same idempotent
 * path as the sync job, so a replayed or forged-but-signed event cannot
 * credit anything DevDiem does not report as credited.
 */
export async function handleTopUpStateWebhook(event: TopUpStateWebhook) {
    const companyId = companyIdFromCommercialAccountCode(event.account_code);
    if (!companyId) return { ok: false as const, reason: 'unknown_account' };
    const company = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } });
    if (!company) return { ok: false as const, reason: 'unknown_company' };
    const topUp = await syncTopUp(company.id, event.topup_id);
    return { ok: true as const, state: topUp.state };
}

/** One top-up that still needs someone, for the platform's wallets page. */
export type PlatformPendingTopUp = {
    topUpId: string;
    reference: string;
    companyId: string | null;
    companyName: string;
    /** under_review: finance has to approve it. credited: approved but not recorded here (needs a person). */
    state: string;
    needsAttention: boolean;
    amount: number;
    creditedAmount: number | null;
    currency: string;
    bankReference: string | null;
    reportedAt: string | null;
    evidenceCount: number;
    reviewUrl: string;
};

/**
 * Top-ups waiting for approval (or approved and not recorded here) across
 * every company, oldest first. Read-only: approval happens in the staff
 * console, which reviewUrl opens.
 */
export async function listPlatformPendingTopUps(): Promise<PlatformPendingTopUp[]> {
    const pending = await listPendingTopUps();
    const companyIds = [...new Set(
        pending.map((topUp) => companyIdFromCommercialAccountCode(topUp.account_code)).filter((id): id is string => Boolean(id)),
    )];
    const companies = await prisma.company.findMany({
        where: { id: { in: companyIds } },
        select: { id: true, name: true },
    });
    const names = new Map(companies.map((company) => [company.id, company.name]));
    return pending.map((topUp) => {
        const companyId = companyIdFromCommercialAccountCode(topUp.account_code);
        return {
            topUpId: topUp.id,
            reference: shortTopUpReference(topUp.id),
            companyId,
            companyName: (companyId && names.get(companyId)) || topUp.account_code,
            state: topUp.state,
            needsAttention: topUp.state === 'credited',
            amount: Number(topUp.amount),
            creditedAmount: topUp.credited_amount != null ? Number(topUp.credited_amount) : null,
            currency: topUp.currency,
            bankReference: topUp.bank_reference ?? null,
            reportedAt: topUp.reported_at ?? null,
            evidenceCount: topUp.evidence_count ?? 0,
            reviewUrl: topUp.review_url,
        };
    });
}
