"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export function ConsentAgreeForm({ token }: { token: string }) {
  const t = useTranslations("consent");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function agree() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/consent/${encodeURIComponent(token)}`, {
        method: "POST",
      });
      if (!res.ok) {
        setError(true);
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return <p className="text-lg">{t("done")}</p>;
  }

  return (
    <div>
      {error ? <p className="text-[var(--terracotta)]">{t("invalid")}</p> : null}
      <button type="button" className="btn btn-primary" disabled={loading} onClick={() => void agree()}>
        {t("agree")}
      </button>
    </div>
  );
}