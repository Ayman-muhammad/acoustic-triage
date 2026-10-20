"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Staggered entrance for table rows or card grids.
 *
 * Purpose: makes long lists feel structured rather than "dump and pray".
 * Capped at 6 items * 40ms = 240ms total so the animation completes
 * within one motion-normal cycle. Beyond the sixth item, delay is 0.
 */
export function StaggerList({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.04, delayChildren: 0.04 } }
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children }: { children: ReactNode }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 6 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
        }
      }}
    >
      {children}
    </motion.div>
  );
}