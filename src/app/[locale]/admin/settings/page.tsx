import { getTranslations, setRequestLocale } from "next-intl/server";
import { type AdminSession, readAdminSession } from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { getAdminSettingsDashboard, serializeSettingsForClient } from "@/lib/admin-settings-dashboard";
import { AdminBar } from "@/components/admin/AdminBar";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const sessionMaybe = await readAdminSession();
  if (!sessionMaybe) {
    redirect({ href: "/admin", locale });
  }
  const session = sessionMaybe as AdminSession;
  if (session.role !== "admin") {
    redirect({ href: "/admin", locale });
  }

  const dash = await getAdminSettingsDashboard();
  const settings = serializeSettingsForClient(dash.settings);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <AdminBar email={session.email} role={session.role} />
      <h1 className="mt-0 mb-2 text-3xl text-[var(--forest)]">{t("settingsTitle")}</h1>
      <p className="mb-8 text-muted-foreground">{t("settingsSubtitle")}</p>
      <SettingsForm
        initial={{
          phase: settings.phase,
          showVoteCounts: settings.showVoteCounts,
          nominationsOpenAt: settings.nominationsOpenAt,
          nominationsCloseAt: settings.nominationsCloseAt,
          votingOpenAt: settings.votingOpenAt,
          votingCloseAt: settings.votingCloseAt,
        }}
        prep={{
          publishedNomineeCount: dash.publishedNomineeCount,
          resendConfigured: dash.resendConfigured,
        }}
      />
    </div>
  );
}