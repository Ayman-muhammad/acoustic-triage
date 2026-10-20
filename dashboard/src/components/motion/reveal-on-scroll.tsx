"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

interface RevealOnScrollProps {
  children: ReactNode;
  /** Delay before the reveal starts (seconds). Use for stagger. */
  delay?: number;
  className?: string;
}

/**
 * Reveal a block when it enters the viewport.
 *
 * Motion: opacity 0 -> 1 and translateY 12px -> 0 over 420ms. Purpose:
 * draw the eye down the page in reading order rather than dumping all
 * content at once. Applies to page sections only (cards, charts,
 * tables). Not used inside row-level content.
 *
 * The 12px travel is deliberate — enough to feel like "arriving", not
 * enough to feel like a slide. This is the entire vocabulary of the
 * scroll-reveal gesture in this project.
 */
export function RevealOnScroll({
  children,
  delay = 0,
  className
}: RevealOnScrollProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.42,
        delay,
        ease: [0.16, 1, 0.3, 1]
      }}
    >
      {children}
    </motion.div>
  );
}