import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSettings, isNominationsOpen } from "@/lib/settings";
import { routing, type AppLocale } from "@/i18n/routing";
import { NominationForm } from "@/components/nominate/NominationForm";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

type PageProps = {
  params: Promise<{ locale: string }>;
};

export default async function NominatePage({ params }: PageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as AppLocale)) {
    notFound();
  }
  setRequestLocale(locale);

  const t = await getTranslations("nominate");
  const settings = await getSettings();
  const open = isNominationsOpen(settings);

  if (!open) {
    return (
      <article className="mx-auto max-w-xl px-4 py-12">
        <h1 className="font-display text-3xl text-earth">{t("closedTitle")}</h1>
        <p className="mt-4 text-earth/90 leading-relaxed">{t("closedBody")}</p>
      </article>
    );
  }

  const [countries, categories] = await Promise.all([
    prisma.country.findMany({
      where: { live: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.category.findMany({
      orderBy: [{ awardGroup: "asc" }, { sortOrder: "asc" }],
      select: {
        id: true,
        slug: true,
        nameEn: true,
        nameFr: true,
        awardGroup: true,
        isPeoplesChoice: true,
      },
    }),
  ]);

  type CategoryRow = (typeof categories)[number];
  // People's Choice is public voting only — not a nomination checkbox.
  const nominationCategories = categories
    .filter((c: CategoryRow) => !c.isPeoplesChoice)
    .map(({ isPeoplesChoice: _pc, ...rest }: CategoryRow) => rest);

  return (
    <div className="bg-cream min-h-full">
      <div className="mx-auto max-w-xl px-4 pt-10">
        <h1 className="font-display text-3xl text-earth sm:text-4xl">{t("title")}</h1>
      </div>
      <NominationForm
        countries={countries}
        categories={nominationCategories}
        locale={locale}
      />
    </div>
  );
}