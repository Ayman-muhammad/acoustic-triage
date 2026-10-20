"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { Observation } from "@/lib/api/types";

interface Props {
  observations: Observation[];
}

/** Bucket observations by hour, counting occurrences. */
function bucketByHour(observations: Observation[]): Array<{ hour: string; count: number }> {
  const buckets = new Map<string, number>();
  for (const obs of observations) {
    const d = new Date(obs.observed_at);
    d.setMinutes(0, 0, 0);
    const key = d.toISOString();
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([hour, count]) => ({
      hour: new Date(hour).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit"
      }),
      count
    }));
}

/*
 * Recharts 3 tooltip formatter contract:
 *   (value: ValueType | undefined, name, item, index, payload) => ReactNode | [ReactNode, ReactNode]
 *
 * ValueType is number | string | Array<number | string>. We accept the
 * wider type and coerce to a display string; `undefined` is rendered as
 * an em dash so the tooltip never shows "undefined".
 */
function formatCount(value: unknown): [string, string] {
  if (value === undefined || value === null) return ["—", "Observations"];
  return [String(value), "Observations"];
}

export function ObservationsChart({ observations }: Props) {
  const data = bucketByHour(observations);

  return (
    <figure>
      <div
        className="h-72 w-full"
        role="img"
        aria-label={`Bar chart of observations per hour across ${data.length} time buckets`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 24, left: 8, bottom: 24 }}>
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
            <Bar dataKey="count" fill="var(--color-primary)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-fg-muted">
        Observations per hour. Y axis: count. X axis: hour (local time).
      </figcaption>
    </figure>
  );
}