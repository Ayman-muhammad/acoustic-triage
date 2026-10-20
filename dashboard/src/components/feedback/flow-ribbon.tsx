"use client";

import { motion } from "motion/react";

interface FlowRibbonProps {
  /** When true, the ribbon is visible and animating. */
  active: boolean;
  /** Optional label shown next to the ribbon. */
  label?: string;
  /** Color of the ribbon. Matches the semantic tone of the action. */
  tone?: "primary" | "success" | "warning" | "danger";
}

const TONE_COLOR: Record<NonNullable<FlowRibbonProps["tone"]>, string> = {
  primary: "var(--color-primary)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)"
};

/**
 * A thin ribbon at the top of the viewport that appears while a
 * mutation is in flight, then disappears. Purpose: confirm to the user
 * that their click has registered and the request is being processed,
 * without showing a spinner that would block interaction.
 *
 * Motion: a 2px bar grows from 0 to 100% width over the duration of the
 * request. Since we do not know the actual duration, the animation is
 * "indefinite": it grows to ~70%, slows, and waits. When the request
 * resolves, the ribbon fades out over 160ms.
 *
 * Accessibility: the ribbon is purely visual. Status text is delivered
 * to screen readers via the toast that appears on resolution.
 */
export function FlowRibbon({ active, label, tone = "primary" }: FlowRibbonProps) {
  const color = TONE_COLOR[tone];

  return (
    <motion.div
      className="fixed inset-x-0 top-0 z-40 h-0.5 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: active ? 1 : 0 }}
      transition={{ duration: 0.16 }}
      aria-hidden
    >
      <motion.div
        className="h-full"
        style={{ backgroundColor: color }}
        initial={{ width: "0%" }}
        animate={active ? { width: ["0%", "65%", "75%"] } : { width: "100%" }}
        transition={
          active
            ? { duration: 6, ease: "easeOut", times: [0, 0.5, 1] }
            : { duration: 0.16 }
        }
      />
      {label && active ? (
        <span className="pointer-events-none absolute right-3 top-1 text-[10px] uppercase tracking-wide text-fg-muted">
          {label}
        </span>
      ) : null}
    </motion.div>
  );
}