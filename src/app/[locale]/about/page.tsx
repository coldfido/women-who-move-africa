import { getTranslations, setRequestLocale } from "next-intl/server";

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mt-0 mb-4 text-3xl sm:text-4xl">{t("title")}</h1>
      <p className="text-lg">{t("body")}</p>
      <p className="text-lg font-semibold">{t("event")}</p>
      <h2 className="mt-10 text-2xl">{t("partnerHeading")}</h2>
      <p className="text-lg">{t("partnerBody")}</p>
    </article>
  );
}
