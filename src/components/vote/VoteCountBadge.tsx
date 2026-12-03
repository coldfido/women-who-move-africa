"use client";

import { useEffect, useState } from "react";
import type { PublicVoteCount } from "@/lib/settings";

const TIER_LABEL: Record<"rising" | "strong" | "leading", string> = {
  rising: "Rising support",
  strong: "Strong support",
  leading: "Leading",
};

type Props = {
  nomineeId: string;
  labels?: {
    live?: (count: number) => string;
  };
};

export function VoteCountBadge({ nomineeId, labels }: Props) {
  const [data, setData] = useState<PublicVoteCount | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/votes/public-count?nomineeId=${encodeURIComponent(nomineeId)}`);
        if (!res.ok) return;
        const json = (await res.json()) as PublicVoteCount;
        if (!cancelled) setData(json);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [nomineeId]);

  if (!data || data.mode === "hidden") return null;

  if (data.mode === "live") {
    const text = labels?.live?.(data.count) ?? `${data.count.toLocaleString()} votes`;
    return (
      <p className="m-0 text-sm font-semibold text-hibiscus" aria-live="polite">
        {text}
      </p>
    );
  }

  return (
    <p className="m-0 text-sm font-semibold text-hibiscus" aria-live="polite">
      {TIER_LABEL[data.tier]}
    </p>
  );
}