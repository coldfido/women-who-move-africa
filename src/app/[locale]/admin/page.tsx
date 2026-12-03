import { NominationStatus } from "@prisma/client";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type AdminSession, readAdminSession } from "@/lib/admin-auth";
import { getAdminSettingsDashboard } from "@/lib/admin-settings-dashboard";
import { AdminMagicLinkForm } from "@/components/admin/AdminMagicLinkForm";
import { AdminBar } from "@/components/admin/AdminBar";
import { Link } from "@/i18n/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const STATUS_ORDER: NominationStatus[] = [
  "new",
  "shortlisted",
  "consent_pending",
  "verified",
  "rejected",
];

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const sessionMaybe = await readAdminSession();
  if (!sessionMaybe) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <AdminMagicLinkForm />
      </div>
    );
  }

  const session = sessionMaybe as AdminSession;
  const dash = await getAdminSettingsDashboard();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <AdminBar email={session.email} role={session.role} />
      <h1 className="mt-0 mb-2 text-3xl text-[var(--forest)]">{t("overviewTitle")}</h1>
      <p className="mb-8 text-muted-foreground">{t("overviewSubtitle")}</p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("fieldPhase")}</CardTitle>
            <CardDescription>{t("overviewPhaseHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant="secondary">{t(`phase_${dash.settings.phase}`)}</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("overviewNominations")}</CardTitle>
            <CardDescription>
              {dash.nominationsOpen ? t("overviewOpen") : t("overviewClosed")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="m-0 list-none space-y-1 p-0 text-sm">
              {STATUS_ORDER.map((status) => (
                <li key={status} className="flex justify-between gap-2">
                  <span>{t(`status_${status}`)}</span>
                  <span className="font-medium tabular-nums">
                    {dash.nominationCounts[status] ?? 0}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("overviewPublished")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="m-0 text-3xl font-semibold tabular-nums text-[var(--forest)]">
              {dash.publishedNomineeCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("votes")}</CardTitle>
            <CardDescription>
              {dash.votingOpen ? t("overviewOpen") : t("overviewClosed")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="m-0 text-3xl font-semibold tabular-nums text-[var(--forest)]">
              {dash.voteCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold text-[var(--forest)]">{t("overviewQuickLinks")}</h2>
        <ul className="m-0 flex flex-wrap gap-3 list-none p-0">
          <li>
            <Link href="/admin/nominations" className="text-primary font-medium hover:underline">
              {t("navNominations")}
            </Link>
          </li>
          <li>
            <Link href="/admin/votes" className="text-primary font-medium hover:underline">
              {t("navVotes")}
            </Link>
          </li>
          {session.role === "admin" ? (
            <>
              <li>
                <Link href="/admin/settings" className="text-primary font-medium hover:underline">
                  {t("navSettings")}
                </Link>
              </li>
              <li>
                <Link href="/admin/admins" className="text-primary font-medium hover:underline">
                  {t("navAdmins")}
                </Link>
              </li>
            </>
          ) : null}
        </ul>
      </section>
    </div>
  );
}