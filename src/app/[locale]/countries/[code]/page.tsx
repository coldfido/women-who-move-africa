import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getPublishedNomineesForCountryCode } from "@/lib/nominee-public";

export default async function CountryNomineesPage({
  params,
}: {
  params: Promise<{ locale: string; code: string }>;
}) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("countries");

  const result = await getPublishedNomineesForCountryCode(code);
  if (!result) notFound();

  const { country, nominees } = result;

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mt-0 mb-2 text-3xl sm:text-4xl">
        {t("title", { country: country.name })}
      </h1>
      {nominees.length === 0 ? (
        <p className="text-lg text-earth/80">{t("empty")}</p>
      ) : (
        <ul className="m-0 mt-6 list-none p-0 flex flex-col gap-3">
          {nominees.map((n) => (
            <li key={n.id}>
              <Link
                href={`/nominees/${n.slug}`}
                className="flex items-center gap-4 rounded border border-sand bg-white/70 px-4 py-3 no-underline hover:border-forest"
              >
                {n.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={n.photoUrl}
                    alt=""
                    className="h-14 w-14 rounded object-cover"
                    width={56}
                    height={56}
                  />
                ) : (
                  <div
                    className="h-14 w-14 rounded bg-sand"
                    aria-hidden
                  />
                )}
                <div>
                  <p className="m-0 font-display text-lg text-earth">{n.fullName}</p>
                  {n.town ? (
                    <p className="m-0 text-sm text-earth/70">{n.town}</p>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}