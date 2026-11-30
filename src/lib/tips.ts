import { addDays } from "./dates";
import { type MemberData, dayStreak, latestWeight, nutritionTotals, waterTotal, workoutsInWeek } from "./stats";
import type { ISODate } from "./types";

export interface Tip {
  icon: string;
  text: string;
}

/** Rule-based coaching insights computed from the member's own data (no AI call needed). */
export function coachTips(d: MemberData, t: ISODate): Tip[] {
  const tips: Tip[] = [];
  const m = d.member;
  const week = workoutsInWeek(d.workouts, t);
  const left = m.weekly_target - week;
  const streak = dayStreak(d.workouts.map((w) => w.date), t);
  const food = nutritionTotals(d.food, t);
  const water = waterTotal(d.water, t);
  const last = d.workouts.at(-1);

  if (left > 0) tips.push({ icon: "🎯", text: `${left} more workout${left > 1 ? "s" : ""} to hit your weekly target of ${m.weekly_target}.` });
  else tips.push({ icon: "🏆", text: `Weekly target smashed (${week}/${m.weekly_target}). Recovery counts as training too.` });

  if (streak >= 5) tips.push({ icon: "🧘", text: `${streak}-day streak. Plan a lighter session or mobility day soon to stay fresh.` });
  else if (last && last.date < addDays(t, -3)) tips.push({ icon: "⏰", text: `Last workout was ${last.date}. A short 20-minute session today restarts momentum.` });

  if (food.protein < m.protein_target * 0.5) tips.push({ icon: "🥩", text: `Protein at ${Math.round(food.protein)}g of ${m.protein_target}g. Add a high-protein meal or shake.` });
  if (water < m.water_target_ml * 0.5) tips.push({ icon: "💧", text: `Only ${(water / 1000).toFixed(1)}L of ${(m.water_target_ml / 1000).toFixed(1)}L water so far. Drink a glass now.` });
  if (food.calories > m.calorie_target * 1.1) tips.push({ icon: "🍽️", text: `You're ${food.calories - m.calorie_target} kcal over target today. Keep dinner light.` });

  const w = latestWeight(d.metrics);
  if (w != null && m.goal_weight != null) {
    const diff = Math.round((w - m.goal_weight) * 10) / 10;
    if (Math.abs(diff) >= 0.5) tips.push({ icon: "⚖️", text: `${Math.abs(diff)} kg to your goal weight of ${m.goal_weight} kg.` });
  } else if (w == null) tips.push({ icon: "📈", text: "Log your weight to unlock trend tracking." });

  return tips.slice(0, 4);
}

/** Compact text snapshot of a member's recent data, used as AI coach context. */
export function memberSnapshot(d: MemberData, t: ISODate): string {
  const m = d.member;
  const recent = d.workouts.filter((w) => w.date >= addDays(t, -14));
  const food = nutritionTotals(d.food, t);
  const lines = [
    `Name: ${m.name}. Goal: ${m.goal || "not set"}. Weekly workout target: ${m.weekly_target}.`,
    `Targets: ${m.calorie_target} kcal, ${m.protein_target}g protein, ${m.carbs_target}g carbs, ${m.fat_target}g fat, ${m.water_target_ml}ml water. Goal weight: ${m.goal_weight ?? "not set"}.`,
    `Today (${t}): ${food.calories} kcal, ${Math.round(food.protein)}g protein, ${Math.round(food.carbs)}g carbs, ${Math.round(food.fat)}g fat, ${waterTotal(d.water, t)}ml water.`,
    `Workouts this week: ${workoutsInWeek(d.workouts, t)}. Current streak: ${dayStreak(d.workouts.map((w) => w.date), t)} days.`,
    `Latest weight: ${latestWeight(d.metrics) ?? "unknown"} kg.`,
    `Last 14 days of workouts:`,
    ...recent.map(
      (w) => `- ${w.date} ${w.title} (${w.duration_min} min, ${w.volume} kg volume): ${w.exercises.map((e) => `${e.name} ${e.sets.map((s) => `${s.reps}x${s.weight}`).join(",")}`).join("; ")}`,
    ),
  ];
  if (!recent.length) lines.push("- none logged");
  return lines.join("\n");
}
