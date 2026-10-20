"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Animate a Server Component's children on mount.
 *
 * The Server Component parent cannot pass functions (like Lucide icons)
 * to a Client Component. This wrapper exists so that the only thing that
 * crosses the boundary is `children` — which is a plain React node.
 *
 * Motion: fade in with an 8px upward slide over 240ms. Purpose: subtle
 * entrance for a page header. The parent header itself is not animated;
 * this wrapper is.
 */
export function HeaderReveal({ children }: { children: ReactNode }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.header>
  );
}