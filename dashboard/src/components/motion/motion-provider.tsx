"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Global motion configuration.
 *
 * `reducedMotion="user"` respects `prefers-reduced-motion`. The
 * transitions in tokens.css also honor the media query; this is belt
 * and braces because motion/react does its own reduced-motion detection.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionConfig>
  );
}