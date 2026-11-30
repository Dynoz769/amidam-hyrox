"use client";

import { Trash2 } from "lucide-react";
import { useRef } from "react";
import { addMetric, deleteMetric } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { ErrorText, useAction } from "@/components/use-action";
import { prettyDate } from "@/lib/dates";
import type { BodyMetric } from "@/lib/types";

const FIELDS = [
  ["weight", "Weight (kg)"],
  ["body_fat", "Body fat %"],
  ["waist", "Waist (cm)"],
  ["chest", "Chest (cm)"],
  ["arms", "Arms (cm)"],
  ["hips", "Hips (cm)"],
  ["thighs", "Thighs (cm)"],
] as const;

export function MetricForm({ memberId, date }: { memberId: string; date: string }) {
  const { pending, error, exec } = useAction();
  const form = useRef<HTMLFormElement>(null);
  return (
    <Card>
      <CardTitle>Log weight & measurements</CardTitle>
      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          exec(() => addMetric(memberId, f), () => form.current?.reset());
        }}
        className="space-y-3"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Date">
            <Input type="date" name="date" defaultValue={date} max={date} required />
          </Field>
          {FIELDS.map(([k, label]) => (
            <Field key={k} label={label}>
              <Input type="number" name={k} inputMode="decimal" step="0.1" min={0} />
            </Field>
          ))}
        </div>
        <ErrorText error={error} />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Saving…" : "Save entry"}
        </Button>
      </form>
    </Card>
  );
}

export function MetricTable({ memberId, metrics, editable }: { memberId: string; metrics: BodyMetric[]; editable: boolean }) {
  const { pending, error, exec } = useAction();
  if (!metrics.length) return <p className="text-sm text-muted-foreground">No entries yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
            <th className="py-2 font-medium">Date</th>
            {FIELDS.map(([k, l]) => (
              <th key={k} className="py-2 text-right font-medium">
                {l.split(" (")[0]}
              </th>
            ))}
            {editable && <th />}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {metrics.map((m) => (
            <tr key={m.id}>
              <td className="py-2">{prettyDate(m.date)}</td>
              {FIELDS.map(([k]) => (
                <td key={k} className="py-2 text-right tabular-nums">
                  {m[k] ?? <span className="text-muted-foreground">–</span>}
                </td>
              ))}
              {editable && (
                <td className="py-2 text-right">
                  <button type="button" aria-label="Delete entry" disabled={pending} onClick={() => confirm("Delete this entry?") && exec(() => deleteMetric(memberId, m.id))} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <ErrorText error={error} />
    </div>
  );
}
