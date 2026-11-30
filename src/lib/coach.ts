import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { loadMemberData } from "./data";
import { today } from "./dates";
import { coachTips, memberSnapshot } from "./tips";
import type { Member } from "./types";

type ChatMessage = { role: "user" | "assistant"; content: string };

const SYSTEM = `You are FITSYNC Coach, a friendly, direct fitness coach inside a private workout app shared by a small group of friends.
Give practical, specific advice grounded in the member's data below. Keep replies under 180 words, use short paragraphs or bullet points, and suggest concrete sets, reps, foods or habits.
You are not a doctor: for pain, injury, medical conditions or extreme dieting, recommend seeing a qualified professional.`;

let client: Anthropic | null = null;

export function coachEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export async function askCoach(member: Member, messages: ChatMessage[]): Promise<string> {
  const data = await loadMemberData(member);
  const t = today();

  if (!coachEnabled()) {
    const tips = coachTips(data, t).map((x) => `${x.icon} ${x.text}`).join("\n");
    return `AI coach is offline (no ANTHROPIC_API_KEY set), so here are insights from your data:\n\n${tips}`;
  }

  client ??= new Anthropic();
  const response = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: `${SYSTEM}\n\nMember data:\n${memberSnapshot(data, t)}`,
    messages,
  });

  if (response.stop_reason === "refusal") {
    return "I can't help with that one. Ask me about your training, nutrition or recovery instead.";
  }
  const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
  return text || "I didn't catch that. Try asking again.";
}
