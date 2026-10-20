import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  title: string;
  description?: string;
  /** Optional path to an illustration SVG, e.g. "/images/empty-states/no-devices.svg". */
  illustration?: string;
  illustrationAlt?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  illustration,
  illustrationAlt,
  action,
  className
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-surface px-6 py-14 text-center",
        className
      )}
    >
      {illustration ? (
        <div className="relative h-28 w-40">
          <Image
            src={illustration}
            alt={illustrationAlt ?? ""}
            fill
            sizes="160px"
            className="object-contain opacity-90"
          />
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      {description ? (
        <p className="max-w-md text-sm text-fg-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}