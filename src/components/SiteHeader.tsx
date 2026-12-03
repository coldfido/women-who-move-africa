import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function SiteHeader() {
  const t = await getTranslations("nav");
  const brand = await getTranslations("brand");

  return (
    <header className="border-b border-sand bg-cream/90 backdrop-blur-sm sticky top-0 z-40">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-display text-xl text-earth no-underline sm:text-2xl">
          {brand("name")}
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-base">
          <Link href="/nominate" className="text-forest no-underline hover:underline">
            {t("nominate")}
          </Link>
          <Link href="/countries" className="text-forest no-underline hover:underline">
            {t("countries")}
          </Link>
          <Link href="/about" className="text-forest no-underline hover:underline">
            {t("about")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
