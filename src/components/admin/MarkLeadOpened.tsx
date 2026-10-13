"use client";

import { startTransition, useEffect } from "react";
import { markLeadOpened } from "@/actions/leadAdmin";

/**
 * Moves a NEW lead to IN_REVIEW the first time an admin actually views it. Done
 * from the browser rather than during render, so a link prefetch can't trigger
 * it. The action revalidates the page, which brings in the new status and log.
 */
export function MarkLeadOpened({ leadId }: { leadId: string }) {
  useEffect(() => {
    startTransition(async () => {
      await markLeadOpened(leadId);
    });
  }, [leadId]);
  return null;
}
