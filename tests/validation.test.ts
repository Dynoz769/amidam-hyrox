import { describe, expect, it } from "vitest";
import { memberInput, metricInput, waterInput, workoutInput } from "@/lib/validation";

describe("validation", () => {
  it("coerces member form data", () => {
    const m = memberInput.parse({ name: " Sam ", avatar_emoji: "🦁", avatar_color: "lime", goal: "", status: "", weekly_target: "4", calorie_target: "2200", protein_target: "140", carbs_target: "200", fat_target: "70", water_target_ml: "3000", goal_weight: "" });
    expect(m).toMatchObject({ name: "Sam", status: null, goal_weight: null, weekly_target: 4 });
  });
  it("rejects bad input", () => {
    expect(memberInput.safeParse({ name: "" }).success).toBe(false);
    expect(waterInput.safeParse({ date: "2026-11-30", ml: 0 }).success).toBe(false);
    expect(metricInput.safeParse({ date: "2026-11-30" }).success).toBe(false);
    expect(workoutInput.safeParse({ date: "nope", title: "x", duration_min: 1, notes: "", exercises: [] }).success).toBe(false);
  });
});
