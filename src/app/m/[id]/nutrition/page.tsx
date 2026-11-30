import { notFound } from "next/navigation";
import { getMember, loadMemberData } from "@/lib/data";
import { addDays, range, shortDay, today } from "@/lib/dates";
import { nutritionTotals, waterTotal } from "@/lib/stats";
import { date as dateSchema } from "@/lib/validation";
import { Card, CardTitle } from "@/components/ui/card";
import { Bars } from "@/components/charts";
import { MacroCard } from "@/components/dashboard/macro-card";
import { WaterCard } from "@/components/dashboard/water-card";
import { DatePicker, FoodLogger } from "@/components/nutrition/food-log";
import type { FoodLog } from "@/lib/types";

export default async function NutritionPage({ params, searchParams }: PageProps<"/m/[id]/nutrition">) {
  const { id } = await params;
  const sp = await searchParams;
  const member = await getMember(id);
  if (!member) notFound();
  const t = today();
  const parsed = dateSchema.safeParse(sp.date);
  const day = parsed.success && parsed.data <= t ? parsed.data : t;
  const data = await loadMemberData(member);

  const entries = data.food.filter((f) => f.date === day);
  const seen = new Set<string>();
  const recent: FoodLog[] = [];
  for (const f of [...data.food].reverse()) {
    const k = f.name.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    recent.push(f);
    if (recent.length >= 8) break;
  }
  const week = range(addDays(t, -6), t).map((d) => ({ label: shortDay(d), value: nutritionTotals(data.food, d).calories }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl tracking-tight">Fuel</h1>
        <DatePicker value={day} max={t} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <MacroCard member={member} totals={nutritionTotals(data.food, day)} />
        <WaterCard memberId={id} date={day} ml={waterTotal(data.water, day)} target={member.water_target_ml} />
        <FoodLogger key={day} memberId={id} date={day} entries={entries} recent={recent} />
        <Card className="md:col-span-2">
          <CardTitle>Calories · last 7 days</CardTitle>
          <Bars data={week} unit="kcal" target={member.calorie_target} />
        </Card>
      </div>
    </div>
  );
}
