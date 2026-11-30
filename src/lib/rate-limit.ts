import "server-only";
import { headers } from "next/headers";

const buckets = new Map<string, { tokens: number; at: number }>();

/**
 * Best-effort, per-instance token bucket keyed by client IP.
 * Good enough to stop a runaway script; not a substitute for a real access control.
 */
export async function rateLimit(scope: string, perMinute = 60): Promise<void> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: perMinute, at: now };
  b.tokens = Math.min(perMinute, b.tokens + ((now - b.at) / 60_000) * perMinute);
  b.at = now;
  if (b.tokens < 1) throw new Error("Slow down — too many requests. Try again in a minute.");
  b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 5000) buckets.clear();
}
