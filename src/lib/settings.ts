import { AppPhase, ShowVoteCounts, type Settings } from "@prisma/client";
import { prisma } from "@/lib/db";

export async function getSettings(): Promise<Settings> {
  const existing = await prisma.settings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.settings.create({
    data: {
      id: 1,
      phase: AppPhase.coming_soon,
      showVoteCounts: ShowVoteCounts.hidden,
    },
  });
}

export function isNominationsOpen(settings: Settings, now = new Date()): boolean {
  if (settings.phase !== AppPhase.nominations_open) return false;
  if (settings.nominationsOpenAt && now < settings.nominationsOpenAt) return false;
  if (settings.nominationsCloseAt && now > settings.nominationsCloseAt) return false;
  return true;
}

export function isVotingOpen(settings: Settings, now = new Date()): boolean {
  if (settings.phase !== AppPhase.voting_open) return false;
  if (settings.votingOpenAt && now < settings.votingOpenAt) return false;
  if (settings.votingCloseAt && now > settings.votingCloseAt) return false;
  return true;
}

export type PublicVoteCount =
  | { mode: "hidden" }
  | { mode: "tiers"; tier: "rising" | "strong" | "leading" }
  | { mode: "live"; count: number };

export function formatPublicVoteCount(
  mode: ShowVoteCounts,
  count: number,
): PublicVoteCount {
  if (mode === ShowVoteCounts.hidden) return { mode: "hidden" };
  if (mode === ShowVoteCounts.live) return { mode: "live", count };
  if (count >= 500) return { mode: "tiers", tier: "leading" };
  if (count >= 100) return { mode: "tiers", tier: "strong" };
  return { mode: "tiers", tier: "rising" };
}
