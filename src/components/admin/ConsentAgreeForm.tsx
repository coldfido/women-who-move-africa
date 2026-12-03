"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-lg">{t("done")}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {error ? <p className="text-destructive">{t("invalid")}</p> : null}
      <Button
        type="button"
        className="min-h-12"
        disabled={loading}
        onClick={() => void agree()}
      >
        {t("agree")}
      </Button>
    </div>
  );
}
