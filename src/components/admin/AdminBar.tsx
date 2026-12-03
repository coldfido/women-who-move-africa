"use client";

import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { AdminRole } from "@prisma/client";
import { AdminNav } from "@/components/admin/AdminNav";
import { Button } from "@/components/ui/button";

export function AdminBar({ email, role }: { email: string; role: AdminRole }) {
  const t = useTranslations("admin");
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  return (
    <header className="mb-8 space-y-4 border-b border-[var(--sand)] pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-sm text-[color-mix(in_srgb,var(--earth)_70%,transparent)]">
          <span className="font-semibold text-[var(--forest)]">{t("signedInAs")}</span>{" "}
          {email}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void logout()}>
          {t("logout")}
        </Button>
      </div>
      <AdminNav role={role} />
    </header>
  );
}