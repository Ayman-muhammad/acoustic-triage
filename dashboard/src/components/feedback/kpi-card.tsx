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

const TONE_BORDER: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  neutral: "border-border",
  success: "border-success/30",
  warning: "border-warning/30",
  danger: "border-danger/30",
  info: "border-info/30"
};

const TONE_BG: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  neutral: "bg-surface",
  success: "bg-success-soft",
  warning: "bg-warning-soft",
  danger: "bg-danger-soft",
  info: "bg-info-soft"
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
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-lg border p-5",
        "shadow-elevation-1 transition-shadow duration-fast ease-standard hover:shadow-elevation-2",
        TONE_BORDER[tone],
        TONE_BG[tone],
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-fg-muted">{label}</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-fg">
          {value}
        </p>
        {hint ? <p className="mt-1 text-xs text-fg-muted">{hint}</p> : null}
        {children}
      </div>
      {imageSrc ? (
        <div className="relative h-10 w-10 shrink-0 opacity-80">
          <Image src={imageSrc} alt={imageAlt ?? ""} fill sizes="40px" />
        </div>
      ) : null}
    </div>
  );
}