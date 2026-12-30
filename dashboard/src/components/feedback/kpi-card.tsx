import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
  /** Optional image path, e.g. "/images/kpi/devices.svg" */
  imageSrc?: string;
  /** Alt text for the image. Required when imageSrc is provided. */
  imageAlt?: string;
  className?: string;
  children?: ReactNode;
}

type KpiTone = NonNullable<KpiCardProps["tone"]>;

const TONE_STYLES: Record<
  KpiTone,
  { border: string; background: string; accent: string }
> = {
  neutral: {
    border: "border-border",
    background: "bg-surface",
    accent: "border-l-border-strong"
  },
  success: {
    border: "border-success/40",
    background: "bg-success-soft",
    accent: "border-l-success"
  },
  warning: {
    border: "border-warning/40",
    background: "bg-warning-soft",
    accent: "border-l-warning"
  },
  danger: {
    border: "border-danger/40",
    background: "bg-danger-soft",
    accent: "border-l-danger"
  },
  info: {
    border: "border-info/40",
    background: "bg-info-soft",
    accent: "border-l-info"
  }
};

export function KpiCard({
  label,
  value,
  hint,
  tone = "neutral",
  imageSrc,
  imageAlt,
  className,
  children
}: KpiCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-lg border border-l-4 p-5",
        "shadow-elevation-1 transition-all duration-fast ease-standard",
        "hover:-translate-y-0.5 hover:shadow-elevation-2",
        styles.border,
        styles.background,
        styles.accent,
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
          {label}
        </p>

        <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-fg">
          {value}
        </p>

        {hint ? (
          <p className="mt-1 text-xs text-fg-muted">{hint}</p>
        ) : null}

        {children}
      </div>

      {imageSrc ? (
        <div className="relative h-10 w-10 shrink-0 opacity-90">
          <Image
            src={imageSrc}
            alt={imageAlt ?? ""}
            fill
            sizes="40px"
          />
        </div>
      ) : null}
    </div>
  );
}
