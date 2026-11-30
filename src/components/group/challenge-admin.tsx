"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { createChallenge, deleteChallenge } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { ErrorText, useAction } from "@/components/use-action";
import { METRIC_LABELS } from "@/lib/stats";

export function NewChallenge({ start, end }: { start: string; end: string }) {
  const [open, setOpen] = useState(false);
  const { pending, error, exec } = useAction();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Plus /> New challenge
        </Button>
      </DialogTrigger>
      <DialogContent title="New group challenge" description="Everyone can join from their dashboard.">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            exec(() => createChallenge(Object.fromEntries(new FormData(e.currentTarget))), () => setOpen(false));
          }}
        >
          <Field label="Title">
            <Input name="title" required maxLength={60} placeholder="e.g. Hydration Week" />
          </Field>
          <Field label="Description">
            <Input name="description" maxLength={200} placeholder="Optional" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Metric">
              <Select name="metric" defaultValue="workouts">
                {Object.entries(METRIC_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Target">
              <Input name="target" type="number" min={1} required defaultValue={4} />
            </Field>
            <Field label="Start">
              <Input name="start_date" type="date" required defaultValue={start} />
            </Field>
            <Field label="End">
              <Input name="end_date" type="date" required defaultValue={end} />
            </Field>
          </div>
          <ErrorText error={error} />
          <Button type="submit" className="w-full" disabled={pending}>
            Create challenge
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteChallenge({ id, title }: { id: string; title: string }) {
  const { pending, exec } = useAction();
  return (
    <button
      type="button"
      aria-label={`Delete ${title}`}
      disabled={pending}
      onClick={() => confirm(`Delete challenge "${title}" for everyone?`) && exec(() => deleteChallenge(id))}
      className="text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="size-4" />
    </button>
  );
}
