import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const amount = z.union([z.number(), z.string().trim().min(1)]);
const idempotencyKey = z.string().trim().min(8).max(100);
const code = z.string().trim().min(12).max(200);

export const buyerSchema = z
    .object({ name: optionalText(120), phone: optionalText(30), email: z.string().trim().email().max(160).optional().nullable().or(z.literal("")) })
    .optional();
export const paymentSchema = z.object({ method: optionalText(40), reference: optionalText(120) }).optional();

export const issueSchema = z.object({
    storeId: z.string().trim().optional().nullable(),
    amount,
    expiresAt: z.coerce.date().optional().nullable(),
    buyer: buyerSchema,
    payment: paymentSchema,
    idempotencyKey,
});

export const activateSchema = issueSchema.extend({ code });
export const lookupSchema = z.object({ code });
export const redeemSchema = z.object({
    code,
    amount,
    storeId: z.string().trim().optional().nullable(),
    reference: optionalText(120),
    idempotencyKey,
});
export const statusSchema = z.object({ action: z.enum(["freeze", "unfreeze", "cancel"]), reason: z.string().trim().min(3).max(300) });
export const reverseSchema = z.object({ reason: z.string().trim().min(3).max(300) });
export const settingsSchema = z.object({ validityMonths: z.number().int().min(1).max(60) });
export const batchSchema = z.object({ companyId: z.string().trim().min(1), quantity: z.number().int().min(1).max(500) });
