import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "primary";

const TONE: Record<Tone, string> = {
  neutral:
    "bg-surface-alt text-fg-muted border-border",
  success:
    "bg-success-soft text-success border-success/30",
  warning:
    "bg-warning-soft text-warning border-warning/30",
  danger:
    "bg-danger-soft text-danger border-danger/30",
  info:
    "bg-info-soft text-info border-info/30",
  primary:
    "bg-primary-soft text-primary border-primary/30"
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ className, tone = "neutral", ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill border px-2.5 py-0.5 text-xs font-medium",
        TONE[tone],
        className
      )}
      {...rest}
    />
  );
}