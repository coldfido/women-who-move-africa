import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  consumeMagicLink,
  createAdminSessionToken,
  setAdminSessionCookie,
} from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";

export default async function AdminVerifyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const { token } = await searchParams;

  if (token?.trim()) {
    const user = await consumeMagicLink(token.trim());
    if (user) {
      const sessionToken = await createAdminSessionToken(user);
      await setAdminSessionCookie(sessionToken);
      redirect({ href: "/admin/nominations", locale });
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 text-center">
      <h1 className="text-2xl text-[var(--forest)]">{t("verifyFailed")}</h1>
      <p className="text-lg">{t("verifyFailedBody")}</p>
      <Link href="/admin" className="btn btn-primary mt-4">
        {t("signIn")}
      </Link>
    </div>
  );
}