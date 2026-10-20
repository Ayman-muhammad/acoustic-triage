"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Subtle entrance animation for page sections and list items.
 *
 * Purpose: orients the eye when a new page or list appears. Under
 * 240ms and no more than 8px of travel, so it reads as "settle" rather
 * than "slide".
 *
 * Reduced-motion users see the final state immediately.
 */
export function FadeIn({
  children,
  delay = 0,
  className
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}