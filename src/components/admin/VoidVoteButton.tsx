"use client";

import { useState } from "react";

type Props = {
  voteId: string;
  canVoid: boolean;
  labels: { voidVote: string; voidReason: string; save: string };
};

export function VoidVoteButton({ voteId, canVoid, labels }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canVoid || done) {
    return done ? <span className="text-earth/60">Voided</span> : null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/votes/${voteId}/void`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) {
        setError("Could not void vote");
        return;
      }
      setDone(true);
      setOpen(false);
    } catch {
      setError("Could not void vote");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-secondary text-sm !min-h-10" onClick={() => setOpen(true)}>
        {labels.voidVote}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="text-sm font-semibold">{labels.voidReason}</label>
      <input
        type="text"
        required
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="min-h-10 rounded border border-sand px-2"
      />
      {error ? <p className="m-0 text-terracotta text-sm">{error}</p> : null}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary text-sm !min-h-10" disabled={busy}>
          {labels.save}
        </button>
        <button type="button" className="btn btn-secondary text-sm !min-h-10" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}