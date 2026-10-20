"use client";

import type { ReactNode } from "react";

/**
 * A slow-drifting two-tone gradient background.
 *
 * Motion: background-position drifts over 18 seconds and loops. Purpose:
 * signal "entrance" — this is the auth page, not the working dashboard.
 * The drift is almost imperceptible frame to frame; the effect is that
 * the surface never looks static without ever asking for attention.
 *
 * Performance: implemented via background-position on a repeating
 * linear-gradient. No canvas, no WebGL, no painted animation. The
 * browser compositor handles it.
 *
 * The `prefers-reduced-motion` media query in tokens.css collapses the
 * animation to 0.001ms; the background stays visible but the drift stops.
 */
export function AnimatedGradient({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background:
          "linear-gradient(120deg, var(--gradient-hero-from) 0%, var(--gradient-hero-via) 50%, var(--gradient-hero-to) 100%)",
        backgroundSize: "240% 240%",
        animation: "gradient-drift 18s ease-in-out infinite"
      }}
    >
      {children}
    </div>
  );
}