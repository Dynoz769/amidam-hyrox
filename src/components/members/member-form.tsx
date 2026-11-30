"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createMember, deleteMember, updateMember } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { ErrorText, useAction } from "@/components/use-action";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import type { Member } from "@/lib/types";
import { AVATAR_COLORS } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { AVATAR_GRADIENTS } from "@/components/avatar";

const EMOJIS = ["🦁", "🐺", "🦅", "🐉", "🐻", "🦈", "🐯", "🦍", "🐗", "🦊", "🐆", "🦬", "🔥", "⚡", "💪", "🏋️", "🏃", "🚴", "🥊", "🧗"];

export function MemberForm({ member, onDone }: { member?: Member; onDone: () => void }) {
  const router = useRouter();
  const { pending, error, exec } = useAction();
  const [emoji, setEmoji] = useState(member?.avatar_emoji ?? "💪");
  const [color, setColor] = useState(member?.avatar_color ?? "lime");
  const [confirming, setConfirming] = useState(false);
  const [confirmName, setConfirmName] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const input = { ...f, avatar_emoji: emoji, avatar_color: color };
    exec<unknown>(() => (member ? updateMember(member.id, input) : createMember(input)), () => {
      onDone();
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar emoji={emoji} color={color} size="lg" />
        <Field label="Name" className="flex-1">
          <Input name="name" required maxLength={40} defaultValue={member?.name} placeholder="e.g. Sam" autoFocus={!member} />
        </Field>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">Avatar</p>
        <div className="grid grid-cols-10 gap-1.5">
          {EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => setEmoji(e)} className={cn("aspect-square rounded-lg text-xl hover:bg-muted", emoji === e && "bg-muted ring-2 ring-primary")}>
              {e}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          {AVATAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              onClick={() => setColor(c)}
              className={cn("size-7 rounded-full bg-gradient-to-br", AVATAR_GRADIENTS[c], color === c && "ring-2 ring-white ring-offset-2 ring-offset-card")}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Fitness goal" className="col-span-2">
          <Input name="goal" maxLength={80} defaultValue={member?.goal} placeholder="e.g. Sub-90 HYROX, bench 100 kg" />
        </Field>
        <Field label="Status (optional)" className="col-span-2">
          <Input name="status" maxLength={60} defaultValue={member?.status ?? ""} placeholder="e.g. Cutting, injured knee, race week" />
        </Field>
        <Field label="Workouts / week">
          <Input name="weekly_target" type="number" min={1} max={14} defaultValue={member?.weekly_target ?? 4} />
        </Field>
        <Field label="Goal weight (kg)">
          <Input name="goal_weight" type="number" step="0.1" defaultValue={member?.goal_weight ?? ""} />
        </Field>
        <Field label="Calories / day">
          <Input name="calorie_target" type="number" defaultValue={member?.calorie_target ?? 2400} />
        </Field>
        <Field label="Water (ml) / day">
          <Input name="water_target_ml" type="number" step={250} defaultValue={member?.water_target_ml ?? 3000} />
        </Field>
        <Field label="Protein (g)">
          <Input name="protein_target" type="number" defaultValue={member?.protein_target ?? 150} />
        </Field>
        <Field label="Carbs (g)">
          <Input name="carbs_target" type="number" defaultValue={member?.carbs_target ?? 250} />
        </Field>
        <Field label="Fat (g)">
          <Input name="fat_target" type="number" defaultValue={member?.fat_target ?? 75} />
        </Field>
      </div>

      <ErrorText error={error} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : member ? "Save changes" : "Add member"}
      </Button>

      {member && (
        <div className="rounded-2xl border border-destructive/30 p-3">
          {!confirming ? (
            <Button type="button" variant="ghost" className="w-full text-destructive" onClick={() => setConfirming(true)}>
              <Trash2 /> Delete member
            </Button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm">
                This removes <b>{member.name}</b> from the group. Their history is kept in the database and can be restored. Type their name to confirm.
              </p>
              <Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} placeholder={member.name} aria-label="Confirm name" />
              <div className="flex gap-2">
                <Button type="button" variant="secondary" className="flex-1" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="flex-1"
                  disabled={pending || confirmName.trim() !== member.name}
                  onClick={() => exec(() => deleteMember(member.id, confirmName), () => { onDone(); router.push("/"); })}
                >
                  Delete
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
