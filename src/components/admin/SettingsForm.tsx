"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { AppPhase, ShowVoteCounts } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { VotePrepChecklist } from "./VotePrepChecklist";

const PHASES: AppPhase[] = [
  "coming_soon",
  "nominations_open",
  "verification",
  "profiles_published",
  "voting_open",
  "results",
];

const COUNT_MODES: ShowVoteCounts[] = ["hidden", "tiers", "live"];

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

type SettingsShape = {
  phase: AppPhase;
  showVoteCounts: ShowVoteCounts;
  nominationsOpenAt: string | null;
  nominationsCloseAt: string | null;
  votingOpenAt: string | null;
  votingCloseAt: string | null;
};

export function SettingsForm({
  initial,
  prep,
}: {
  initial: SettingsShape;
  prep: { publishedNomineeCount: number; resendConfigured: boolean };
}) {
  const t = useTranslations("admin");
  const [phase, setPhase] = useState<AppPhase>(initial.phase);
  const [showVoteCounts, setShowVoteCounts] = useState<ShowVoteCounts>(
    initial.showVoteCounts,
  );
  const [nominationsOpenAt, setNominationsOpenAt] = useState(
    toLocalInput(initial.nominationsOpenAt),
  );
  const [nominationsCloseAt, setNominationsCloseAt] = useState(
    toLocalInput(initial.nominationsCloseAt),
  );
  const [votingOpenAt, setVotingOpenAt] = useState(toLocalInput(initial.votingOpenAt));
  const [votingCloseAt, setVotingCloseAt] = useState(
    toLocalInput(initial.votingCloseAt),
  );
  const [busy, setBusy] = useState(false);
  const [publishedNomineeCount, setPublishedNomineeCount] = useState(
    prep.publishedNomineeCount,
  );
  const [resendConfigured, setResendConfigured] = useState(prep.resendConfigured);
  const [nominationsOpen, setNominationsOpen] = useState(
    initial.phase === "nominations_open",
  );
  const [votingOpen, setVotingOpen] = useState(initial.phase === "voting_open");

  const checklistState = useMemo(
    () => ({
      nominationsClosed: !nominationsOpen,
      publishedNomineeCount,
      resendConfigured,
      votingOpen,
    }),
    [nominationsOpen, publishedNomineeCount, resendConfigured, votingOpen],
  );

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phase,
          showVoteCounts,
          nominationsOpenAt: fromLocalInput(nominationsOpenAt),
          nominationsCloseAt: fromLocalInput(nominationsCloseAt),
          votingOpenAt: fromLocalInput(votingOpenAt),
          votingCloseAt: fromLocalInput(votingCloseAt),
        }),
      });
      if (!res.ok) {
        toast.error(t("errorGeneric"));
        return;
      }
      toast.success(t("saved"));
      const refresh = await fetch("/api/admin/settings");
      if (refresh.ok) {
        const data = (await refresh.json()) as {
          nominationsOpen: boolean;
          votingOpen: boolean;
          publishedNomineeCount: number;
          resendConfigured: boolean;
          settings: { phase: AppPhase; showVoteCounts: ShowVoteCounts };
        };
        setNominationsOpen(data.nominationsOpen);
        setVotingOpen(data.votingOpen);
        setPublishedNomineeCount(data.publishedNomineeCount);
        setResendConfigured(data.resendConfigured);
        setPhase(data.settings.phase);
        setShowVoteCounts(data.settings.showVoteCounts);
      }
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="border-sand">
        <CardHeader>
          <CardTitle className="font-display text-xl">{t("settingsFormTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSave} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phase">{t("fieldPhase")}</Label>
              <select
                id="phase"
                className="border-input flex min-h-12 w-full rounded-lg border bg-transparent px-2.5 text-base"
                value={phase}
                onChange={(e) => setPhase(e.target.value as AppPhase)}
              >
                {PHASES.map((p) => (
                  <option key={p} value={p}>
                    {t(`phase_${p}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="showVoteCounts">{t("fieldShowVoteCounts")}</Label>
              <select
                id="showVoteCounts"
                className="border-input flex min-h-12 w-full rounded-lg border bg-transparent px-2.5 text-base"
                value={showVoteCounts}
                onChange={(e) => setShowVoteCounts(e.target.value as ShowVoteCounts)}
              >
                {COUNT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {t(`showVoteCounts_${m}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nominationsOpenAt">
                {t("nominationsWindow")} — {t("windowOpen")}
              </Label>
              <Input
                id="nominationsOpenAt"
                type="datetime-local"
                className="min-h-12"
                value={nominationsOpenAt}
                onChange={(e) => setNominationsOpenAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nominationsCloseAt">
                {t("nominationsWindow")} — {t("windowClose")}
              </Label>
              <Input
                id="nominationsCloseAt"
                type="datetime-local"
                className="min-h-12"
                value={nominationsCloseAt}
                onChange={(e) => setNominationsCloseAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="votingOpenAt">
                {t("votingWindow")} — {t("windowOpen")}
              </Label>
              <Input
                id="votingOpenAt"
                type="datetime-local"
                className="min-h-12"
                value={votingOpenAt}
                onChange={(e) => setVotingOpenAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="votingCloseAt">
                {t("votingWindow")} — {t("windowClose")}
              </Label>
              <Input
                id="votingCloseAt"
                type="datetime-local"
                className="min-h-12"
                value={votingCloseAt}
                onChange={(e) => setVotingCloseAt(e.target.value)}
              />
            </div>
            <Button type="submit" className="min-h-12" disabled={busy}>
              {t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <VotePrepChecklist
        state={checklistState}
        title={t("checklistTitle")}
        labels={{
          nominationsClosed: t("checklistNominationsClosed"),
          publishedProfiles: t("checklistPublishedNominee"),
          resendReady: t("checklistResend"),
          votingOpen: t("phase_voting_open"),
        }}
      />
    </div>
  );
}
