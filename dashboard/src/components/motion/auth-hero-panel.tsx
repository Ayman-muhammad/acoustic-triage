"use client";

import Image from "next/image";
import { motion } from "motion/react";
import type { ReactNode } from "react";

interface AuthHeroPanelProps {
  imageSrc: string;
  imageAlt: string;
  title: ReactNode;
  description: ReactNode;
}

export function AuthHeroPanel({
  imageSrc,
  imageAlt,
  title,
  description
}: AuthHeroPanelProps) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.04, opacity: 0 }}
        animate={{ scale: 1.0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="(max-width: 1024px) 0px, 45vw"
          className="object-cover"
        />
      </motion.div>

      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(15,20,40,0.55) 0%, rgba(15,20,40,0.75) 60%, rgba(10,15,30,0.92) 100%)"
        }}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 mix-blend-overlay opacity-40"
        style={{
          background:
            "linear-gradient(120deg, var(--gradient-hero-from) 0%, var(--gradient-hero-via) 50%, var(--gradient-hero-to) 100%)",
          backgroundSize: "240% 240%",
          animation: "gradient-drift 18s ease-in-out infinite"
        }}
      />

      <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
        <div className="text-lg font-semibold tracking-tight">A-Triage</div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            {title}
          </h1>
          <p className="mt-3 max-w-sm text-sm text-white/85">{description}</p>
        </motion.div>

        <motion.div
          className="text-xs text-white/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.4 }}
        >
          &copy; A-Triage · Research prototype
        </motion.div>
      </div>
    </div>
  );
}
