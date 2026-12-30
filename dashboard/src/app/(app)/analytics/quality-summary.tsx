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

const TONE: Record<
  QualityState,
  "success" | "warning" | "danger" | "neutral"
> = {
  good: "success",
  degraded: "warning",
  invalid: "danger",
  unknown: "neutral"
};

// High-contrast colors with consistent meanings across the dashboard.
const COLOR: Record<QualityState, string> = {
  good: "#16A34A",
  degraded: "#F59E0B",
  invalid: "#EF4444",
  unknown: "#64748B"
};

const LABEL: Record<QualityState, string> = {
  good: "Good quality",
  degraded: "Degraded",
  invalid: "Invalid",
  unknown: "Unknown"
};

export function QualitySummary({
  observations
}: {
  observations: Observation[];
}) {
  const counts: Record<QualityState, number> = {
    good: 0,
    degraded: 0,
    invalid: 0,
    unknown: 0
  };

  for (const observation of observations) {
    counts[observation.quality_state] += 1;
  }

  const total = observations.length;

  const data = ORDER.map((state) => ({
    name: LABEL[state],
    state,
    value: counts[state],
    color: COLOR[state]
  })).filter((item) => item.value > 0);

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2">
      <motion.div
        className="relative mx-auto h-64 w-full max-w-sm"
        role="img"
        aria-label={`Donut chart of quality distribution across ${total} observations`}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={3}
              cornerRadius={5}
              animationDuration={1100}
              animationBegin={150}
              stroke="none"
            >
              {data.map((item) => (
                <Cell
                  key={item.state}
                  fill={item.color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              ))}
            </Pie>

            <Tooltip
              formatter={(value, name) => [
                `${value ?? 0} observations`,
                String(name)
              ]}
              contentStyle={{
                background: "#FFFFFF",
                border: "1px solid #CBD5E1",
                borderRadius: 10,
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
                padding: "10px 14px",
                fontSize: 12
              }}
              labelStyle={{
                color: "#1E293B",
                fontWeight: 700
              }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold tabular-nums tracking-tight text-fg">
            {total}
          </span>
          <span className="mt-1 text-xs font-semibold uppercase tracking-widest text-fg-muted">
            Total
          </span>
        </div>
      </motion.div>

      <div className="space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-fg">
            Quality breakdown
          </h3>
          <p className="mt-1 text-xs text-fg-muted">
            Distribution across all analyzed observations.
          </p>
        </div>

        {ORDER.map((state, index) => {
          const count = counts[state];
          const pct = total > 0 ? (count / total) * 100 : 0;
          const roundedPct = Math.round(pct);

          return (
            <motion.div
              key={state}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.07 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: COLOR[state] }}
                  />

                  <span className="truncate text-sm font-semibold text-fg">
                    {LABEL[state]}
                  </span>

                  <Badge tone={TONE[state]}>{state}</Badge>
                </div>

                <div className="shrink-0 text-right">
                  <span className="text-sm font-bold tabular-nums text-fg">
                    {count}
                  </span>
                  <span className="ml-2 text-xs font-medium tabular-nums text-fg-muted">
                    {roundedPct}%
                  </span>
                </div>
              </div>

              <div
                className="h-3 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${LABEL[state]} proportion`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={roundedPct}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: COLOR[state] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{
                    duration: 0.8,
                    delay: index * 0.08,
                    ease: "easeOut"
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
