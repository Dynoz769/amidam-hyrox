"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { workoutVolume } from "@/lib/stats";
import { askCoach } from "@/lib/coach";
import type { TableName } from "@/lib/types";
import {
  challengeInput,
  coachInput,
  date,
  foodInput,
  id,
  memberInput,
  metricInput,
  routineInput,
  waterInput,
  workoutInput,
} from "@/lib/validation";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

import { ACTIVE_COOKIE } from "@/lib/constants";

async function run<T>(scope: string, fn: () => Promise<T>, limit = 60): Promise<ActionResult<T>> {
  try {
    await rateLimit(scope, limit);
    const data = await fn();
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Invalid input" };
    console.error(`[fitsync] ${scope}`, err);
    return { ok: false, error: err instanceof Error ? err.message : "Something went wrong" };
  }
}

async function requireMember(memberId: unknown) {
  const mid = id.parse(memberId);
  const m = await db().get("members", mid);
  if (!m || m.deleted_at) throw new Error("Member not found");
  return m;
}

/** Deletes a member-owned row only if it really belongs to that member. */
async function removeOwned(table: TableName, rowId: unknown, memberId: unknown) {
  const rid = id.parse(rowId);
  const mid = id.parse(memberId);
  const row = (await db().get(table, rid)) as { member_id?: string } | null;
  if (!row || row.member_id !== mid) throw new Error("Entry not found");
  await db().remove(table, rid);
}

/* ---------- active profile (a convenience cookie, NOT authentication) ---------- */

export async function setActiveMember(memberId: string) {
  const mid = id.parse(memberId);
  (await cookies()).set(ACTIVE_COOKIE, mid, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

/* ---------- members ---------- */

export async function createMember(input: unknown) {
  return run("member", async () => {
    const data = memberInput.parse(input);
    const count = (await db().list("members")).filter((m) => !m.deleted_at).length;
    if (count >= 30) throw new Error("This group is full (30 members max).");
    const m = await db().insert("members", { ...data, deleted_at: null });
    return { id: m.id };
  }, 10);
}

export async function updateMember(memberId: string, input: unknown) {
  return run("member", async () => {
    await requireMember(memberId);
    await db().update("members", memberId, memberInput.parse(input));
  });
}

/** Soft delete: the profile disappears but data is kept and can be restored in the database. */
export async function deleteMember(memberId: string, confirmName: string) {
  return run("member", async () => {
    const m = await requireMember(memberId);
    if (confirmName.trim() !== m.name) throw new Error("Type the member's name exactly to confirm.");
    await db().update("members", m.id, { deleted_at: new Date().toISOString() });
  }, 10);
}

/* ---------- routines ---------- */

export async function saveRoutine(memberId: string, input: unknown, routineId?: string) {
  return run("routine", async () => {
    await requireMember(memberId);
    const data = routineInput.parse(input);
    if (routineId) {
      const r = await db().get("routines", id.parse(routineId));
      if (!r || r.member_id !== memberId) throw new Error("Routine not found");
      await db().update("routines", r.id, data);
    } else {
      await db().insert("routines", { ...data, member_id: memberId });
    }
  });
}

export async function deleteRoutine(memberId: string, routineId: string) {
  return run("routine", () => removeOwned("routines", routineId, memberId));
}

/* ---------- workouts ---------- */

export async function logWorkout(memberId: string, input: unknown) {
  return run("workout", async () => {
    await requireMember(memberId);
    const data = workoutInput.parse(input);
    const exercises = data.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.reps > 0) })).filter((e) => e.sets.length);
    await db().insert("workouts", { ...data, exercises, volume: workoutVolume(exercises), member_id: memberId });
  });
}

export async function deleteWorkout(memberId: string, workoutId: string) {
  return run("workout", () => removeOwned("workouts", workoutId, memberId));
}

/* ---------- nutrition & water ---------- */

export async function addFood(memberId: string, input: unknown) {
  return run("food", async () => {
    await requireMember(memberId);
    await db().insert("food_logs", { ...foodInput.parse(input), member_id: memberId });
  }, 120);
}

export async function deleteFood(memberId: string, foodId: string) {
  return run("food", () => removeOwned("food_logs", foodId, memberId), 120);
}

export async function addWater(memberId: string, input: unknown) {
  return run("water", async () => {
    await requireMember(memberId);
    await db().insert("water_logs", { ...waterInput.parse(input), member_id: memberId });
  }, 120);
}

/* ---------- body metrics & photos ---------- */

export async function addMetric(memberId: string, input: unknown) {
  return run("metric", async () => {
    await requireMember(memberId);
    await db().insert("body_metrics", { ...metricInput.parse(input), member_id: memberId });
  });
}

export async function deleteMetric(memberId: string, metricId: string) {
  return run("metric", () => removeOwned("body_metrics", metricId, memberId));
}

const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function uploadPhoto(memberId: string, form: FormData) {
  return run("photo", async () => {
    await requireMember(memberId);
    const file = form.get("photo");
    if (!(file instanceof File) || file.size === 0) throw new Error("Choose a photo first.");
    const ext = PHOTO_TYPES[file.type];
    if (!ext) throw new Error("Use a JPEG, PNG or WebP image.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Photo must be under 5 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const sig = bytes.subarray(0, 4);
    const looksLikeImage =
      (sig[0] === 0xff && sig[1] === 0xd8) || (sig[0] === 0x89 && sig[1] === 0x50) || (sig[0] === 0x52 && sig[1] === 0x49);
    if (!looksLikeImage) throw new Error("That file is not a valid image.");
    const path = `${memberId}/${randomUUID()}.${ext}`;
    await db().putFile(path, bytes, file.type);
    const caption = String(form.get("caption") ?? "").trim().slice(0, 120) || null;
    await db().insert("progress_photos", { member_id: memberId, date: date.parse(form.get("date")), path, caption });
  }, 20);
}

export async function deletePhoto(memberId: string, photoId: string) {
  return run("photo", async () => {
    const p = await db().get("progress_photos", id.parse(photoId));
    if (!p || p.member_id !== memberId) throw new Error("Photo not found");
    await db().removeFile(p.path);
    await db().remove("progress_photos", p.id);
  });
}

/* ---------- challenges ---------- */

export async function createChallenge(input: unknown) {
  return run("challenge", async () => {
    await db().insert("challenges", challengeInput.parse(input));
  }, 10);
}

export async function deleteChallenge(challengeId: string) {
  return run("challenge", () => db().remove("challenges", id.parse(challengeId)), 10);
}

export async function toggleChallenge(challengeId: string, memberId: string) {
  return run("challenge", async () => {
    await requireMember(memberId);
    const cid = id.parse(challengeId);
    if (!(await db().get("challenges", cid))) throw new Error("Challenge not found");
    const existing = (await db().list("challenge_participants", { eq: { challenge_id: cid, member_id: memberId } }))[0];
    if (existing) await db().remove("challenge_participants", existing.id);
    else await db().insert("challenge_participants", { challenge_id: cid, member_id: memberId });
  });
}

/* ---------- AI coach ---------- */

export async function coachReply(memberId: string, input: unknown): Promise<ActionResult<string>> {
  try {
    await rateLimit("coach", 10);
    const m = await requireMember(memberId);
    const { messages } = coachInput.parse(input);
    return { ok: true, data: await askCoach(m, messages) };
  } catch (err) {
    console.error("[fitsync] coach", err);
    return { ok: false, error: err instanceof Error ? err.message : "Coach is unavailable" };
  }
}
