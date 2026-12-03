"use client";

import { useCallback, useState } from "react";
import { TurnstileWidget } from "@/components/turnstile/TurnstileWidget";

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
      <aside className="rounded border border-sand bg-white/80 p-5">
        <p className="m-0 text-earth/80">{labels.closed}</p>
      </aside>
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
      <aside className="rounded border-2 border-hibiscus bg-white p-5">
        <p className="m-0 font-display text-xl text-hibiscus">
          {labels.success.replace("{name}", nomineeName)}
        </p>
        <p className="mt-2 mb-0 text-earth/85">{labels.successBody}</p>
      </aside>
    );
  }

  return (
    <aside className="rounded border-2 border-hibiscus/40 bg-white p-5">
      <p className="m-0 mb-1 text-xs font-bold uppercase tracking-wide text-hibiscus">
        {labels.hibiscusNote}
      </p>
      <h2 className="mt-0 mb-4 text-2xl">{labels.title}</h2>

      {error ? (
        <p className="mb-3 text-terracotta" role="alert">
          {error}
        </p>
      ) : null}

      {step === "email" ? (
        <form onSubmit={requestCode} className="flex flex-col gap-3">
          <div className="field mb-0">
            <label htmlFor="vote-email">{labels.email}</label>
            <input
              id="vote-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <TurnstileWidget onToken={onTurnstile} />
          <button
            type="submit"
            className="btn btn-hibiscus"
            disabled={busy || (!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken)}
          >
            {labels.sendCode}
          </button>
        </form>
      ) : (
        <form onSubmit={confirmVote} className="flex flex-col gap-3">
          <p className="m-0 text-sm text-earth/80">{email}</p>
          <div className="field mb-0">
            <label htmlFor="vote-code">{labels.code}</label>
            <input
              id="vote-code"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </div>
          <button type="submit" className="btn btn-hibiscus" disabled={busy}>
            {labels.confirm}
          </button>
        </form>
      )}
    </aside>
  );
}