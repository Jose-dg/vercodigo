"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { trackOfferAction } from "@/lib/marketing/browser-analytics";

export const OFFER_SELECTION = "vercode:offer-selection";

export function OfferLink({ offer, selection, ...props }: Omit<ComponentProps<typeof Link>, "onClick"> & {
  offer: string;
  selection?: { field: "interest" | "campaign"; value: string };
}) {
  return <Link {...props} onClick={(event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (selection) window.dispatchEvent(new CustomEvent(OFFER_SELECTION, { detail: selection }));
    trackOfferAction("offer_click", offer);
  }} />;
}
