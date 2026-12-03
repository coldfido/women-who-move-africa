"use client";

import { useTranslations } from "next-intl";
import type { AdminRole } from "@prisma/client";
import { Link } from "@/i18n/navigation";

export function AdminNav({ role }: { role: AdminRole }) {
  const t = useTranslations("admin");
  const isSiteAdmin = role === "admin";

  const links = [
    { href: "/admin" as const, label: t("navOverview") },
    { href: "/admin/nominations" as const, label: t("navNominations") },
    { href: "/admin/votes" as const, label: t("navVotes") },
    ...(isSiteAdmin
      ? ([
          { href: "/admin/settings" as const, label: t("navSettings") },
          { href: "/admin/admins" as const, label: t("navAdmins") },
        ] as const)
      : []),
  ];

  return (
    <nav className="flex flex-wrap gap-2" aria-label={t("navLabel")}>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className="rounded-md border border-sand bg-white px-3 py-2 text-sm font-medium text-forest no-underline hover:bg-sand/40"
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
