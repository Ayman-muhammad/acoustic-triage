"use client";

import { motion } from "motion/react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip
} from "recharts";

import { Badge } from "@/components/ui/badge";
import type { Observation, QualityState } from "@/lib/api/types";

const ORDER: QualityState[] = ["good", "degraded", "invalid", "unknown"];

const TONE: Record<QualityState, "success" | "warning" | "danger" | "neutral"> = {
  good: "success",
  degraded: "warning",
  invalid: "danger",
  unknown: "neutral"
};

const COLOR: Record<QualityState, string> = {
  good: "var(--color-success)",
  degraded: "var(--color-warning)",
  invalid: "var(--color-danger)",
  unknown: "var(--color-fg-subtle)"
};

export function QualitySummary({ observations }: { observations: Observation[] }) {
  const counts: Record<QualityState, number> = {
    good: 0,
    degraded: 0,
    invalid: 0,
    unknown: 0
  };
  for (const o of observations) counts[o.quality_state] += 1;

  const total = observations.length;
  const data = ORDER.map((state) => ({
    name: state,
    value: counts[state],
    color: COLOR[state]
  })).filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <motion.div
        className="h-56 w-full"
        role="img"
        aria-label={`Donut chart of quality distribution across ${total} observations`}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="55%"
              outerRadius="85%"
              paddingAngle={2}
              animationDuration={600}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} stroke="var(--color-surface)" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} observations`,
                name
              ]}
              contentStyle={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                fontSize: 12
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </motion.div>

      <div>
        <div className="mb-3 text-xs text-fg-subtle">
          Total: {total} observations in the loaded window
        </div>
        {ORDER.map((state) => {
          const count = counts[state];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div
              key={state}
              className="flex items-center justify-between border-b border-border py-2 last:border-b-0"
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: COLOR[state] }}
                />
                <Badge tone={TONE[state]}>{state}</Badge>
                <span className="text-sm text-fg-muted">{count}</span>
              </div>
              <span className="text-sm tabular-nums text-fg">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}