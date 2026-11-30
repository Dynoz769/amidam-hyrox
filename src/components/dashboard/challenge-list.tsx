"use client";

import { Swords } from "lucide-react";
import { toggleChallenge } from "@/app/actions";
import { Bar } from "@/components/ring";
import { Button } from "@/components/ui/button";
import { ErrorText, useAction } from "@/components/use-action";
import { prettyDate } from "@/lib/dates";
import { METRIC_LABELS } from "@/lib/stats";
import type { Challenge } from "@/lib/types";
import { fmt } from "@/lib/utils";

export interface ChallengeView {
  challenge: Challenge;
  joined: boolean;
  progress: number;
  participants: number;
}

export function ChallengeList({ items, memberId }: { items: ChallengeView[]; memberId: string }) {
  const { pending, error, exec } = useAction();
  if (!items.length) return <p className="text-sm text-muted-foreground">No active challenges. Create one on the Group page.</p>;
  return (
    <ul className="space-y-3">
      {items.map(({ challenge: c, joined, progress, participants }) => (
        <li key={c.id} className="rounded-xl bg-muted/60 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-semibold">
                <Swords className="size-4 text-primary" /> {c.title}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {METRIC_LABELS[c.metric].label} · {prettyDate(c.start_date)}–{prettyDate(c.end_date)} · {participants} in
              </p>
            </div>
            <Button size="sm" variant={joined ? "secondary" : "default"} disabled={pending} onClick={() => exec(() => toggleChallenge(c.id, memberId))}>
              {joined ? "Leave" : "Join"}
            </Button>
          </div>
          {joined && (
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">Your progress</span>
                <span className="font-semibold">
                  {fmt(progress)} / {fmt(c.target)} {METRIC_LABELS[c.metric].unit}
                </span>
              </div>
              <Bar value={progress} max={c.target} />
            </div>
          )}
        </li>
      ))}
      <ErrorText error={error} />
    </ul>
  );
}
