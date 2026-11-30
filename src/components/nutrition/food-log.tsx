"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { addFood, deleteFood } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { ErrorText, useAction } from "@/components/use-action";
import type { FoodLog, Meal } from "@/lib/types";
import { fmt } from "@/lib/utils";

const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snack"];

function defaultMeal(): Meal {
  const h = new Date().getHours();
  return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack";
}

export function FoodLogger({ memberId, date, entries, recent }: { memberId: string; date: string; entries: FoodLog[]; recent: FoodLog[] }) {
  const add = useAction();
  const del = useAction();
  const form = useRef<HTMLFormElement>(null);
  const [meal, setMeal] = useState<Meal>(defaultMeal);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    add.exec(() => addFood(memberId, { ...f, date, meal }), () => form.current?.reset());
  }

  const quick = (r: FoodLog) =>
    add.exec(() => addFood(memberId, { date, meal, name: r.name, calories: r.calories, protein: r.protein, carbs: r.carbs, fat: r.fat }));

  return (
    <>
      <Card>
        <CardTitle>Add food</CardTitle>
        <form ref={form} onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1">
            {MEALS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMeal(m)}
                className={`rounded-lg py-2 text-xs font-semibold capitalize ${meal === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                {m}
              </button>
            ))}
          </div>
          <Field label="Food">
            <Input name="name" required maxLength={80} placeholder="e.g. Chicken & rice" />
          </Field>
          <div className="grid grid-cols-4 gap-2">
            <Field label="kcal">
              <Input name="calories" type="number" inputMode="numeric" min={0} required />
            </Field>
            <Field label="Protein">
              <Input name="protein" type="number" inputMode="decimal" min={0} step="0.1" defaultValue={0} />
            </Field>
            <Field label="Carbs">
              <Input name="carbs" type="number" inputMode="decimal" min={0} step="0.1" defaultValue={0} />
            </Field>
            <Field label="Fat">
              <Input name="fat" type="number" inputMode="decimal" min={0} step="0.1" defaultValue={0} />
            </Field>
          </div>
          <ErrorText error={add.error} />
          <Button type="submit" className="w-full" disabled={add.pending}>
            <Plus /> Add to {meal}
          </Button>
        </form>
        {recent.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Quick add recent</p>
            <div className="flex flex-wrap gap-2">
              {recent.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={add.pending}
                  onClick={() => quick(r)}
                  className="rounded-full border border-border bg-muted px-3 py-1.5 text-xs hover:border-primary/60"
                >
                  {r.name} · {r.calories}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>Food log</CardTitle>
        {MEALS.map((m) => {
          const rows = entries.filter((e) => e.meal === m);
          if (!rows.length) return null;
          const kcal = rows.reduce((s, r) => s + r.calories, 0);
          return (
            <div key={m} className="mb-3">
              <p className="mb-1 flex justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>{m}</span>
                <span>{fmt(kcal)} kcal</span>
              </p>
              <ul className="divide-y divide-border rounded-xl bg-muted/50">
                {rows.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      P{fmt(r.protein)} C{fmt(r.carbs)} F{fmt(r.fat)}
                    </span>
                    <span className="w-14 text-right font-semibold tabular-nums">{r.calories}</span>
                    <button type="button" aria-label={`Delete ${r.name}`} disabled={del.pending} onClick={() => del.exec(() => deleteFood(memberId, r.id))} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {!entries.length && <p className="text-sm text-muted-foreground">Nothing logged for this day.</p>}
        <ErrorText error={del.error} />
      </Card>
    </>
  );
}

export function DatePicker({ value, max }: { value: string; max: string }) {
  return (
    <form className="flex items-center gap-2">
      <Input type="date" name="date" defaultValue={value} max={max} className="h-9 w-auto" onChange={(e) => e.currentTarget.form?.requestSubmit()} aria-label="Day" />
    </form>
  );
}
