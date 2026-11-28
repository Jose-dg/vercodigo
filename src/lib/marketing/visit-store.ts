import "server-only";

import { Prisma } from "@prisma/client";
import { z } from "zod";

import prisma from "@/lib/prisma";
import { bogotaDayRange } from "./visit-report";

const campaignToken = (max: number) => z.string().max(max).regex(/^[a-z0-9][a-z0-9_-]*$/i);

export const visitSchema = z.object({
  id: z.uuid(),
  visitorId: z.uuid(),
  page: z.enum(["/", "/empresas"]),
  source: campaignToken(120).optional(),
  medium: campaignToken(120).optional(),
  campaign: campaignToken(160).optional(),
  referrer: z.string().max(253).regex(/^[a-z0-9.-]+\.[a-z0-9-]+$/i).optional(),
}).strict();

export async function recordMarketingVisit(input: z.infer<typeof visitSchema>, signedIn: boolean, occurredAt = new Date()) {
  const referrer = input.referrer?.toLowerCase();
  const external = referrer && referrer !== "vercode.me" && !referrer.endsWith(".vercode.me") ? referrer : undefined;
  try {
    await prisma.$transaction([
      prisma.marketingVisitor.createMany({
        data: [{ id: input.visitorId, firstSeenAt: occurredAt }], skipDuplicates: true,
      }),
      prisma.marketingPageVisit.create({
        data: {
          id: input.id, visitorId: input.visitorId, occurredAt, page: input.page, signedIn,
          source: input.source?.toLowerCase() ?? external, medium: input.medium?.toLowerCase(), campaign: input.campaign,
        },
        select: { id: true },
      }),
    ]);
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    // A repeated request is successful only if its view was already stored.
    const existing = await prisma.marketingPageVisit.findUnique({ where: { id: input.id }, select: { id: true } });
    if (!existing) throw error;
  }
}

export async function getDailyMarketingVisits(day: unknown) {
  const range = bogotaDayRange(day);
  const { gte, lt } = range;
  const occurredAt = { gte, lt };
  const active = { visits: { some: { occurredAt } } };
  const pagesQuery = prisma.marketingPageVisit.groupBy({ by: ["page"], where: { occurredAt }, _count: { _all: true } });
  const channelsQuery = prisma.marketingPageVisit.groupBy({
    by: ["source", "medium", "campaign"], where: { occurredAt }, _count: { _all: true },
    orderBy: [{ _count: { id: "desc" } }, { source: "asc" }, { medium: "asc" }, { campaign: "asc" }], take: 25,
  });
  const [views, visitors, newVisitors, signedInVisitors, newAccounts, leads, pages, channels] = await prisma.$transaction([
    prisma.marketingPageVisit.count({ where: { occurredAt } }),
    prisma.marketingVisitor.count({ where: active }),
    prisma.marketingVisitor.count({ where: { ...active, firstSeenAt: { gte, lt } } }),
    prisma.marketingVisitor.count({ where: { visits: { some: { occurredAt, signedIn: true } } } }),
    prisma.user.count({ where: { createdAt: { gte, lt } } }),
    prisma.marketingLead.count({ where: { submittedAt: { gte, lt } } }),
    pagesQuery,
    channelsQuery,
  ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  return { ...range, views, visitors, newVisitors, returningVisitors: visitors - newVisitors, signedInVisitors, newAccounts, leads, pages, channels };
}
