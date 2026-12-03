import { getTranslations, setRequestLocale } from "next-intl/server";
import { type AdminSession, readAdminSession } from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { AdminBar } from "@/components/admin/AdminBar";
import { AdminUsersManager } from "@/components/admin/AdminUsersManager";

export default async function AdminAdminsPage({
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

  const countries = await prisma.country.findMany({
    where: { live: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <AdminBar email={session.email} role={session.role} />
      <h1 className="mt-0 mb-2 text-3xl text-[var(--forest)]">{t("adminsTitle")}</h1>
      <p className="mb-8 text-muted-foreground">{t("adminsSubtitle")}</p>
      <AdminUsersManager currentUserId={session.userId} countries={countries} />
    </div>
  );
}