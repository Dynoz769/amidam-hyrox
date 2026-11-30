"use client";

import { Copy, Plus, Timer, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { logWorkout } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { ErrorText, useAction } from "@/components/use-action";
import type { Routine } from "@/lib/types";

type SetRow = { reps: string; weight: string };
type ExRow = { name: string; sets: SetRow[] };

function fromRoutine(r?: Routine): ExRow[] {
  if (!r) return [{ name: "", sets: [{ reps: "", weight: "" }] }];
  return r.exercises.map((e) => ({
    name: e.name,
    sets: Array.from({ length: e.sets }, () => ({ reps: /^\d+$/.test(e.reps) ? e.reps : "", weight: "" })),
  }));
}

export function WorkoutLogger({ memberId, date, routine }: { memberId: string; date: string; routine?: Routine }) {
  const { pending, error, exec } = useAction();
  const [title, setTitle] = useState(routine?.name ?? "");
  const [day, setDay] = useState(date);
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");
  const [exs, setExs] = useState<ExRow[]>(() => fromRoutine(routine));
  const [saved, setSaved] = useState(false);
  const [started] = useState(() => Date.now());

  const patch = (i: number, fn: (e: ExRow) => ExRow) => setExs((xs) => xs.map((x, j) => (j === i ? fn(x) : x)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const mins = duration || String(Math.max(1, Math.round((Date.now() - started) / 60000)));
    const exercises = exs
      .filter((x) => x.name.trim())
      .map((x) => ({ name: x.name, sets: x.sets.filter((s) => s.reps).map((s) => ({ reps: Number(s.reps), weight: Number(s.weight || 0) })) }))
      .filter((x) => x.sets.length);
    exec(() => logWorkout(memberId, { date: day, title: title || "Workout", duration_min: mins, notes, exercises }), () => {
      setSaved(true);
      setExs(fromRoutine(undefined));
      setTitle("");
      setNotes("");
      setDuration("");
    });
  }

  return (
    <Card>
      <CardTitle>Log workout</CardTitle>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Title" className="col-span-2">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Leg day" maxLength={60} />
          </Field>
          <Field label="Date">
            <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} required />
          </Field>
          <Field label="Minutes">
            <Input type="number" inputMode="numeric" min={0} value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="auto" />
          </Field>
        </div>

        <RestTimer />

        <div className="space-y-3">
          {exs.map((ex, i) => (
            <div key={i} className="rounded-2xl border border-border bg-muted/40 p-3">
              <div className="flex gap-2">
                <Input value={ex.name} onChange={(e) => patch(i, (x) => ({ ...x, name: e.target.value }))} placeholder="Exercise name" aria-label="Exercise name" className="font-semibold" />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove exercise" onClick={() => setExs((xs) => xs.filter((_, j) => j !== i))}>
                  <Trash2 />
                </Button>
              </div>
              <div className="mt-2 grid grid-cols-[2rem_1fr_1fr_2.5rem] items-center gap-2 text-[11px] text-muted-foreground">
                <span>Set</span>
                <span>Reps</span>
                <span>kg</span>
                <span />
                {ex.sets.map((s, k) => (
                  <SetInputs
                    key={k}
                    n={k + 1}
                    set={s}
                    onChange={(ns) => patch(i, (x) => ({ ...x, sets: x.sets.map((y, m) => (m === k ? ns : y)) }))}
                    onRemove={() => patch(i, (x) => ({ ...x, sets: x.sets.filter((_, m) => m !== k) }))}
                  />
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => patch(i, (x) => ({ ...x, sets: [...x.sets, { reps: "", weight: "" }] }))}>
                  <Plus /> Set
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={!ex.sets.length} onClick={() => patch(i, (x) => ({ ...x, sets: [...x.sets, { ...x.sets.at(-1)! }] }))}>
                  <Copy /> Repeat last
                </Button>
              </div>
            </div>
          ))}
          <Button type="button" variant="secondary" className="w-full" onClick={() => setExs((xs) => [...xs, { name: "", sets: [{ reps: "", weight: "" }] }])}>
            <Plus /> Add exercise
          </Button>
        </div>

        <Field label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="How did it feel?" />
        </Field>
        <ErrorText error={error} />
        {saved && !error && <p className="text-sm font-semibold text-primary">Workout saved. Nice work! 💪</p>}
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Saving…" : "Finish & save workout"}
        </Button>
      </form>
    </Card>
  );
}

function SetInputs({ n, set, onChange, onRemove }: { n: number; set: SetRow; onChange: (s: SetRow) => void; onRemove: () => void }) {
  return (
    <>
      <span className="text-center text-sm font-bold text-foreground">{n}</span>
      <Input type="number" inputMode="numeric" min={0} value={set.reps} onChange={(e) => onChange({ ...set, reps: e.target.value })} aria-label={`Set ${n} reps`} className="h-10 text-center" />
      <Input type="number" inputMode="decimal" min={0} step="0.5" value={set.weight} onChange={(e) => onChange({ ...set, weight: e.target.value })} aria-label={`Set ${n} weight`} className="h-10 text-center" />
      <button type="button" onClick={onRemove} aria-label={`Remove set ${n}`} className="grid h-10 place-items-center text-muted-foreground hover:text-destructive">
        <X className="size-4" />
      </button>
    </>
  );
}

function RestTimer() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => {
      setLeft((l) => l - 1);
      if (left === 1 && "vibrate" in navigator) navigator.vibrate?.([200, 100, 200]);
    }, 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-muted/40 p-2">
      <Timer className="ml-1 size-4 text-primary" />
      <span className="w-14 font-mono text-lg font-bold tabular-nums">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </span>
      {[60, 90, 120, 180].map((s) => (
        <Button key={s} type="button" size="sm" variant="ghost" onClick={() => setLeft(s)}>
          {s}s
        </Button>
      ))}
      {left > 0 && (
        <Button type="button" size="sm" variant="ghost" onClick={() => setLeft(0)} aria-label="Stop timer">
          <X />
        </Button>
      )}
    </div>
  );
}
