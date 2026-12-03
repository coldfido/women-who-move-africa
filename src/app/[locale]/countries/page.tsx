import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getLiveCountriesWithNomineeCounts } from "@/lib/nominee-public";

export default async function CountriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("countries");

  const countries = await getLiveCountriesWithNomineeCounts();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mt-0 mb-8 text-3xl sm:text-4xl">{t("allTitle")}</h1>
      <ul className="m-0 list-none p-0 flex flex-col gap-3">
        {countries.map((c) => (
          <li key={c.id}>
            <Link
              href={`/countries/${c.code.toLowerCase()}`}
              className="flex items-center justify-between gap-4 rounded border border-sand bg-white/70 px-4 py-3 no-underline hover:border-forest"
            >
              <span className="font-semibold text-earth">{c.name}</span>
              <span className="text-sm text-earth/75">
                {c.publishedNomineeCount}{" "}
                {c.publishedNomineeCount === 1 ? "nominee" : "nominees"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}