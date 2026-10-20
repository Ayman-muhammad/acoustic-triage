"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export type ToastTone = "success" | "warning" | "error" | "info";

interface ToastProps {
  tone: ToastTone;
  title: string;
  description?: string;
  onClose: () => void;
}

const TONE_STYLES: Record<ToastTone, { bg: string; border: string; icon: typeof CheckCircle2; iconColor: string }> = {
  success: {
    bg: "bg-success-soft",
    border: "border-success/40",
    icon: CheckCircle2,
    iconColor: "text-success"
  },
  warning: {
    bg: "bg-warning-soft",
    border: "border-warning/40",
    icon: AlertTriangle,
    iconColor: "text-warning"
  },
  error: {
    bg: "bg-danger-soft",
    border: "border-danger/40",
    icon: AlertTriangle,
    iconColor: "text-danger"
  },
  info: {
    bg: "bg-info-soft",
    border: "border-info/40",
    icon: Info,
    iconColor: "text-info"
  }
};

export function Toast({ tone, title, description, onClose }: ToastProps) {
  const style = TONE_STYLES[tone];
  const Icon = style.icon;
  const role = tone === "warning" || tone === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 shadow-elevation-3",
        style.bg,
        style.border
      )}
    >
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", style.iconColor)} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">{title}</p>
        {description ? (
          <p className="mt-0.5 text-xs text-fg-muted">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-md p-1 text-fg-subtle transition-colors duration-instant ease-standard hover:bg-surface-hover hover:text-fg"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}