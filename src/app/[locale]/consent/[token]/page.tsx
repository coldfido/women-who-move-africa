import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ConsentAgreeForm } from "@/components/admin/ConsentAgreeForm";

export default async function ConsentPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("consent");

  const nomination = await prisma.nomination.findUnique({
    where: { consentToken: token },
    select: { fullName: true, consentAt: true },
  });
  if (!nomination) notFound();

  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mt-0 text-3xl text-[var(--forest)]">{t("title")}</h1>
      <p className="text-lg">
        {t("body")} <strong>{nomination.fullName}</strong>
      </p>
      {nomination.consentAt ? (
        <p className="text-lg">{t("done")}</p>
      ) : (
        <ConsentAgreeForm token={token} />
      )}
    </article>
  );
}