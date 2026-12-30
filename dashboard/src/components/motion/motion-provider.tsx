"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Global motion configuration.
 *
 * DEMO OVERRIDE
 * -------------
 * `reducedMotion="never"` forces Motion components to animate regardless
 * of the user's OS-level `prefers-reduced-motion` setting. This is set so
 * that the supervisor demo shows the animations even if the presenter's
 * machine has reduce-motion enabled.
 *
 * Before any real deployment, change this back to:
 *
 *     <MotionConfig reducedMotion="user" ...>
 *
 * so that users who have requested reduced motion receive the accessible
 * experience. That is a correctness requirement, not a preference.
 *
 * The override is documented in docs/FINAL_REPORT.md, "Accessibility".
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="never"
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionConfig>
  );
}