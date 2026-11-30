"use client";

import { Pencil, Play, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deleteRoutine, saveRoutine } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { ErrorText, useAction } from "@/components/use-action";
import type { Routine } from "@/lib/types";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function Routines({ memberId, routines }: { memberId: string; routines: Routine[] }) {
  const [editing, setEditing] = useState<Routine | null | "new">(null);
  const del = useAction();
  return (
    <Card>
      <div className="flex items-center justify-between">
        <CardTitle>Routines</CardTitle>
        <Button size="sm" variant="secondary" className="mb-3" onClick={() => setEditing("new")}>
          <Plus /> New
        </Button>
      </div>
      {!routines.length && <p className="text-sm text-muted-foreground">Save your go-to sessions as routines so logging takes seconds.</p>}
      <ul className="space-y-2">
        {routines.map((r) => (
          <li key={r.id} className="flex items-center gap-2 rounded-xl bg-muted/60 p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {r.weekday != null ? `${DAYS[r.weekday]} · ` : ""}
                {r.exercises.map((e) => e.name).join(", ")}
              </p>
            </div>
            <Button asChild size="icon" aria-label={`Start ${r.name}`}>
              <Link href={`/m/${memberId}/workouts?routine=${r.id}`}>
                <Play />
              </Link>
            </Button>
            <Button size="icon" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)}>
              <Pencil />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Delete ${r.name}`}
              disabled={del.pending}
              onClick={() => confirm(`Delete routine "${r.name}"?`) && del.exec(() => deleteRoutine(memberId, r.id))}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <ErrorText error={del.error} />
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent title={editing === "new" ? "New routine" : `Edit ${editing.name}`} description="One exercise per line: name, sets, reps.">
            <RoutineForm memberId={memberId} routine={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />
          </DialogContent>
        )}
      </Dialog>
    </Card>
  );
}

function RoutineForm({ memberId, routine, onDone }: { memberId: string; routine?: Routine; onDone: () => void }) {
  const { pending, error, exec, setError } = useAction();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const lines = String(f.get("exercises")).split("\n").map((l) => l.trim()).filter(Boolean);
    const exercises = lines.map((l) => {
      const [name, sets, ...reps] = l.split(",").map((s) => s.trim());
      return { name, sets: Number(sets) || 3, reps: reps.join(",") || "10" };
    });
    if (!exercises.length) return setError("Add at least one exercise.");
    exec(() => saveRoutine(memberId, { name: f.get("name"), weekday: f.get("weekday"), exercises }, routine?.id), onDone);
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Name">
        <Input name="name" required maxLength={60} defaultValue={routine?.name} placeholder="e.g. Pull Day" />
      </Field>
      <Field label="Planned day">
        <Select name="weekday" defaultValue={routine?.weekday ?? ""}>
          <option value="">Any day</option>
          {DAYS.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Exercises (name, sets, reps)">
        <Textarea
          name="exercises"
          rows={7}
          className="font-mono text-xs"
          defaultValue={routine?.exercises.map((e) => `${e.name}, ${e.sets}, ${e.reps}`).join("\n")}
          placeholder={"Deadlift, 4, 5\nPull-ups, 3, 8\nBarbell Row, 3, 10"}
        />
      </Field>
      <ErrorText error={error} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Save routine"}
      </Button>
    </form>
  );
}
