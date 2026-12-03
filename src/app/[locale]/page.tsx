import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const brand = await getTranslations("brand");

  return (
    <section className="relative overflow-hidden">
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at 20% 0%, color-mix(in srgb, var(--marigold) 35%, transparent), transparent 55%), radial-gradient(ellipse at 90% 20%, color-mix(in srgb, var(--sand) 80%, transparent), transparent 50%), linear-gradient(180deg, var(--cream), color-mix(in srgb, var(--sand) 40%, var(--cream)))",
        }}
      />
      <div className="mx-auto flex min-h-[75dvh] max-w-5xl flex-col justify-center gap-6 px-4 py-16">
        <p className="font-display m-0 text-4xl text-earth sm:text-6xl">{brand("name")}</p>
        <h1 className="m-0 max-w-2xl text-2xl font-semibold text-earth sm:text-3xl">
          {t("headline")}
        </h1>
        <p className="m-0 max-w-xl text-lg text-earth/85">{t("supporting")}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/nominate" className="btn btn-primary">
            {t("ctaNominate")}
          </Link>
          <Link href="/about" className="btn btn-secondary">
            {t("ctaLearn")}
          </Link>
        </div>
      </div>
    </section>
  );
}
