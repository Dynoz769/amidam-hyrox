import { describe, expect, it } from "vitest";
import { addDays, today, weekStart } from "@/lib/dates";
import { challengeProgress, dayStreak, personalRecords, unlockedCodes, weekStreak, weeklyScore, workoutVolume, type MemberData } from "@/lib/stats";
import { seedMembers } from "@/lib/db/seed";
import type { Challenge, Workout } from "@/lib/types";

const T = "2026-11-30"; // a Monday

function w(date: string, sets: [number, number][] = [[5, 100]], name = "Squat"): Workout {
  const exercises = [{ name, sets: sets.map(([reps, weight]) => ({ reps, weight })) }];
  return { id: date + name, member_id: "m", date, title: "W", duration_min: 45, notes: null, exercises, volume: workoutVolume(exercises), created_at: `${date}T10:00:00Z` };
}

const data = (workouts: Workout[]): MemberData => ({ member: seedMembers[0], workouts, food: [], water: [], metrics: [], photos: [] });

describe("dates", () => {
  it("finds Monday week start", () => {
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
  });
  it("formats today in a time zone", () => {
    expect(today(new Date("2026-11-30T23:30:00Z"), "Asia/Kuala_Lumpur")).toBe("2026-12-01");
  });
});

describe("streaks", () => {
  it("counts consecutive days and tolerates today not logged yet", () => {
    expect(dayStreak(["2026-11-27", "2026-11-28", "2026-11-29"], T)).toBe(3);
    expect(dayStreak(["2026-11-29", T], T)).toBe(2);
    expect(dayStreak(["2026-11-27"], T)).toBe(0);
  });
  it("counts consecutive weeks meeting the target", () => {
    const dates = ["2026-11-23", "2026-11-24", "2026-11-16", "2026-11-17"];
    expect(weekStreak(dates, 2, T)).toBe(2);
    expect(weekStreak(dates, 3, T)).toBe(0);
  });
});

describe("records & scoring", () => {
  it("computes volume and best e1RM", () => {
    const ws = [w("2026-11-20", [[5, 100]]), w("2026-11-27", [[3, 110], [8, 80]])];
    expect(ws[1].volume).toBe(970);
    const pr = personalRecords(ws)[0];
    expect(pr).toMatchObject({ exercise: "Squat", weight: 110, reps: 3 });
  });
  it("scores the week and unlocks achievements", () => {
    const d = data([w(addDays(T, -1)), w(T)]);
    const s = weeklyScore(d, T);
    expect(s.workouts).toBe(1); // only Monday is in this week
    expect(s.points).toBeGreaterThan(100);
    expect(unlockedCodes(d, T)).toContain("first_workout");
  });
  it("measures challenge progress within its window", () => {
    const c: Challenge = { id: "c", title: "x", description: null, metric: "workouts", target: 3, start_date: "2026-11-28", end_date: "2026-12-05", created_at: "" };
    expect(challengeProgress(c, data([w("2026-11-27"), w("2026-11-28"), w(T)]), T)).toBe(2);
  });
});
