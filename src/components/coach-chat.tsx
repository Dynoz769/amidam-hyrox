"use client";

import { Bot, Send } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { coachReply } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Plan my next workout based on this week",
  "How can I hit my protein target today?",
  "Am I recovering enough?",
  "Give me a 20-minute HYROX finisher",
];

export function CoachChat({ memberId, name, aiEnabled }: { memberId: string; name: string; aiEnabled: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, pending]);

  function send(content: string) {
    const q = content.trim();
    if (!q || pending) return;
    const next: Msg[] = [...msgs, { role: "user" as const, content: q }].slice(-20);
    setMsgs(next);
    setText("");
    setError(null);
    start(async () => {
      const res = await coachReply(memberId, { messages: next });
      if (res.ok) setMsgs((m) => [...m, { role: "assistant", content: res.data ?? "" }]);
      else setError(res.error);
    });
  }

  return (
    <div className="flex min-h-[60dvh] flex-col rounded-3xl border border-border bg-card">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <Bubble role="assistant">
          Hey {name}! I can see your workouts, nutrition, water and weigh-ins. Ask me anything about training or food.
          {!aiEnabled && " (AI is not configured on this server, so I'll answer with data-driven tips.)"}
        </Bubble>
        {msgs.map((m, i) => (
          <Bubble key={i} role={m.role}>
            {m.content}
          </Bubble>
        ))}
        {pending && (
          <Bubble role="assistant">
            <span className="inline-flex gap-1">
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:120ms]" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:240ms]" />
            </span>
          </Bubble>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div ref={end} />
      </div>
      {!msgs.length && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-border bg-muted px-3 py-1.5 text-xs hover:border-primary/60">
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2 border-t border-border p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask your coach…" maxLength={2000} aria-label="Message" />
        <Button type="submit" size="icon" disabled={pending || !text.trim()} aria-label="Send">
          <Send />
        </Button>
      </form>
    </div>
  );
}

function Bubble({ role, children }: { role: Msg["role"]; children: React.ReactNode }) {
  return (
    <div className={cn("flex gap-2", role === "user" && "justify-end")}>
      {role === "assistant" && (
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
          <Bot className="size-4" />
        </span>
      )}
      <div className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm", role === "user" ? "bg-primary text-primary-foreground" : "bg-muted")}>{children}</div>
    </div>
  );
}
