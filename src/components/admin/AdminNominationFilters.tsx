"use client";

import { useRouter, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { NominationStatus } from "@prisma/client";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

  const ALL = "__all__";

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== ALL) params.set(key, value);
    else params.delete(key);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function current(key: string) {
    return searchParams.get(key) ?? ALL;
  }

  return (
    <section
      className="mb-6 grid gap-4 rounded-lg border border-[var(--sand)] bg-white p-4 sm:grid-cols-3"
      aria-label={t("filters")}
    >
      <div className="mb-0 space-y-2">
        <Label htmlFor="filter-country">{t("country")}</Label>
        <Select value={current("country")} onValueChange={(v) => update("country", v ?? ALL)}>
          <SelectTrigger id="filter-country" className="w-full">
            <SelectValue placeholder={t("all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t("all")}</SelectItem>
              {countries.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="mb-0 space-y-2">
        <Label htmlFor="filter-status">{t("status")}</Label>
        <Select value={current("status")} onValueChange={(v) => update("status", v ?? ALL)}>
          <SelectTrigger id="filter-status" className="w-full">
            <SelectValue placeholder={t("all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t("all")}</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {t(`status_${s}`)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="mb-0 space-y-2">
        <Label htmlFor="filter-category">{t("category")}</Label>
        <Select value={current("category")} onValueChange={(v) => update("category", v ?? ALL)}>
          <SelectTrigger id="filter-category" className="w-full">
            <SelectValue placeholder={t("all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL}>{t("all")}</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nameEn}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </section>
  );
}