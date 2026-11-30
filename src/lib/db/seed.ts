import type { Challenge, Member, Routine } from "../types";

/** Same rows as supabase/seed.sql — keep the two in sync. */
const ts = "2026-01-01T00:00:00.000Z";

const base = {
  status: null,
  calorie_target: 2400,
  protein_target: 150,
  carbs_target: 250,
  fat_target: 75,
  water_target_ml: 3000,
  goal_weight: null,
  created_at: ts,
  deleted_at: null,
};

export const seedMembers: Member[] = [
  { ...base, id: "11111111-1111-4111-8111-111111111111", name: "Adam", avatar_emoji: "🦁", avatar_color: "lime", goal: "Sub-75 min HYROX", weekly_target: 5, status: "Race prep mode" },
  { ...base, id: "22222222-2222-4222-8222-222222222222", name: "Member 2", avatar_emoji: "🐺", avatar_color: "cyan", goal: "Build muscle", weekly_target: 4 },
  { ...base, id: "33333333-3333-4333-8333-333333333333", name: "Member 3", avatar_emoji: "🦅", avatar_color: "orange", goal: "Lose 5 kg", weekly_target: 3, calorie_target: 1900 },
  { ...base, id: "44444444-4444-4444-8444-444444444444", name: "Member 4", avatar_emoji: "🐉", avatar_color: "violet", goal: "Run a 10K", weekly_target: 4 },
];

export const seedRoutines: Routine[] = [
  {
    id: "aaaaaaa1-0000-4000-8000-000000000001",
    member_id: seedMembers[0].id,
    name: "HYROX Strength",
    weekday: 1,
    exercises: [
      { name: "Back Squat", sets: 4, reps: "6" },
      { name: "Sled Push", sets: 4, reps: "20 m" },
      { name: "Wall Balls", sets: 3, reps: "25" },
      { name: "Farmers Carry", sets: 3, reps: "40 m" },
    ],
    created_at: ts,
  },
  {
    id: "aaaaaaa1-0000-4000-8000-000000000002",
    member_id: seedMembers[1].id,
    name: "Push Day",
    weekday: null,
    exercises: [
      { name: "Bench Press", sets: 4, reps: "8" },
      { name: "Overhead Press", sets: 3, reps: "10" },
      { name: "Incline DB Press", sets: 3, reps: "12" },
      { name: "Triceps Pushdown", sets: 3, reps: "15" },
    ],
    created_at: ts,
  },
];

export const seedChallenges: Challenge[] = [
  {
    id: "ccccccc1-0000-4000-8000-000000000001",
    title: "December Grind",
    description: "16 workouts before the holidays. No excuses.",
    metric: "workouts",
    target: 16,
    start_date: "2026-12-01",
    end_date: "2026-12-31",
    created_at: ts,
  },
];
