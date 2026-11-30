import { notFound } from "next/navigation";
import { getMember, loadMemberData } from "@/lib/data";
import { db } from "@/lib/db";
import { addDays, prettyDate, today, weekStart } from "@/lib/dates";
import { personalRecords } from "@/lib/stats";
import { Card, CardTitle } from "@/components/ui/card";
import { Bars } from "@/components/charts";
import { WorkoutLogger } from "@/components/workouts/workout-logger";
import { Routines } from "@/components/workouts/routines";
import { WorkoutHistory } from "@/components/workouts/history";

export default async function WorkoutsPage({ params, searchParams }: PageProps<"/m/[id]/workouts">) {
  const { id } = await params;
  const { routine: routineId } = await searchParams;
  const member = await getMember(id);
  if (!member) notFound();
  const t = today();
  const [data, routines] = await Promise.all([loadMemberData(member), db().list("routines", { eq: { member_id: id } })]);
  const routine = routines.find((r) => r.id === routineId);

  const thisWeek = weekStart(t);
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(thisWeek, -7 * (7 - i)));
  const volume = weeks.map((w) => ({
    label: prettyDate(w),
    value: data.workouts.filter((x) => x.date >= w && x.date < addDays(w, 7)).reduce((s, x) => s + x.volume, 0),
  }));
  const prs = personalRecords(data.workouts);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl tracking-tight">Train</h1>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <WorkoutLogger key={routine?.id ?? "free"} memberId={id} date={t} routine={routine} />
        <div className="min-w-0 space-y-4">
          <Routines memberId={id} routines={routines} />
          <Card>
            <CardTitle>Weekly volume (kg)</CardTitle>
            <Bars data={volume} unit="kg" height={160} />
          </Card>
          <Card>
            <CardTitle>All personal records</CardTitle>
            {prs.length ? (
              <ul className="divide-y divide-border text-sm">
                {prs.map((p) => (
                  <li key={p.exercise} className="flex justify-between py-2">
                    <span>{p.exercise}</span>
                    <span className="text-muted-foreground">
                      <b className="text-foreground">{p.weight}kg × {p.reps}</b> · {prettyDate(p.date)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No PRs yet.</p>
            )}
          </Card>
        </div>
      </div>
      <Card>
        <CardTitle>History</CardTitle>
        <WorkoutHistory memberId={id} workouts={[...data.workouts].reverse().slice(0, 60)} editable />
      </Card>
    </div>
  );
}
