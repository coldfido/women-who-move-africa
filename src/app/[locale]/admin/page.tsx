import { setRequestLocale } from "next-intl/server";
import { readAdminSession } from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { AdminMagicLinkForm } from "@/components/admin/AdminMagicLinkForm";

export default async function AdminLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readAdminSession();
  if (session) {
    redirect({ href: "/admin/nominations", locale });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <AdminMagicLinkForm />
    </div>
  );
}