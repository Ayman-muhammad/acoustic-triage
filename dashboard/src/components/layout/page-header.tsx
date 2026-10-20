import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { HeaderReveal } from "@/components/motion/header-reveal";
import { cn } from "@/lib/utils/cn";

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  icon: LucideIcon;
  tone?: "primary" | "success" | "warning" | "danger" | "info";
  actions?: ReactNode;
}

const TONE_ICON_BG: Record<NonNullable<PageHeaderProps["tone"]>, string> = {
  primary: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info"
};

const TONE_STRIPE: Record<NonNullable<PageHeaderProps["tone"]>, string> = {
  primary: "from-primary/60",
  success: "from-success/60",
  warning: "from-warning/60",
  danger: "from-danger/60",
  info: "from-info/60"
};

/**
 * Colored page header for every application page.
 *
 * This is a Server Component. It receives a Lucide icon component — that
 * is fine, because the icon is rendered here, not passed to a Client
 * Component. The entrance animation is delegated to HeaderReveal, which
 * receives only the rendered children (a plain React node).
 */
export function PageHeader({
  title,
  description,
  icon: Icon,
  tone = "primary",
  actions
}: PageHeaderProps) {
  return (
    <HeaderReveal>
      <div className="relative overflow-hidden rounded-lg border border-border bg-surface px-6 py-5 shadow-elevation-1">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r to-transparent",
            TONE_STRIPE[tone]
          )}
        />
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg",
                TONE_ICON_BG[tone]
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-fg">
                {title}
              </h1>
              {description ? (
                <p className="mt-1 text-sm text-fg-muted">{description}</p>
              ) : null}
            </div>
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      </div>
    </HeaderReveal>
  );
}