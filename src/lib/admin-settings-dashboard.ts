import { NominationStatus, type Settings } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSettings, isNominationsOpen, isVotingOpen } from "@/lib/settings";

export type AdminSettingsDashboard = {
  settings: Settings;
  nominationsOpen: boolean;
  votingOpen: boolean;
  publishedNomineeCount: number;
  nominationCounts: Partial<Record<NominationStatus, number>>;
  voteCount: number;
  resendConfigured: boolean;
};

export async function getAdminSettingsDashboard(): Promise<AdminSettingsDashboard> {
  const settings = await getSettings();

  const [statusGroups, publishedNomineeCount, voteCount] = await Promise.all([
    prisma.nomination.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.nominee.count({ where: { published: true } }),
    prisma.vote.count({ where: { voidedAt: null } }),
  ]);

  const nominationCounts: Partial<Record<NominationStatus, number>> = {};
  for (const row of statusGroups) {
    nominationCounts[row.status] = row._count._all;
  }

  return {
    settings,
    nominationsOpen: isNominationsOpen(settings),
    votingOpen: isVotingOpen(settings),
    publishedNomineeCount,
    nominationCounts,
    voteCount,
    resendConfigured: Boolean(process.env.RESEND_API_KEY),
  };
}

export function serializeSettingsForClient(settings: Settings) {
  return {
    id: settings.id,
    phase: settings.phase,
    showVoteCounts: settings.showVoteCounts,
    nominationsOpenAt: settings.nominationsOpenAt?.toISOString() ?? null,
    nominationsCloseAt: settings.nominationsCloseAt?.toISOString() ?? null,
    votingOpenAt: settings.votingOpenAt?.toISOString() ?? null,
    votingCloseAt: settings.votingCloseAt?.toISOString() ?? null,
    updatedAt: settings.updatedAt.toISOString(),
  };
}