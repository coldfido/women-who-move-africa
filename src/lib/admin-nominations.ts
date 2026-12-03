import { NominationStatus, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { consentRequestEmail, sendEmail } from "@/lib/email";
import { generateToken, slugify } from "@/lib/hash";
import type { AdminSession } from "@/lib/admin-auth";
import { nominationVisibilityWhere } from "@/lib/admin-auth";

export const nominationDetailInclude = {
  country: true,
  categories: { include: { category: true } },
  nominee: true,
} satisfies Prisma.NominationInclude;

export async function findAdminNomination(id: string, session: AdminSession) {
  return prisma.nomination.findFirst({
    where: { id, ...nominationVisibilityWhere(session) },
    include: nominationDetailInclude,
  });
}

export async function uniqueNomineeSlug(baseName: string): Promise<string> {
  let base = slugify(baseName);
  if (!base) base = "nominee";
  let candidate = base;
  let suffix = 0;
  while (await prisma.nominee.findUnique({ where: { slug: candidate } })) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export async function ensureConsentToken(nominationId: string): Promise<string> {
  const row = await prisma.nomination.findUnique({
    where: { id: nominationId },
    select: { consentToken: true },
  });
  if (row?.consentToken) return row.consentToken;
  const token = generateToken(24);
  await prisma.nomination.update({
    where: { id: nominationId },
    data: { consentToken: token },
  });
  return token;
}

export function consentPageUrl(token: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base}/consent/${token}`;
}

export async function sendNominationConsentRequest(nomination: {
  id: string;
  email: string | null;
  fullName: string;
  consentToken: string | null;
}): Promise<{ emailed: boolean; consentUrl: string }> {
  const token = nomination.consentToken ?? (await ensureConsentToken(nomination.id));
  const consentUrl = consentPageUrl(token);
  if (nomination.email) {
    const mail = consentRequestEmail({
      nomineeName: nomination.fullName,
      consentUrl,
    });
    await sendEmail({ to: nomination.email, ...mail });
    return { emailed: true, consentUrl };
  }
  return { emailed: false, consentUrl };
}

export async function createNomineeFromNomination(
  nominationId: string,
  session: AdminSession,
) {
  const nomination = await findAdminNomination(nominationId, session);
  if (!nomination) return { error: "not_found" as const };
  if (nomination.status !== NominationStatus.verified) {
    return { error: "not_verified" as const };
  }
  if (!nomination.consentAt) return { error: "no_consent" as const };
  if (nomination.nominee) return { error: "already_exists" as const, nominee: nomination.nominee };

  const slug = await uniqueNomineeSlug(nomination.fullName);
  const categoryIds = nomination.categories.map((c) => c.categoryId);

  const nominee = await prisma.$transaction(async (tx) => {
    const created = await tx.nominee.create({
      data: {
        nominationId: nomination.id,
        slug,
        fullName: nomination.fullName,
        countryId: nomination.countryId,
        region: nomination.region,
        town: nomination.town || null,
        organization: nomination.organization,
        whatSheDoes: nomination.whatSheDoes,
        whoBenefits: nomination.whoBenefits,
        beneficiariesApprox: nomination.beneficiariesApprox,
        yearsActive: nomination.yearsActive,
        jobsOrIncomeCreated: nomination.jobsOrIncomeCreated,
        whyHer: nomination.whyHer,
        specificAchievement: nomination.specificAchievement,
        mediaLinks: nomination.mediaLinks,
        socialOrWebsite: nomination.socialOrWebsite,
        languages: nomination.languages,
        photoUrl: nomination.photoUrl,
        consentAt: nomination.consentAt ?? new Date(),
        published: false,
      },
    });
    if (categoryIds.length > 0) {
      await tx.nomineeCategory.createMany({
        data: categoryIds.map((categoryId) => ({
          nomineeId: created.id,
          categoryId,
        })),
      });
    }
    return created;
  });

  return { nominee };
}

export type AdminNominationListFilters = {
  countryId?: string;
  status?: NominationStatus;
  categoryId?: string;
};

export function buildNominationListWhere(
  session: AdminSession,
  filters: AdminNominationListFilters,
): Prisma.NominationWhereInput {
  const where: Prisma.NominationWhereInput = {
    ...nominationVisibilityWhere(session),
  };
  if (filters.countryId) where.countryId = filters.countryId;
  if (filters.status) where.status = filters.status;
  if (filters.categoryId) {
    where.categories = { some: { categoryId: filters.categoryId } };
  }
  return where;
}