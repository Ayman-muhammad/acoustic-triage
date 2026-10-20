"use client";

import Image from "next/image";
import { motion } from "motion/react";

interface HeroImageProps {
  src: string;
  alt: string;
  caption?: string;
  /** "contained" (default) shows the image inside the box; "full-bleed" fills. */
  variant?: "contained" | "full-bleed";
}

export function HeroImage({
  src,
  alt,
  caption,
  variant = "contained"
}: HeroImageProps) {
  const className =
    variant === "full-bleed"
      ? "relative h-full w-full overflow-hidden"
      : "relative h-full w-full overflow-hidden rounded-xl shadow-elevation-4";

  return (
    <motion.figure
      className={className}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover object-top"
      />
      {caption ? (
        <motion.figcaption
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 text-sm text-white/95"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          {caption}
        </motion.figcaption>
      ) : null}
    </motion.figure>
  );
}