import { Flame } from "lucide-react";
import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/card";
import { Bar, Ring } from "@/components/ring";
import type { Totals } from "@/lib/stats";
import type { Member } from "@/lib/types";
import { fmt } from "@/lib/utils";

export function MacroCard({ member, totals }: { member: Member; totals: Totals }) {
  const left = member.calorie_target - totals.calories;
  const macros = [
    { label: "Protein", v: totals.protein, t: member.protein_target, c: "#f472b6" },
    { label: "Carbs", v: totals.carbs, t: member.carbs_target, c: "#fbbf24" },
    { label: "Fat", v: totals.fat, t: member.fat_target, c: "#a78bfa" },
  ];
  return (
    <Card>
      <div className="flex items-center justify-between">
        <CardTitle icon={<Flame className="size-4 text-orange-400" />}>Fuel today</CardTitle>
        <Link href={`/m/${member.id}/nutrition`} className="mb-3 text-xs font-semibold text-primary">
          Log food →
        </Link>
      </div>
      <div className="flex items-center gap-5">
        <Ring value={totals.calories} max={member.calorie_target} size={112} stroke={11}>
          <div>
            <div className="text-xl font-bold">{fmt(totals.calories)}</div>
            <div className="text-[10px] text-muted-foreground">{left >= 0 ? `${fmt(left)} left` : `${fmt(-left)} over`}</div>
          </div>
        </Ring>
        <div className="flex-1 space-y-3">
          {macros.map((m) => (
            <div key={m.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-muted-foreground">{m.label}</span>
                <span className="font-semibold">
                  {fmt(m.v)}
                  <span className="text-muted-foreground">/{m.t}g</span>
                </span>
              </div>
              <Bar value={m.v} max={m.t} color={m.c} />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
