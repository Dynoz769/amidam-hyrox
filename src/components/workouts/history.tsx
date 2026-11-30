"use client";

import { Trash2 } from "lucide-react";
import { deleteWorkout } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { ErrorText, useAction } from "@/components/use-action";
import { prettyDate } from "@/lib/dates";
import type { Workout } from "@/lib/types";
import { fmt } from "@/lib/utils";

export function WorkoutHistory({ memberId, workouts, editable }: { memberId: string; workouts: Workout[]; editable: boolean }) {
  const { pending, error, exec } = useAction();
  if (!workouts.length) return <p className="text-sm text-muted-foreground">No workouts logged yet.</p>;
  return (
    <ul className="space-y-2">
      {workouts.map((w) => (
        <li key={w.id}>
          <details className="group rounded-xl bg-muted/60 p-3">
            <summary className="flex cursor-pointer list-none items-center gap-3">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-background text-center text-[10px] font-bold uppercase leading-tight text-muted-foreground">
                {prettyDate(w.date).split(" ").map((p) => <span key={p}>{p}</span>)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{w.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {w.duration_min} min · {w.exercises.length} exercises · {fmt(w.volume)} kg
                </p>
              </div>
              <span className="text-muted-foreground transition-transform group-open:rotate-90">›</span>
            </summary>
            <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
              {w.exercises.map((e, i) => (
                <div key={i} className="flex justify-between gap-3">
                  <span className="font-medium">{e.name}</span>
                  <span className="text-right text-muted-foreground">{e.sets.map((s) => (s.weight ? `${s.reps}×${s.weight}` : `${s.reps}`)).join(" · ")}</span>
                </div>
              ))}
              {w.notes && <p className="pt-1 text-xs italic text-muted-foreground">“{w.notes}”</p>}
              {editable && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-1 text-destructive"
                  disabled={pending}
                  onClick={() => confirm(`Delete "${w.title}" from ${w.date}?`) && exec(() => deleteWorkout(memberId, w.id))}
                >
                  <Trash2 /> Delete
                </Button>
              )}
            </div>
          </details>
        </li>
      ))}
      <ErrorText error={error} />
    </ul>
  );
}
