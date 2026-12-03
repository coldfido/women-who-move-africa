"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type VotePrepState = {
  nominationsClosed: boolean;
  publishedNomineeCount: number;
  resendConfigured: boolean;
  votingOpen: boolean;
};

export function VotePrepChecklist({
  state,
  title,
  labels,
}: {
  state: VotePrepState;
  title: string;
  labels: {
    nominationsClosed: string;
    publishedProfiles: string;
    resendReady: string;
    votingOpen: string;
  };
}) {
  const items = [
    { ok: state.nominationsClosed, label: labels.nominationsClosed },
    {
      ok: state.publishedNomineeCount > 0,
      label: `${labels.publishedProfiles} (${state.publishedNomineeCount})`,
    },
    { ok: state.resendConfigured, label: labels.resendReady },
    { ok: state.votingOpen, label: labels.votingOpen },
  ];

  return (
    <Card className="border-sand">
      <CardHeader>
        <CardTitle className="font-display text-xl">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-2 text-base">
            {item.ok ? (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-forest" />
            ) : (
              <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            )}
            <span className={item.ok ? "text-earth" : "text-muted-foreground"}>
              {item.label}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
