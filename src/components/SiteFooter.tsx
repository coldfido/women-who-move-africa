import { getTranslations } from "next-intl/server";

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="site-footer">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0">{t("rights")}</p>
        <p className="m-0 text-earth/80">
          {t("foundingPartner")}: <span className="font-semibold">{t("empowerDale")}</span>
        </p>
      </div>
    </footer>
  );
}
