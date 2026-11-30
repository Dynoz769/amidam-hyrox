"use client";

import { motion } from "framer-motion";
import { Flame, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setActiveMember } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Bar } from "@/components/ring";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { MemberSummary } from "@/lib/data";
import { cn } from "@/lib/utils";
import { MemberForm } from "./member-form";

export function MemberPicker({ summaries, lastActive }: { summaries: MemberSummary[]; lastActive: string | null }) {
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);
  const [, start] = useTransition();
  const [adding, setAdding] = useState(false);

  function enter(id: string) {
    setOpening(id);
    start(async () => {
      await setActiveMember(id);
      router.push(`/m/${id}`);
    });
  }

  return (
    <section>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-10 text-center">
        <h1 className="font-display text-4xl leading-none tracking-tight sm:text-6xl">
          WHO&apos;S TRAINING <span className="text-primary">TODAY?</span>
        </h1>
        <p className="mt-4 text-muted-foreground">Choose your profile and let&apos;s get to work.</p>
      </motion.div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {summaries.map((s, i) => {
          const m = s.member;
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.08 * i, type: "spring", stiffness: 260, damping: 24 }}
              className="relative"
            >
              <motion.button
                type="button"
                onClick={() => enter(m.id)}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
                disabled={opening !== null}
                aria-label={`Train as ${m.name}`}
                className={cn(
                  "group flex h-full w-full flex-col items-center rounded-3xl border border-border bg-card/80 p-4 pt-6 text-center backdrop-blur transition-colors hover:border-primary/60 sm:p-6",
                  lastActive === m.id && "border-primary/40",
                  opening === m.id && "border-primary ring-2 ring-primary/40",
                )}
              >
                <div className="relative">
                  <Avatar emoji={m.avatar_emoji} color={m.avatar_color} size="xl" className="transition-transform group-hover:scale-105" />
                  {s.trainedToday && (
                    <span className="absolute -right-1 bottom-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">DONE</span>
                  )}
                </div>
                <h3 className="mt-4 text-lg font-bold">{m.name}</h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{m.goal || "No goal yet"}</p>
                {m.status && <p className="mt-2 rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground">{m.status}</p>}
                <div className="mt-4 flex w-full items-center justify-between text-xs">
                  <span className="flex items-center gap-1 font-semibold text-orange-400">
                    <Flame className="size-3.5" /> {s.streak}d
                  </span>
                  <span className="text-muted-foreground">
                    {s.weekWorkouts}/{m.weekly_target} this week
                  </span>
                </div>
                <Bar value={s.weekWorkouts} max={m.weekly_target} className="mt-2" />
                {opening === m.id && <span className="mt-3 text-xs font-semibold text-primary">Loading…</span>}
              </motion.button>
              <MemberEditButton summary={s} />
            </motion.div>
          );
        })}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 * summaries.length }}>
          <Dialog open={adding} onOpenChange={setAdding}>
            <DialogTrigger asChild>
              <button
                type="button"
                className="flex h-full min-h-64 w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
              >
                <span className="grid size-16 place-items-center rounded-full bg-muted">
                  <Plus className="size-7" />
                </span>
                <span className="font-semibold">Add Member</span>
              </button>
            </DialogTrigger>
            <DialogContent title="New member" description="Add someone to the crew.">
              <MemberForm onDone={() => setAdding(false)} />
            </DialogContent>
          </Dialog>
        </motion.div>
      </div>

      <p className="mx-auto mt-12 max-w-md text-center text-xs text-muted-foreground/70">
        Private group app with no logins. Anyone with the link can view and edit, so only share it with the crew.
      </p>
    </section>
  );
}

function MemberEditButton({ summary }: { summary: MemberSummary }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Edit ${summary.member.name}`}
          className="absolute right-3 top-3 rounded-full bg-muted/80 p-2 text-muted-foreground hover:text-foreground"
        >
          <Pencil className="size-3.5" />
        </button>
      </DialogTrigger>
      <DialogContent title={`Edit ${summary.member.name}`}>
        <MemberForm member={summary.member} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
