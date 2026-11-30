import { addDays, range, weekStart } from "./dates";
import type {
  BodyMetric,
  Challenge,
  FoodLog,
  ISODate,
  Member,
  ProgressPhoto,
  WaterLog,
  Workout,
  WorkoutExercise,
} from "./types";

export interface MemberData {
  member: Member;
  workouts: Workout[];
  food: FoodLog[];
  water: WaterLog[];
  metrics: BodyMetric[];
  photos: ProgressPhoto[];
}

export function workoutVolume(exercises: WorkoutExercise[]): number {
  return Math.round(exercises.reduce((sum, e) => sum + e.sets.reduce((s, x) => s + x.reps * x.weight, 0), 0));
}

/** Consecutive days with a workout. A day without a workout yet today does not break the streak. */
export function dayStreak(workoutDates: ISODate[], todayDate: ISODate): number {
  const days = new Set(workoutDates);
  let d = days.has(todayDate) ? todayDate : addDays(todayDate, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Consecutive weeks (ending with the current or previous week) where the weekly target was met. */
export function weekStreak(workoutDates: ISODate[], target: number, todayDate: ISODate): number {
  const perWeek = new Map<ISODate, number>();
  for (const d of new Set(workoutDates)) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) ?? 0) + 1);
  let w = weekStart(todayDate);
  if ((perWeek.get(w) ?? 0) < target) w = addDays(w, -7);
  let n = 0;
  while ((perWeek.get(w) ?? 0) >= Math.max(1, target)) {
    n++;
    w = addDays(w, -7);
  }
  return n;
}

export function workoutsInWeek(workouts: Workout[], todayDate: ISODate): number {
  const start = weekStart(todayDate);
  return new Set(workouts.filter((w) => w.date >= start && w.date <= todayDate).map((w) => w.date)).size;
}

export interface PersonalRecord {
  exercise: string;
  weight: number;
  reps: number;
  e1rm: number;
  date: ISODate;
}

/** Best set per exercise by estimated 1RM (Epley). */
export function personalRecords(workouts: Workout[]): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>();
  for (const w of workouts) {
    for (const ex of w.exercises) {
      const key = ex.name.trim().toLowerCase();
      for (const s of ex.sets) {
        if (s.weight <= 0 || s.reps <= 0) continue;
        const e1rm = Math.round(s.weight * (1 + s.reps / 30) * 10) / 10;
        const cur = best.get(key);
        if (!cur || e1rm > cur.e1rm) best.set(key, { exercise: ex.name.trim(), weight: s.weight, reps: s.reps, e1rm, date: w.date });
      }
    }
  }
  return [...best.values()].sort((a, b) => b.e1rm - a.e1rm);
}

export interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export function nutritionTotals(food: FoodLog[], date: ISODate): Totals {
  return food
    .filter((f) => f.date === date)
    .reduce(
      (t, f) => ({ calories: t.calories + f.calories, protein: t.protein + f.protein, carbs: t.carbs + f.carbs, fat: t.fat + f.fat }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
}

export function waterTotal(water: WaterLog[], date: ISODate): number {
  return water.filter((w) => w.date === date).reduce((s, w) => s + w.ml, 0);
}

function daysMeeting(dates: ISODate[], pred: (d: ISODate) => boolean): number {
  return dates.filter(pred).length;
}

export function waterDays(d: MemberData, from: ISODate, to: ISODate): number {
  return daysMeeting(range(from, to), (day) => waterTotal(d.water, day) >= d.member.water_target_ml);
}

export function proteinDays(d: MemberData, from: ISODate, to: ISODate): number {
  return daysMeeting(range(from, to), (day) => nutritionTotals(d.food, day).protein >= d.member.protein_target);
}

export function latestWeight(metrics: BodyMetric[]): number | null {
  const withWeight = metrics.filter((m) => m.weight != null).sort((a, b) => a.date.localeCompare(b.date));
  return withWeight.at(-1)?.weight ?? null;
}

/* ---------------- Challenges ---------------- */

export const METRIC_LABELS: Record<Challenge["metric"], { label: string; unit: string }> = {
  workouts: { label: "Workouts logged", unit: "workouts" },
  volume: { label: "Total volume lifted", unit: "kg" },
  water_days: { label: "Days hitting water goal", unit: "days" },
  protein_days: { label: "Days hitting protein goal", unit: "days" },
  active_days: { label: "Active days", unit: "days" },
};

export function challengeProgress(c: Challenge, d: MemberData, todayDate: ISODate): number {
  const to = todayDate < c.end_date ? todayDate : c.end_date;
  if (to < c.start_date) return 0;
  const inRange = d.workouts.filter((w) => w.date >= c.start_date && w.date <= to);
  switch (c.metric) {
    case "workouts":
      return inRange.length;
    case "volume":
      return inRange.reduce((s, w) => s + w.volume, 0);
    case "active_days":
      return new Set(inRange.map((w) => w.date)).size;
    case "water_days":
      return waterDays(d, c.start_date, to);
    case "protein_days":
      return proteinDays(d, c.start_date, to);
  }
}

/* ---------------- Leaderboard ---------------- */

export interface WeeklyScore {
  workouts: number;
  volume: number;
  waterDays: number;
  proteinDays: number;
  streak: number;
  points: number;
}

/** Weekly points: rewards consistency over raw strength so everyone can compete. */
export function weeklyScore(d: MemberData, todayDate: ISODate): WeeklyScore {
  const start = weekStart(todayDate);
  const week = d.workouts.filter((w) => w.date >= start && w.date <= todayDate);
  const workouts = new Set(week.map((w) => w.date)).size;
  const volume = week.reduce((s, w) => s + w.volume, 0);
  const wd = waterDays(d, start, todayDate);
  const pd = proteinDays(d, start, todayDate);
  const streak = dayStreak(d.workouts.map((w) => w.date), todayDate);
  const hitTarget = workouts >= d.member.weekly_target ? 150 : 0;
  const points = workouts * 100 + wd * 20 + pd * 20 + Math.min(streak, 14) * 10 + hitTarget + Math.floor(volume / 1000) * 5;
  return { workouts, volume, waterDays: wd, proteinDays: pd, streak, points };
}

/* ---------------- Achievements ---------------- */

export interface AchievementDef {
  code: string;
  title: string;
  description: string;
  icon: string;
  test: (d: MemberData, todayDate: ISODate) => boolean;
}

const totalVolume = (d: MemberData) => d.workouts.reduce((s, w) => s + w.volume, 0);
const dates = (d: MemberData) => d.workouts.map((w) => w.date);

function longestStreak(ds: ISODate[]): number {
  const sorted = [...new Set(ds)].sort();
  let best = 0;
  let cur = 0;
  for (let i = 0; i < sorted.length; i++) {
    cur = i > 0 && addDays(sorted[i - 1], 1) === sorted[i] ? cur + 1 : 1;
    best = Math.max(best, cur);
  }
  return best;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { code: "first_workout", title: "First Rep", description: "Log your first workout", icon: "🏁", test: (d) => d.workouts.length >= 1 },
  { code: "workouts_10", title: "Regular", description: "Log 10 workouts", icon: "💪", test: (d) => d.workouts.length >= 10 },
  { code: "workouts_50", title: "Gym Rat", description: "Log 50 workouts", icon: "🐀", test: (d) => d.workouts.length >= 50 },
  { code: "streak_3", title: "Heating Up", description: "3-day workout streak", icon: "🔥", test: (d) => longestStreak(dates(d)) >= 3 },
  { code: "streak_7", title: "Unbreakable", description: "7-day workout streak", icon: "⚡", test: (d) => longestStreak(dates(d)) >= 7 },
  { code: "volume_10k", title: "10 Tonnes", description: "Lift 10,000 kg total volume", icon: "🏋️", test: (d) => totalVolume(d) >= 10_000 },
  { code: "volume_100k", title: "Mountain Mover", description: "Lift 100,000 kg total volume", icon: "⛰️", test: (d) => totalVolume(d) >= 100_000 },
  {
    code: "weekly_goal",
    title: "On Target",
    description: "Hit your weekly workout target",
    icon: "🎯",
    test: (d, t) => weekStreak(dates(d), d.member.weekly_target, t) >= 1,
  },
  {
    code: "hydrated_3",
    title: "Hydrated",
    description: "Hit your water goal 3 days in the last week",
    icon: "💧",
    test: (d, t) => waterDays(d, addDays(t, -6), t) >= 3,
  },
  {
    code: "protein_5",
    title: "Protein Pro",
    description: "Hit your protein goal 5 days in the last week",
    icon: "🥩",
    test: (d, t) => proteinDays(d, addDays(t, -6), t) >= 5,
  },
  { code: "weigh_in_5", title: "Data Driven", description: "Log 5 weigh-ins", icon: "⚖️", test: (d) => d.metrics.filter((m) => m.weight != null).length >= 5 },
  { code: "first_photo", title: "Snapshot", description: "Add a progress photo", icon: "📸", test: (d) => d.photos.length >= 1 },
];

export function unlockedCodes(d: MemberData, todayDate: ISODate): string[] {
  return ACHIEVEMENTS.filter((a) => a.test(d, todayDate)).map((a) => a.code);
}
