import Link from "next/link";
import { notFound } from "next/navigation";
import { Bot, CalendarCheck, Dumbbell, Flame, Medal, Scale, Target } from "lucide-react";
import { getMember, loadGroup, loadMemberData, summarize, syncAchievements } from "@/lib/data";
import { challengeViews } from "@/lib/challenges";
import { addDays, prettyDate, today, weekday } from "@/lib/dates";
import { ACHIEVEMENTS, dayStreak, latestWeight, nutritionTotals, personalRecords, waterTotal, weekStreak, workoutsInWeek } from "@/lib/stats";
import { coachTips } from "@/lib/tips";
import { db } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Ring } from "@/components/ring";
import { TrendLine } from "@/components/charts";
import { MacroCard } from "@/components/dashboard/macro-card";
import { WaterCard } from "@/components/dashboard/water-card";
import { Leaderboard } from "@/components/dashboard/leaderboard";
import { ChallengeList } from "@/components/dashboard/challenge-list";
import { fmt } from "@/lib/utils";

export default async function Dashboard({ params }: PageProps<"/m/[id]">) {
  const { id } = await params;
  const member = await getMember(id);
  if (!member) notFound();
  const t = today();

  const [data, group, routines] = await Promise.all([loadMemberData(member), loadGroup(), db().list("routines", { eq: { member_id: id } })]);
  const [achievements, challenges] = await Promise.all([syncAchievements(data), challengeViews(data, t)]);

  const dates = data.workouts.map((w) => w.date);
  const streak = dayStreak(dates, t);
  const weeks = weekStreak(dates, member.weekly_target, t);
  const week = workoutsInWeek(data.workouts, t);
  const todays = data.workouts.filter((w) => w.date === t);
  const plan = routines.find((r) => r.weekday === weekday(t)) ?? routines.find((r) => r.weekday == null) ?? routines[0];
  const prs = personalRecords(data.workouts).slice(0, 4);
  const weight = latestWeight(data.metrics);
  const weightSeries = data.metrics
    .filter((m) => m.weight != null && m.date >= addDays(t, -90))
    .map((m) => ({ label: prettyDate(m.date), value: m.weight }));
  const unlocked = new Set(achievements.map((a) => a.code));
  const tips = coachTips(data, t);
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: process.env.NEXT_PUBLIC_FITSYNC_TZ || "UTC" }).format(new Date()));
  const greeting = hour < 12 ? "Morning" : hour < 18 ? "Afternoon" : "Evening";

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-[#151a0c] via-card to-card p-5 sm:p-6">
        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-primary/10 blur-3xl" />
        <p className="text-sm text-muted-foreground">
          {greeting}, {prettyDate(t)}
        </p>
        <h1 className="font-display mt-1 text-3xl tracking-tight sm:text-4xl">
          Let&apos;s go, <span className="text-primary">{member.name}</span>
        </h1>
        {member.goal && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Target className="size-4" /> {member.goal}
          </p>
        )}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <Stat icon={<Flame className="size-4 text-orange-400" />} value={`${streak}`} label="day streak" />
          <Stat icon={<CalendarCheck className="size-4 text-primary" />} value={`${week}/${member.weekly_target}`} label="this week" />
          <Stat icon={<Medal className="size-4 text-amber-400" />} value={`${weeks}`} label="week streak" />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <CardTitle icon={<Dumbbell className="size-4 text-primary" />}>Today&apos;s workout</CardTitle>
            <Ring value={week} max={member.weekly_target} size={44} stroke={5}>
              <span className="text-[10px] font-bold">{week}</span>
            </Ring>
          </div>
          {todays.length > 0 ? (
            <div className="space-y-2">
              {todays.map((w) => (
                <div key={w.id} className="rounded-xl bg-primary/10 p-3 ring-1 ring-primary/30">
                  <p className="font-semibold">✅ {w.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {w.duration_min} min · {w.exercises.length} exercises · {fmt(w.volume)} kg volume
                  </p>
                </div>
              ))}
              <Button asChild variant="secondary" className="w-full">
                <Link href={`/m/${id}/workouts`}>Log another</Link>
              </Button>
            </div>
          ) : plan ? (
            <div>
              <p className="text-lg font-bold">{plan.name}</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {plan.exercises.slice(0, 5).map((e, i) => (
                  <li key={i} className="flex justify-between">
                    <span>{e.name}</span>
                    <span>
                      {e.sets} × {e.reps}
                    </span>
                  </li>
                ))}
              </ul>
              <Button asChild className="mt-4 w-full">
                <Link href={`/m/${id}/workouts?routine=${plan.id}`}>Start workout</Link>
              </Button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">No routine planned. Build one or log a free session.</p>
              <Button asChild className="mt-4 w-full">
                <Link href={`/m/${id}/workouts`}>Log workout</Link>
              </Button>
            </div>
          )}
        </Card>

        <MacroCard member={member} totals={nutritionTotals(data.food, t)} />
        <WaterCard memberId={id} date={t} ml={waterTotal(data.water, t)} target={member.water_target_ml} />

        <Card>
          <div className="flex items-center justify-between">
            <CardTitle icon={<Scale className="size-4 text-sky-400" />}>Weight trend</CardTitle>
            <span className="mb-3 text-sm font-bold">{weight != null ? `${weight} kg` : "—"}</span>
          </div>
          <TrendLine data={weightSeries} unit="kg" goal={member.goal_weight} height={150} />
          <Link href={`/m/${id}/progress`} className="mt-2 block text-xs font-semibold text-primary">
            Log weigh-in →
          </Link>
        </Card>

        <Card>
          <CardTitle>Challenges</CardTitle>
          <ChallengeList items={challenges} memberId={id} />
        </Card>

        <Card>
          <CardTitle icon={<Medal className="size-4 text-amber-400" />}>Personal records</CardTitle>
          {prs.length ? (
            <ul className="divide-y divide-border">
              {prs.map((p) => (
                <li key={p.exercise} className="flex items-center justify-between py-2 text-sm">
                  <span className="font-medium">{p.exercise}</span>
                  <span className="text-muted-foreground">
                    <b className="text-foreground">
                      {p.weight}kg × {p.reps}
                    </b>{" "}
                    · e1RM {p.e1rm}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Log weighted sets to start tracking PRs.</p>
          )}
        </Card>

        <Card className="md:col-span-2">
          <div className="flex items-center justify-between">
            <CardTitle icon={<Bot className="size-4 text-primary" />}>AI coach</CardTitle>
            <Link href={`/m/${id}/coach`} className="mb-3 text-xs font-semibold text-primary">
              Chat with coach →
            </Link>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {tips.map((tip, i) => (
              <li key={i} className="flex gap-2 rounded-xl bg-muted/60 p-3 text-sm">
                <span>{tip.icon}</span>
                <span>{tip.text}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Leaderboard rows={group.map(summarize)} highlight={id} limit={5} />

        <Card>
          <CardTitle>Achievements · {unlocked.size}/{ACHIEVEMENTS.length}</CardTitle>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {ACHIEVEMENTS.map((a) => (
              <div
                key={a.code}
                title={`${a.title}: ${a.description}`}
                className={`grid aspect-square place-items-center rounded-xl text-2xl ${unlocked.has(a.code) ? "bg-primary/15 ring-1 ring-primary/40" : "bg-muted opacity-30 grayscale"}`}
              >
                {a.icon}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-black/30 p-3 backdrop-blur">
      {icon}
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
