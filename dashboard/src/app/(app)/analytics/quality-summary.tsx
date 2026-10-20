import { Badge } from "@/components/ui/badge";
import type { Observation, QualityState } from "@/lib/api/types";

const ORDER: QualityState[] = ["good", "degraded", "invalid", "unknown"];

const TONE: Record<QualityState, "success" | "warning" | "danger" | "neutral"> = {
  good: "success",
  degraded: "warning",
  invalid: "danger",
  unknown: "neutral"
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
  const parts = ORDER.map((state) => {
    const count = counts[state];
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return (
      <div
        key={state}
        className="flex items-center justify-between border-b border-border py-2 last:border-b-0"
      >
        <div className="flex items-center gap-2">
          <Badge tone={TONE[state]}>{state}</Badge>
          <span className="text-sm text-fg-muted">{count} observations</span>
        </div>
        <span className="text-sm tabular-nums text-fg">{pct}%</span>
      </div>
    );
  });

  return (
    <div>
      <div className="mb-2 text-xs text-fg-subtle">
        Total: {total} observations in the loaded window
      </div>
      {parts}
    </div>
  );
}