import { NominationStatus } from "@prisma/client";
import { z } from "zod";

const statusSchema = z.nativeEnum(NominationStatus);

export const adminNominationPatchSchema = z
  .object({
    adminNotes: z.string().max(20000).nullable().optional(),
    status: statusSchema.optional(),
    requestConsent: z.boolean().optional(),
    fullName: z.string().min(1).max(200).optional(),
    region: z.string().max(200).nullable().optional(),
    town: z.string().max(200).optional(),
    phone: z.string().max(80).nullable().optional(),
    email: z.union([z.string().email().max(200), z.literal(""), z.null()]).optional(),
    languages: z.string().max(500).nullable().optional(),
    photoUrl: z.union([z.string().max(2000), z.literal(""), z.null()]).optional(),
    organization: z.string().max(300).nullable().optional(),
    whatSheDoes: z.string().min(1).max(20000).optional(),
    whoBenefits: z.string().max(20000).nullable().optional(),
    beneficiariesApprox: z.string().max(200).nullable().optional(),
    yearsActive: z.string().max(200).nullable().optional(),
    jobsOrIncomeCreated: z.string().max(200).nullable().optional(),
    whyHer: z.string().min(1).max(20000).optional(),
    specificAchievement: z.string().max(20000).nullable().optional(),
    mediaLinks: z.string().max(20000).nullable().optional(),
    socialOrWebsite: z.string().max(500).nullable().optional(),
  })
  .strict();

export type AdminNominationPatch = z.infer<typeof adminNominationPatchSchema>;

export function mapPatchToNominationData(
  data: AdminNominationPatch,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const nullable = (v: string | null | undefined) =>
    v === undefined ? undefined : v === "" ? null : v;

  if (data.adminNotes !== undefined) out.adminNotes = data.adminNotes;
  if (data.status !== undefined) out.status = data.status;
  if (data.fullName !== undefined) out.fullName = data.fullName;
  if (data.region !== undefined) out.region = data.region;
  if (data.town !== undefined) out.town = data.town;
  if (data.phone !== undefined) out.phone = data.phone;
  if (data.email !== undefined) out.email = nullable(data.email as string | null);
  if (data.languages !== undefined) out.languages = data.languages;
  if (data.photoUrl !== undefined) out.photoUrl = nullable(data.photoUrl as string | null);
  if (data.organization !== undefined) out.organization = data.organization;
  if (data.whatSheDoes !== undefined) out.whatSheDoes = data.whatSheDoes;
  if (data.whoBenefits !== undefined) out.whoBenefits = data.whoBenefits;
  if (data.beneficiariesApprox !== undefined) {
    out.beneficiariesApprox = data.beneficiariesApprox;
  }
  if (data.yearsActive !== undefined) out.yearsActive = data.yearsActive;
  if (data.jobsOrIncomeCreated !== undefined) {
    out.jobsOrIncomeCreated = data.jobsOrIncomeCreated;
  }
  if (data.whyHer !== undefined) out.whyHer = data.whyHer;
  if (data.specificAchievement !== undefined) {
    out.specificAchievement = data.specificAchievement;
  }
  if (data.mediaLinks !== undefined) out.mediaLinks = data.mediaLinks;
  if (data.socialOrWebsite !== undefined) out.socialOrWebsite = data.socialOrWebsite;

  return out;
}