import Link from "next/link";
import { Trophy } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Card, CardTitle } from "@/components/ui/card";
import type { MemberSummary } from "@/lib/data";
import { cn, fmt } from "@/lib/utils";

const MEDALS = ["🥇", "🥈", "🥉"];

export function Leaderboard({ rows, highlight, limit }: { rows: MemberSummary[]; highlight?: string; limit?: number }) {
  const sorted = [...rows].sort((a, b) => b.points - a.points).slice(0, limit);
  return (
    <Card>
      <CardTitle icon={<Trophy className="size-4 text-amber-400" />}>Weekly leaderboard</CardTitle>
      <ol className="space-y-1.5">
        {sorted.map((r, i) => (
          <li key={r.member.id}>
            <Link
              href={`/m/${r.member.id}`}
              className={cn("flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted", highlight === r.member.id && "bg-primary/10 ring-1 ring-primary/40")}
            >
              <span className="w-6 text-center text-sm font-bold text-muted-foreground">{MEDALS[i] ?? i + 1}</span>
              <Avatar emoji={r.member.avatar_emoji} color={r.member.avatar_color} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{r.member.name}</span>
                <span className="block text-[11px] text-muted-foreground">
                  {r.weekWorkouts}/{r.member.weekly_target} workouts · 🔥 {r.streak}d
                </span>
              </span>
              <span className="text-sm font-bold tabular-nums">{fmt(r.points)}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Points: 100/workout day · 20/day hitting water or protein · 10/streak day · 150 bonus for hitting your weekly target.
      </p>
    </Card>
  );
}
