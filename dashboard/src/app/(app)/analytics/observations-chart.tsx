"use client";

import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import type { Observation } from "@/lib/api/types";

interface Props {
  observations: Observation[];
}

function bucketByHour(
  observations: Observation[]
): Array<{ hour: string; count: number }> {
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

function formatCount(value: unknown): [string, string] {
  if (value === undefined || value === null) return ["—", "Observations"];
  return [String(value), "Observations"];
}

// Bar colors cycle through the design-system accents so the chart reads as
// a palette rather than a single flat fill. Do not invent new colors here.
const BAR_COLORS = [
  "var(--color-primary)",
  "var(--color-info)",
  "var(--color-success)",
  "var(--color-warning)",
  "var(--color-accent)"
];

export function ObservationsChart({ observations }: Props) {
  const data = bucketByHour(observations);

  return (
    <figure>
      <motion.div
        className="h-72 w-full"
        role="img"
        aria-label={`Bar chart of observations per hour across ${data.length} time buckets`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 24, left: 8, bottom: 24 }}
          >
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 11 }}
              label={{
                value: "Hour",
                position: "insideBottom",
                offset: -16,
                fontSize: 11
              }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              label={{
                value: "Observations",
                angle: -90,
                position: "insideLeft",
                fontSize: 11
              }}
            />
            <Tooltip
              formatter={formatCount}
              labelFormatter={(label) => `Hour starting ${String(label)}`}
              contentStyle={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                fontSize: 12
              }}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {data.map((_, idx) => (
                <Cell key={idx} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </motion.div>
      <figcaption className="mt-2 text-xs text-fg-muted">
        Observations per hour. Y axis: count. X axis: hour (local time).
      </figcaption>
    </figure>
  );
}