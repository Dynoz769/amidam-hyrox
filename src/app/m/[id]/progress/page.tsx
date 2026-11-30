import { notFound } from "next/navigation";
import { getMember, loadMemberData, syncAchievements } from "@/lib/data";
import { prettyDate, today } from "@/lib/dates";
import { ACHIEVEMENTS, latestWeight } from "@/lib/stats";
import { Card, CardTitle } from "@/components/ui/card";
import { TrendLine } from "@/components/charts";
import { MetricForm, MetricTable } from "@/components/progress/metric-form";
import { Photos } from "@/components/progress/photos";

export default async function ProgressPage({ params }: PageProps<"/m/[id]/progress">) {
  const { id } = await params;
  const member = await getMember(id);
  if (!member) notFound();
  const t = today();
  const data = await loadMemberData(member);
  const achievements = await syncAchievements(data);
  const unlockedAt = new Map(achievements.map((a) => [a.code, a.created_at.slice(0, 10)]));

  const series = (k: "weight" | "waist" | "body_fat") =>
    data.metrics.filter((m) => m[k] != null).map((m) => ({ label: prettyDate(m.date), value: m[k] }));
  const weights = data.metrics.filter((m) => m.weight != null);
  const first = weights[0]?.weight ?? null;
  const last = latestWeight(data.metrics);
  const change = first != null && last != null ? Math.round((last - first) * 10) / 10 : null;

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl tracking-tight">Progress</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="md:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <CardTitle>Body weight</CardTitle>
            <p className="mb-3 text-sm">
              <b className="text-xl">{last ?? "—"}</b> kg
              {change != null && (
                <span className="ml-2 text-muted-foreground">
                  {change > 0 ? "+" : ""}
                  {change} kg since {prettyDate(weights[0].date)}
                </span>
              )}
              {member.goal_weight != null && <span className="ml-2 text-muted-foreground">· goal {member.goal_weight} kg</span>}
            </p>
          </div>
          <TrendLine data={series("weight")} unit="kg" goal={member.goal_weight} height={220} />
        </Card>
        <Card>
          <CardTitle>Waist (cm)</CardTitle>
          <TrendLine data={series("waist")} unit="cm" height={150} />
        </Card>
        <Card>
          <CardTitle>Body fat (%)</CardTitle>
          <TrendLine data={series("body_fat")} unit="%" height={150} />
        </Card>
        <div className="min-w-0 md:col-span-2">
          <MetricForm memberId={id} date={t} />
        </div>
        <Card className="md:col-span-2">
          <CardTitle>Measurement history</CardTitle>
          <MetricTable memberId={id} metrics={[...data.metrics].reverse()} editable />
        </Card>
        <Card className="md:col-span-2">
          <CardTitle>Progress photos</CardTitle>
          <Photos memberId={id} photos={data.photos} date={t} editable />
        </Card>
        <Card className="md:col-span-2">
          <CardTitle>Achievements</CardTitle>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ACHIEVEMENTS.map((a) => {
              const at = unlockedAt.get(a.code);
              return (
                <li key={a.code} className={`flex items-center gap-3 rounded-xl p-3 ${at ? "bg-primary/10 ring-1 ring-primary/30" : "bg-muted/50 opacity-50"}`}>
                  <span className={`text-2xl ${at ? "" : "grayscale"}`}>{a.icon}</span>
                  <div>
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="text-[11px] text-muted-foreground">{at ? `Unlocked ${prettyDate(at)}` : a.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
