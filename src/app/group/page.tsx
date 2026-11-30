import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft, Activity, CalendarCheck, Dumbbell, Flame, Swords, Users } from "lucide-react";
import { loadChallenges, loadGroup, summarize } from "@/lib/data";
import { db } from "@/lib/db";
import { addDays, prettyDate, today, weekStart } from "@/lib/dates";
import { ACHIEVEMENTS, METRIC_LABELS, challengeProgress, dayStreak, nutritionTotals, waterTotal } from "@/lib/stats";
import { ACTIVE_COOKIE } from "@/lib/constants";
import { Avatar } from "@/components/avatar";
import { Card, CardTitle } from "@/components/ui/card";
import { Bar } from "@/components/ring";
import { Leaderboard } from "@/components/dashboard/leaderboard";
import { ChallengeList } from "@/components/dashboard/challenge-list";
import { DeleteChallenge, NewChallenge } from "@/components/group/challenge-admin";
import { fmt } from "@/lib/utils";

export default async function GroupPage() {
  const t = today();
  const [group, { challenges, participants }, achievements, jar] = await Promise.all([loadGroup(), loadChallenges(), db().list("achievements"), cookies()]);
  const active = group.find((g) => g.member.id === jar.get(ACTIVE_COOKIE)?.value);
  const summaries = group.map(summarize);
  const ws = weekStart(t);

  const totalTarget = group.reduce((s, g) => s + g.member.weekly_target, 0);
  const totalDone = summaries.reduce((s, x) => s + Math.min(x.weekWorkouts, x.member.weekly_target), 0);
  const weekVolume = group.reduce((s, g) => s + g.workouts.filter((w) => w.date >= ws).reduce((a, w) => a + w.volume, 0), 0);
  const trainedToday = summaries.filter((s) => s.trainedToday).length;
  const groupStreak = dayStreak(group.flatMap((g) => g.workouts.map((w) => w.date)), t);
  const recent = group
    .flatMap((g) => g.workouts.map((w) => ({ w, m: g.member })))
    .sort((a, b) => b.w.date.localeCompare(a.w.date) || b.w.created_at.localeCompare(a.w.created_at))
    .slice(0, 12);
  const liveChallenges = challenges.filter((c) => c.end_date >= t);
  const memberIds = new Set(group.map((g) => g.member.id));
  const groupBadges = achievements.filter((a) => memberIds.has(a.member_id)).length;

  return (
    <main className="bg-grid min-h-dvh">
      <div className="mx-auto max-w-5xl space-y-4 px-4 pb-16 pt-6">
        <header className="flex items-center justify-between">
          <Link href={active ? `/m/${active.member.id}` : "/"} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> {active ? `Back to ${active.member.name}` : "Profiles"}
          </Link>
          <span className="font-display tracking-[0.2em] text-primary">FITSYNC</span>
        </header>
        <div>
          <h1 className="font-display text-3xl tracking-tight sm:text-4xl">The Crew</h1>
          <p className="text-sm text-muted-foreground">Friendly accountability. Week of {prettyDate(ws)}.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat icon={<CalendarCheck className="size-4 text-primary" />} label="Weekly completion" value={`${totalTarget ? Math.round((totalDone / totalTarget) * 100) : 0}%`} sub={`${totalDone}/${totalTarget} workouts`} />
          <Stat icon={<Activity className="size-4 text-sky-400" />} label="Trained today" value={`${trainedToday}/${group.length}`} sub="members" />
          <Stat icon={<Dumbbell className="size-4 text-amber-400" />} label="Volume this week" value={`${fmt(weekVolume / 1000, 1)}t`} sub="lifted together" />
          <Stat icon={<Flame className="size-4 text-orange-400" />} label="Crew streak" value={`${groupStreak}d`} sub="someone trained" />
        </div>

        <Card>
          <CardTitle icon={<Users className="size-4" />}>Today</CardTitle>
          <ul className="grid gap-2 sm:grid-cols-2">
            {group.map((g) => {
              const s = summaries.find((x) => x.member.id === g.member.id)!;
              const food = nutritionTotals(g.food, t);
              const water = waterTotal(g.water, t);
              return (
                <li key={g.member.id}>
                  <Link href={`/m/${g.member.id}`} className="flex items-center gap-3 rounded-xl bg-muted/60 p-3 hover:bg-muted">
                    <Avatar emoji={g.member.avatar_emoji} color={g.member.avatar_color} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 font-semibold">
                        {g.member.name}
                        {s.trainedToday ? <span className="rounded-full bg-primary/20 px-2 text-[10px] text-primary">TRAINED</span> : <span className="rounded-full bg-muted px-2 text-[10px] text-muted-foreground">REST / PENDING</span>}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {fmt(food.calories)} kcal · {(water / 1000).toFixed(1)}L water · {s.weekWorkouts}/{g.member.weekly_target} this week
                      </p>
                      <Bar value={s.weekWorkouts} max={g.member.weekly_target} className="mt-1.5 h-1.5" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <CardTitle icon={<Swords className="size-4 text-primary" />}>Challenges</CardTitle>
              <div className="mb-3">
                <NewChallenge start={t} end={addDays(t, 6)} />
              </div>
            </div>
            {liveChallenges.length === 0 && <p className="text-sm text-muted-foreground">No active challenges. Start one!</p>}
            <div className="space-y-4">
              {liveChallenges.map((c) => {
                const ps = participants.filter((p) => p.challenge_id === c.id);
                const rows = group
                  .filter((g) => ps.some((p) => p.member_id === g.member.id))
                  .map((g) => ({ m: g.member, v: challengeProgress(c, g, t) }))
                  .sort((a, b) => b.v - a.v);
                return (
                  <div key={c.id} className="rounded-xl bg-muted/50 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{c.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {c.description ? `${c.description} · ` : ""}
                          {fmt(c.target)} {METRIC_LABELS[c.metric].unit} · {prettyDate(c.start_date)}–{prettyDate(c.end_date)}
                          {c.start_date > t && " · starts soon"}
                        </p>
                      </div>
                      <DeleteChallenge id={c.id} title={c.title} />
                    </div>
                    <ul className="mt-2 space-y-2">
                      {rows.map(({ m, v }) => (
                        <li key={m.id} className="flex items-center gap-2 text-xs">
                          <Avatar emoji={m.avatar_emoji} color={m.avatar_color} size="sm" />
                          <span className="w-20 truncate">{m.name}</span>
                          <Bar value={v} max={c.target} className="flex-1" />
                          <span className="w-16 text-right tabular-nums">{fmt(v)}/{fmt(c.target)}</span>
                        </li>
                      ))}
                      {!rows.length && <li className="text-xs text-muted-foreground">Nobody has joined yet.</li>}
                    </ul>
                  </div>
                );
              })}
            </div>
            {active && liveChallenges.length > 0 && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-2 text-xs text-muted-foreground">Join or leave as {active.member.name}</p>
                <ChallengeList
                  memberId={active.member.id}
                  items={liveChallenges.map((c) => ({
                    challenge: c,
                    joined: participants.some((p) => p.challenge_id === c.id && p.member_id === active.member.id),
                    progress: challengeProgress(c, active, t),
                    participants: participants.filter((p) => p.challenge_id === c.id).length,
                  }))}
                />
              </div>
            )}
          </Card>

          <Leaderboard rows={summaries} highlight={active?.member.id} />

          <Card>
            <CardTitle>Recent workouts</CardTitle>
            {recent.length ? (
              <ul className="space-y-2">
                {recent.map(({ w, m }) => (
                  <li key={w.id} className="flex items-center gap-3 text-sm">
                    <Avatar emoji={m.avatar_emoji} color={m.avatar_color} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate">
                        <b>{m.name}</b> · {w.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {prettyDate(w.date)} · {w.duration_min} min · {fmt(w.volume)} kg
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No workouts yet. Who&apos;s first?</p>
            )}
          </Card>

          <Card>
            <CardTitle>Group achievements · {groupBadges} badges</CardTitle>
            <ul className="space-y-2">
              {ACHIEVEMENTS.map((a) => {
                const who = group.filter((g) => achievements.some((x) => x.member_id === g.member.id && x.code === a.code));
                return (
                  <li key={a.code} className="flex items-center gap-3 text-sm">
                    <span className={`text-xl ${who.length ? "" : "opacity-30 grayscale"}`}>{a.icon}</span>
                    <span className="flex-1">
                      <b>{a.title}</b> <span className="text-[11px] text-muted-foreground">{a.description}</span>
                    </span>
                    <span className="flex -space-x-2">
                      {who.map((g) => (
                        <Avatar key={g.member.id} emoji={g.member.avatar_emoji} color={g.member.avatar_color} size="sm" className="size-6 text-xs" />
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </main>
  );
}

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground">{sub}</div>
    </Card>
  );
}
