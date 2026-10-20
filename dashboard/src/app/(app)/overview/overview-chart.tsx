"use client";

import { motion } from "motion/react";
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

function bucketByHour(
  observations: Observation[]
): Array<{ hour: string; count: number }> {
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
      <motion.div
        className="h-64 w-full"
        role="img"
        aria-label={`Line chart showing observations per hour across ${data.length} time buckets`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 24, left: 8, bottom: 24 }}
          >
            <defs>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--color-primary)" />
                <stop offset="100%" stopColor="var(--color-accent)" />
              </linearGradient>
            </defs>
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
            <Line
              type="monotone"
              dataKey="count"
              stroke="url(#lineGradient)"
              strokeWidth={3}
              dot={{ r: 3, fill: "var(--color-primary)" }}
              activeDot={{ r: 5 }}
              animationDuration={480}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>
      <figcaption className="mt-2 text-xs text-fg-muted">
        Observations per hour. Y axis: count. X axis: hour (local time).
      </figcaption>
    </figure>
  );
}