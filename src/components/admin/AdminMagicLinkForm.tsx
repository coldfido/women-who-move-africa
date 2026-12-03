"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export function AdminMagicLinkForm() {
  const t = useTranslations("admin");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/admin/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-lg border border-[var(--sand)] bg-white p-6 shadow-sm">
      <h1 className="mt-0 text-3xl text-[var(--forest)]">{t("title")}</h1>
      {sent ? (
        <p className="text-lg">{t("signInSent")}</p>
      ) : (
        <form onSubmit={(e) => void submit(e)}>
          <div className="field">
            <label htmlFor="admin-email">{t("emailLabel")}</label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {t("signIn")}
          </button>
        </form>
      )}
    </div>
  );
}