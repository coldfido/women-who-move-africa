"use client";

import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export function AdminBar({ email }: { email: string }) {
  const t = useTranslations("admin");
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sand)] pb-4">
      <p className="m-0 text-sm text-[color-mix(in_srgb,var(--earth)_70%,transparent)]">
        <span className="font-semibold text-[var(--forest)]">{t("signedInAs")}</span>{" "}
        {email}
      </p>
      <button type="button" className="btn btn-secondary text-sm" onClick={() => void logout()}>
        {t("logout")}
      </button>
    </header>
  );
}