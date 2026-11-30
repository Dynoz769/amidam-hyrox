import "server-only";
import { db } from "./db";
import { addDays, today } from "./dates";
import {
  type MemberData,
  ACHIEVEMENTS,
  dayStreak,
  latestWeight,
  personalRecords,
  unlockedCodes,
  weeklyScore,
  workoutsInWeek,
} from "./stats";
import type { Achievement, Challenge, ChallengeParticipant, Member } from "./types";

/** Rows older than this are not needed for dashboards, streaks or weekly stats. */
const HISTORY_DAYS = 400;

export async function listMembers(): Promise<Member[]> {
  const rows = await db().list("members");
  return rows.filter((m) => !m.deleted_at).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function getMember(id: string): Promise<Member | null> {
  const m = await db().get("members", id);
  return m && !m.deleted_at ? m : null;
}

export async function loadMemberData(member: Member): Promise<MemberData> {
  const since = addDays(today(), -HISTORY_DAYS);
  const eq = { member_id: member.id };
  const s = db();
  const [workouts, food, water, metrics, photos] = await Promise.all([
    s.list("workouts", { eq, since }),
    s.list("food_logs", { eq, since }),
    s.list("water_logs", { eq, since }),
    s.list("body_metrics", { eq }),
    s.list("progress_photos", { eq }),
  ]);
  const byDate = <T extends { date: string; created_at: string }>(a: T, b: T) =>
    a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at);
  return {
    member,
    workouts: workouts.sort(byDate),
    food: food.sort(byDate),
    water: water.sort(byDate),
    metrics: metrics.sort(byDate),
    photos: photos.sort(byDate),
  };
}

/** Persists newly unlocked achievements and returns all unlocked rows. */
export async function syncAchievements(d: MemberData): Promise<Achievement[]> {
  const s = db();
  const existing = await s.list("achievements", { eq: { member_id: d.member.id } });
  const have = new Set(existing.map((a) => a.code));
  const fresh = unlockedCodes(d, today()).filter((c) => !have.has(c));
  for (const code of fresh) {
    try {
      existing.push(await s.insert("achievements", { member_id: d.member.id, code }));
    } catch {
      /* unique race — already stored */
    }
  }
  return existing;
}

export interface MemberSummary {
  member: Member;
  streak: number;
  weekWorkouts: number;
  points: number;
  weight: number | null;
  trainedToday: boolean;
  lastWorkout: { title: string; date: string } | null;
}

export function summarize(d: MemberData): MemberSummary {
  const t = today();
  const last = d.workouts.at(-1);
  return {
    member: d.member,
    streak: dayStreak(d.workouts.map((w) => w.date), t),
    weekWorkouts: workoutsInWeek(d.workouts, t),
    points: weeklyScore(d, t).points,
    weight: latestWeight(d.metrics),
    trainedToday: d.workouts.some((w) => w.date === t),
    lastWorkout: last ? { title: last.title, date: last.date } : null,
  };
}

export async function loadGroup(): Promise<MemberData[]> {
  const members = await listMembers();
  return Promise.all(members.map(loadMemberData));
}

export async function loadChallenges(): Promise<{ challenges: Challenge[]; participants: ChallengeParticipant[] }> {
  const [challenges, participants] = await Promise.all([db().list("challenges"), db().list("challenge_participants")]);
  return { challenges: challenges.sort((a, b) => b.start_date.localeCompare(a.start_date)), participants };
}

export { ACHIEVEMENTS, personalRecords };
