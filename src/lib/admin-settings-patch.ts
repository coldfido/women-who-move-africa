import { AppPhase, ShowVoteCounts } from "@prisma/client";
import { z } from "zod";

/** Accept ISO timestamps with or without explicit offset / ms. */
const isoDateOrNull = z.union([
  z.string().datetime({ offset: true }),
  z.string().datetime(),
  z.null(),
]);

export const adminSettingsPatchSchema = z
  .object({
    phase: z.nativeEnum(AppPhase).optional(),
    showVoteCounts: z.nativeEnum(ShowVoteCounts).optional(),
    nominationsOpenAt: isoDateOrNull.optional(),
    nominationsCloseAt: isoDateOrNull.optional(),
    votingOpenAt: isoDateOrNull.optional(),
    votingCloseAt: isoDateOrNull.optional(),
  })
  .strict();

export type AdminSettingsPatch = z.infer<typeof adminSettingsPatchSchema>;

export function mapSettingsPatchToData(
  patch: AdminSettingsPatch,
): Record<string, Date | null | AppPhase | ShowVoteCounts> {
  const out: Record<string, Date | null | AppPhase | ShowVoteCounts> = {};
  if (patch.phase !== undefined) out.phase = patch.phase;
  if (patch.showVoteCounts !== undefined) out.showVoteCounts = patch.showVoteCounts;
  if (patch.nominationsOpenAt !== undefined) {
    out.nominationsOpenAt = patch.nominationsOpenAt
      ? new Date(patch.nominationsOpenAt)
      : null;
  }
  if (patch.nominationsCloseAt !== undefined) {
    out.nominationsCloseAt = patch.nominationsCloseAt
      ? new Date(patch.nominationsCloseAt)
      : null;
  }
  if (patch.votingOpenAt !== undefined) {
    out.votingOpenAt = patch.votingOpenAt ? new Date(patch.votingOpenAt) : null;
  }
  if (patch.votingCloseAt !== undefined) {
    out.votingCloseAt = patch.votingCloseAt ? new Date(patch.votingCloseAt) : null;
  }
  return out;
}