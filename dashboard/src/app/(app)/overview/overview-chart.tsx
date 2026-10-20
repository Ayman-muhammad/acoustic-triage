"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { Observation } from "@/lib/api/types";

interface Props {
  observations: Observation[];
}

function bucketByHour(observations: Observation[]): Array<{ hour: string; count: number }> {
  const buckets = new Map<string, number>();
  for (const obs of observations) {
    const d = new Date(obs.observed_at);
    d.setMinutes(0, 0, 0);
    buckets.set(d.toISOString(), (buckets.get(d.toISOString()) ?? 0) + 1);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([iso, count]) => ({
      hour: new Date(iso).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit"
      }),
      count
    }));
}

function formatCount(value: unknown): [string, string] {
  if (value === undefined || value === null) return ["—", "Observations"];
  return [String(value), "Observations"];
}

export function OverviewChart({ observations }: Props) {
  const data = bucketByHour(observations);
  return (
    <figure>
      <div
        className="h-64 w-full"
        role="img"
        aria-label={`Line chart showing observations per hour across ${data.length} time buckets`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 24, left: 8, bottom: 24 }}>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 11 }}
              label={{ value: "Hour", position: "insideBottom", offset: -16, fontSize: 11 }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              label={{ value: "Observations", angle: -90, position: "insideLeft", fontSize: 11 }}
            />
            <Tooltip
              formatter={formatCount}
              labelFormatter={(label) => `Hour starting ${String(label)}`}
            />
            <Line
              type="monotone"
              dataKey="count"
              stroke="var(--color-primary)"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-fg-muted">
        Observations per hour. Y axis: count. X axis: hour (local time).
      </figcaption>
    </figure>
  );
}