import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "primary";

const TONE: Record<Tone, string> = {
  neutral:
    "bg-surface-alt text-fg-muted border-border-strong",
  success:
    "bg-success-soft text-success border-success/40",
  warning:
    "bg-warning-soft text-warning border-warning/40",
  danger:
    "bg-danger-soft text-danger border-danger/40",
  info:
    "bg-info-soft text-info border-info/40",
  primary:
    "bg-primary-soft text-primary border-primary/40"
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({
  className,
  tone = "neutral",
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill border px-2.5 py-1",
        "text-xs font-semibold leading-4",
        TONE[tone],
        className
      )}
      {...rest}
    />
  );
}
