"use client";

import { useCallback, useState } from "react";
import { TurnstileWidget } from "@/components/turnstile/TurnstileWidget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Labels = {
  title: string;
  email: string;
  sendCode: string;
  code: string;
  confirm: string;
  success: string;
  successBody: string;
  alreadyVoted: string;
  invalidCode: string;
  closed: string;
  hibiscusNote: string;
  genericError: string;
  rateLimited: string;
  captcha: string;
};

type Props = {
  nomineeId: string;
  nomineeName: string;
  votingOpen: boolean;
  labels: Labels;
};

type Step = "email" | "code" | "success";

export function VotePanel({ nomineeId, nomineeName, votingOpen, labels }: Props) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onTurnstile = useCallback((token: string | null) => {
    setTurnstileToken(token);
  }, []);

  if (!votingOpen) {
    return (
      <Card className="border-sand">
        <CardContent className="pt-6">
          <p className="m-0 text-muted-foreground">{labels.closed}</p>
        </CardContent>
      </Card>
    );
  }

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/votes/request-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          nomineeId,
          turnstileToken,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 409 && data.error === "already_voted") {
        setError(labels.alreadyVoted);
        return;
      }
      if (res.status === 429) {
        setError(labels.rateLimited);
        return;
      }
      if (data.error === "captcha") {
        setError(labels.captcha);
        return;
      }
      if (!res.ok) {
        setError(labels.genericError);
        return;
      }
      setStep("code");
    } catch {
      setError(labels.genericError);
    } finally {
      setBusy(false);
    }
  }

  async function confirmVote(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/votes/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, nomineeId, code }),
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 409 && data.error === "already_voted") {
        setError(labels.alreadyVoted);
        return;
      }
      if (!res.ok) {
        setError(
          data.error === "invalid_code" ? labels.invalidCode : labels.genericError,
        );
        return;
      }
      setStep("success");
    } catch {
      setError(labels.genericError);
    } finally {
      setBusy(false);
    }
  }

  if (step === "success") {
    return (
      <Card className="border-2 border-hibiscus">
        <CardHeader>
          <CardTitle className="font-display text-xl text-hibiscus">
            {labels.success.replace("{name}", nomineeName)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="m-0 text-earth/85">{labels.successBody}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2 border-hibiscus/40">
      <CardHeader className="pb-2">
        <p className="m-0 text-xs font-bold uppercase tracking-wide text-hibiscus">
          {labels.hibiscusNote}
        </p>
        <CardTitle className="font-display text-2xl">{labels.title}</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <p className="mb-3 text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        {step === "email" ? (
          <form onSubmit={requestCode} className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor="vote-email">{labels.email}</Label>
              <Input
                id="vote-email"
                type="email"
                className="min-h-12 text-base"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <TurnstileWidget onToken={onTurnstile} />
            <Button
              type="submit"
              className="min-h-12 bg-hibiscus text-white hover:bg-hibiscus/90"
              disabled={busy || (!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken)}
            >
              {labels.sendCode}
            </Button>
          </form>
        ) : (
          <form onSubmit={confirmVote} className="flex flex-col gap-4">
            <p className="m-0 text-sm text-muted-foreground">{email}</p>
            <div className="space-y-2">
              <Label htmlFor="vote-code">{labels.code}</Label>
              <Input
                id="vote-code"
                type="text"
                className="min-h-12 text-base tracking-widest"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </div>
            <Button
              type="submit"
              className="min-h-12 bg-hibiscus text-white hover:bg-hibiscus/90"
              disabled={busy}
            >
              {labels.confirm}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
