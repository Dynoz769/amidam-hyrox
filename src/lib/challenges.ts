import "server-only";
import { loadChallenges } from "./data";
import { challengeProgress, type MemberData } from "./stats";
import type { ChallengeView } from "@/components/dashboard/challenge-list";
import type { ISODate } from "./types";

/** Active and upcoming challenges from the point of view of one member. */
export async function challengeViews(d: MemberData, t: ISODate): Promise<ChallengeView[]> {
  const { challenges, participants } = await loadChallenges();
  return challenges
    .filter((c) => c.end_date >= t)
    .map((c) => {
      const ps = participants.filter((p) => p.challenge_id === c.id);
      return {
        challenge: c,
        joined: ps.some((p) => p.member_id === d.member.id),
        progress: challengeProgress(c, d, t),
        participants: ps.length,
      };
    });
}
