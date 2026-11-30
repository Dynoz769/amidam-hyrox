import { z } from "zod";

const num = (min: number, max: number) => z.coerce.number().finite().min(min).max(max);
const optNum = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), num(min, max).nullable());
const text = (max: number) => z.string().trim().max(max);
export const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");
export const id = z.string().uuid();

export const AVATAR_COLORS = ["lime", "cyan", "orange", "violet", "rose", "amber", "emerald", "sky"] as const;

export const memberInput = z.object({
  name: text(40).min(1, "Name is required"),
  avatar_emoji: text(8).min(1),
  avatar_color: z.enum(AVATAR_COLORS),
  goal: text(80),
  status: text(60).transform((s) => s || null),
  weekly_target: num(1, 14).int(),
  calorie_target: num(800, 8000).int(),
  protein_target: num(0, 500).int(),
  carbs_target: num(0, 1000).int(),
  fat_target: num(0, 400).int(),
  water_target_ml: num(500, 10000).int(),
  goal_weight: optNum(30, 300),
});

export const routineInput = z.object({
  name: text(60).min(1),
  weekday: z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), z.coerce.number().int().min(0).max(6).nullable()),
  exercises: z
    .array(z.object({ name: text(60).min(1), sets: num(1, 20).int(), reps: text(20).min(1) }))
    .min(1)
    .max(30),
});

export const workoutInput = z.object({
  date,
  title: text(60).min(1),
  duration_min: num(0, 600).int(),
  notes: text(500).transform((s) => s || null),
  exercises: z
    .array(
      z.object({
        name: text(60).min(1),
        sets: z.array(z.object({ reps: num(0, 1000).int(), weight: num(0, 1000) })).min(1).max(30),
      }),
    )
    .max(40),
});

export const foodInput = z.object({
  date,
  meal: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  name: text(80).min(1),
  calories: num(0, 10000).int(),
  protein: num(0, 1000),
  carbs: num(0, 2000),
  fat: num(0, 1000),
});

export const waterInput = z.object({ date, ml: num(-5000, 5000).int().refine((n) => n !== 0) });

export const metricInput = z
  .object({
    date,
    weight: optNum(20, 400),
    body_fat: optNum(1, 70),
    waist: optNum(20, 300),
    chest: optNum(20, 300),
    arms: optNum(5, 100),
    hips: optNum(20, 300),
    thighs: optNum(10, 150),
  })
  .refine((m) => Object.entries(m).some(([k, v]) => k !== "date" && v != null), "Enter at least one value");

export const challengeInput = z
  .object({
    title: text(60).min(1),
    description: text(200).transform((s) => s || null),
    metric: z.enum(["workouts", "volume", "water_days", "protein_days", "active_days"]),
    target: num(1, 10_000_000),
    start_date: date,
    end_date: date,
  })
  .refine((c) => c.end_date >= c.start_date, "End date must be after start date");

export const coachInput = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(20),
});
