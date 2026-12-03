"use client";

import { useRouter, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { NominationStatus } from "@prisma/client";

type CountryOption = { id: string; name: string };
type CategoryOption = { id: string; nameEn: string };

const STATUSES: NominationStatus[] = [
  "new",
  "shortlisted",
  "consent_pending",
  "verified",
  "rejected",
];

export function AdminNominationFilters({
  countries,
  categories,
}: {
  countries: CountryOption[];
  categories: CategoryOption[];
}) {
  const t = useTranslations("admin");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <section
      className="mb-6 grid gap-4 rounded-lg border border-[var(--sand)] bg-white p-4 sm:grid-cols-3"
      aria-label={t("filters")}
    >
      <div className="field mb-0">
        <label htmlFor="filter-country">{t("country")}</label>
        <select
          id="filter-country"
          value={searchParams.get("country") ?? ""}
          onChange={(e) => update("country", e.target.value)}
        >
          <option value="">{t("all")}</option>
          {countries.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field mb-0">
        <label htmlFor="filter-status">{t("status")}</label>
        <select
          id="filter-status"
          value={searchParams.get("status") ?? ""}
          onChange={(e) => update("status", e.target.value)}
        >
          <option value="">{t("all")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status_${s}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="field mb-0">
        <label htmlFor="filter-category">{t("category")}</label>
        <select
          id="filter-category"
          value={searchParams.get("category") ?? ""}
          onChange={(e) => update("category", e.target.value)}
        >
          <option value="">{t("all")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameEn}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}