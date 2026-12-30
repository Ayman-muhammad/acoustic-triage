"use client";

import { motion } from "motion/react";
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
  if (value === undefined || value === null) {
    return ["—", "Observations"];
  }

  return [String(value), "Observations"];
}

const CHART_BLUE = "#2563EB";
const CHART_BLUE_HOVER = "#1D4ED8";
const GRID_COLOR = "#D8E1EF";
const AXIS_COLOR = "#334155";

export function ObservationsChart({ observations }: Props) {
  const data = bucketByHour(observations);

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-fg">
            Incoming observations
          </p>
          <p className="mt-0.5 text-xs text-fg-muted">
            Activity grouped by hour
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
          <span className="text-xs font-semibold text-blue-800">
            Observation count
          </span>
        </div>
      </div>

      <motion.div
        className="h-80 w-full"
        role="img"
        aria-label={`Bar chart of observations per hour across ${data.length} time buckets`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 16, right: 20, left: 4, bottom: 32 }}
            barCategoryGap="22%"
          >
            <CartesianGrid
              vertical={false}
              stroke={GRID_COLOR}
              strokeDasharray="4 5"
            />

            <XAxis
              dataKey="hour"
              interval="preserveStartEnd"
              minTickGap={28}
              tick={{
                fontSize: 11,
                fill: AXIS_COLOR
              }}
              tickLine={false}
              axisLine={{ stroke: GRID_COLOR }}
              tickMargin={10}
              label={{
                value: "Observation time",
                position: "insideBottom",
                offset: -22,
                fontSize: 11,
                fill: AXIS_COLOR
              }}
            />

            <YAxis
              allowDecimals={false}
              width={42}
              tick={{
                fontSize: 11,
                fill: AXIS_COLOR
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              label={{
                value: "Count",
                angle: -90,
                position: "insideLeft",
                fontSize: 11,
                fill: AXIS_COLOR
              }}
            />

            <Tooltip
              formatter={formatCount}
              labelFormatter={(label) => `Hour starting ${String(label)}`}
              cursor={{ fill: "#DBEAFE", opacity: 0.55 }}
              contentStyle={{
                background: "#FFFFFF",
                border: "1px solid #BFDBFE",
                borderRadius: 10,
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)",
                padding: "10px 14px",
                fontSize: 12
              }}
              labelStyle={{
                color: "#1E293B",
                fontWeight: 700,
                marginBottom: 4
              }}
              itemStyle={{
                color: CHART_BLUE,
                fontWeight: 700
              }}
            />

            <Bar
              dataKey="count"
              name="Observations"
              fill={CHART_BLUE}
              activeBar={{ fill: CHART_BLUE_HOVER }}
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
              minPointSize={3}
              animationDuration={1000}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      <figcaption className="text-xs text-fg-muted">
        Each bar represents the number of observations received during an hour.
        Hover over a bar to inspect its exact count.
      </figcaption>
    </figure>
  );
}
