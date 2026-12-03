import { NominationStatus } from "@prisma/client";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { type AdminSession, readAdminSession } from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { prisma } from "@/lib/db";
import { buildNominationListWhere } from "@/lib/admin-nominations";
import { AdminBar } from "@/components/admin/AdminBar";
import { AdminNominationFilters } from "@/components/admin/AdminNominationFilters";
import { Link } from "@/i18n/navigation";

function parseStatus(raw: string | undefined): NominationStatus | undefined {
  const allowed: NominationStatus[] = [
    "new",
    "shortlisted",
    "consent_pending",
    "verified",
    "rejected",
  ];
  if (!raw) return undefined;
  return allowed.includes(raw as NominationStatus) ? (raw as NominationStatus) : undefined;
}

export default async function AdminNominationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ country?: string; status?: string; category?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const sp = await searchParams;

  const sessionMaybe = await readAdminSession();
  if (!sessionMaybe) {
    redirect({ href: "/admin", locale });
  }
  const session = sessionMaybe as AdminSession;

  const filters = {
    countryId: sp.country,
    status: parseStatus(sp.status),
    categoryId: sp.category,
  };

  const [countries, categories, nominations] = await Promise.all([
    prisma.country.findMany({ orderBy: { name: "asc" } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.nomination.findMany({
      where: buildNominationListWhere(session, filters),
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        country: true,
        categories: { include: { category: true } },
        nominee: { select: { published: true } },
      },
    }),
  ]);

  const countryOptions =
    session.role === "coordinator" && session.countryId
      ? countries.filter((c) => c.id === session.countryId)
      : countries;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <AdminBar email={session.email} role={session.role} />
      <h1 className="mt-0 mb-6 text-3xl text-[var(--forest)]">{t("queue")}</h1>

      <Suspense fallback={null}>
        <AdminNominationFilters countries={countryOptions} categories={categories} />
      </Suspense>

      <div className="hidden overflow-x-auto rounded-lg border border-[var(--sand)] bg-white md:block">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="bg-[color-mix(in_srgb,var(--sand)_50%,white)]">
            <tr>
              <th className="p-3 font-semibold">{t("field_fullName")}</th>
              <th className="p-3 font-semibold">{t("country")}</th>
              <th className="p-3 font-semibold">{t("status")}</th>
              <th className="p-3 font-semibold">{t("category")}</th>
              <th className="p-3 font-semibold">{t("submitted")}</th>
            </tr>
          </thead>
          <tbody>
            {nominations.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[color-mix(in_srgb,var(--earth)_60%,transparent)]">
                  {t("emptyQueue")}
                </td>
              </tr>
            ) : (
              nominations.map((n) => (
                <tr key={n.id} className="border-t border-[var(--sand)] hover:bg-[color-mix(in_srgb,var(--cream)_80%,white)]">
                  <td className="p-3">
                    <Link href={`/admin/nominations/${n.id}`} className="font-semibold">
                      {n.fullName}
                    </Link>
                    {n.nominee?.published ? (
                      <span className="ml-2 text-xs text-[var(--forest)]">({t("publishedLabel")})</span>
                    ) : null}
                  </td>
                  <td className="p-3">{n.country.name}</td>
                  <td className="p-3">{t(`status_${n.status}`)}</td>
                  <td className="p-3">
                    {n.categories.map((c) => c.category.nameEn).join(", ")}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {n.createdAt.toLocaleDateString(locale)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ul className="mt-6 space-y-3 md:hidden">
        {nominations.map((n) => (
          <li key={n.id} className="rounded-lg border border-[var(--sand)] bg-white p-4">
            <Link href={`/admin/nominations/${n.id}`} className="text-lg font-semibold">
              {n.fullName}
            </Link>
            <p className="m-0 mt-1 text-sm">
              {n.country.name} · {t(`status_${n.status}`)}
            </p>
            <p className="m-0 text-sm text-[color-mix(in_srgb,var(--earth)_65%,transparent)]">
              {n.categories.map((c) => c.category.nameEn).join(", ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}