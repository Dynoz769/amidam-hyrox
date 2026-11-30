import type { ISODate } from "./types";

export const APP_TZ = process.env.NEXT_PUBLIC_FITSYNC_TZ || "UTC";

/** Today's date (YYYY-MM-DD) in the app time zone. */
export function today(now: Date = new Date(), tz: string = APP_TZ): ISODate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function toUTC(d: ISODate): Date {
  return new Date(`${d}T00:00:00Z`);
}

export function addDays(d: ISODate, n: number): ISODate {
  const t = toUTC(d);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

export function weekday(d: ISODate): number {
  return toUTC(d).getUTCDay();
}

/** Monday of the week containing d. */
export function weekStart(d: ISODate): ISODate {
  const wd = weekday(d);
  return addDays(d, wd === 0 ? -6 : 1 - wd);
}

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

export function range(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function shortDay(d: ISODate): string {
  return toUTC(d).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

export function prettyDate(d: ISODate): string {
  return toUTC(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
