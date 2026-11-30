"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { label: string; value: number | null };

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;

function Tip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: string }) {
  if (!active || !payload?.length || payload[0].value == null) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-xl">
      <div className="text-muted-foreground">{label}</div>
      <div className="font-semibold text-foreground">
        {payload[0].value.toLocaleString("en-US", { maximumFractionDigits: 1 })} {unit}
      </div>
    </div>
  );
}

/** Single-series trend line (e.g. body weight). */
export function TrendLine({ data, unit, goal, height = 180 }: { data: Point[]; unit: string; goal?: number | null; height?: number }) {
  const vals = data.map((d) => d.value).filter((v): v is number => v != null);
  if (vals.length < 2) return <Empty height={height} text="Log at least two entries to see a trend." />;
  const all = goal != null ? [...vals, goal] : vals;
  const pad = Math.max(1, (Math.max(...all) - Math.min(...all)) * 0.15);
  return (
    <div style={{ height }} role="img" aria-label={`Trend of ${unit}, latest ${vals.at(-1)}`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
          <XAxis dataKey="label" {...axis} minTickGap={24} />
          <YAxis {...axis} domain={[Math.floor(Math.min(...all) - pad), Math.ceil(Math.max(...all) + pad)]} />
          {goal != null && <ReferenceLine y={goal} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: "goal", fill: "var(--muted-foreground)", fontSize: 10, position: "insideTopRight" }} />}
          <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }} />
          <Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }} activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Single-series bars (e.g. daily calories, weekly volume) with an optional target line. */
export function Bars({ data, unit, target, height = 180 }: { data: Point[]; unit: string; target?: number; height?: number }) {
  if (!data.some((d) => (d.value ?? 0) > 0)) return <Empty height={height} text="Nothing logged in this period yet." />;
  return (
    <div style={{ height }} role="img" aria-label={`Bar chart of ${unit}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" {...axis} />
          <YAxis {...axis} />
          {target != null && <ReferenceLine y={target} stroke="var(--muted-foreground)" strokeDasharray="4 4" />}
          <Tooltip content={<Tip unit={unit} />} cursor={{ fill: "rgb(255 255 255 / 0.04)" }} />
          <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Empty({ height, text }: { height: number; text: string }) {
  return (
    <div style={{ height }} className="grid place-items-center rounded-xl border border-dashed border-border text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
