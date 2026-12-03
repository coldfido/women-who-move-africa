import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { type AdminSession, readAdminSession } from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { findAdminNomination } from "@/lib/admin-nominations";
import { AdminBar } from "@/components/admin/AdminBar";
import { AdminNominationDetail } from "@/components/admin/AdminNominationDetail";

export default async function AdminNominationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const sessionMaybe = await readAdminSession();
  if (!sessionMaybe) {
    redirect({ href: "/admin", locale });
  }
  const session = sessionMaybe as AdminSession;

  const nomination = await findAdminNomination(id, session);
  if (!nomination) notFound();

  const payload = {
    id: nomination.id,
    status: nomination.status,
    fullName: nomination.fullName,
    region: nomination.region,
    town: nomination.town,
    phone: nomination.phone,
    email: nomination.email,
    languages: nomination.languages,
    photoUrl: nomination.photoUrl,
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
    adminNotes: nomination.adminNotes,
    consentAt: nomination.consentAt?.toISOString() ?? null,
    consentToken: nomination.consentToken,
    createdAt: nomination.createdAt.toISOString(),
    nominatorName: nomination.nominatorName,
    nominatorContact: nomination.nominatorContact,
    relationship: nomination.relationship,
    country: nomination.country,
    categories: nomination.categories,
    nominee: nomination.nominee
      ? {
          id: nomination.nominee.id,
          slug: nomination.nominee.slug,
          published: nomination.nominee.published,
        }
      : null,
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <AdminBar email={session.email} role={session.role} />
      <AdminNominationDetail nomination={payload} />
    </div>
  );
}