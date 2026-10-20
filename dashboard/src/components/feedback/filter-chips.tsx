"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils/cn";

interface Chip {
  label: string;
  value: string | null; // null = "all"
}

interface FilterChipsProps {
  /** Base path, e.g. "/observations" */
  basePath: string;
  /** The query-string key used for this filter. */
  param: string;
  chips: Chip[];
}

/**
 * Client-side filter chips. They update the URL query string, which
 * Server Components read to re-fetch with the new filter. No client-side
 * state beyond reading the current query.
 */
export function FilterChips({ basePath, param, chips }: FilterChipsProps) {
  const params = useSearchParams();
  const current = params?.get(param) ?? null;

  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {chips.map((chip) => {
        const active = (current ?? null) === chip.value;
        const query = new URLSearchParams(params?.toString() ?? "");
        if (chip.value === null) query.delete(param);
        else query.set(param, chip.value);
        const href =
          query.size > 0 ? `${basePath}?${query.toString()}` : basePath;
        return (
          <Link
            key={chip.value ?? "all"}
            href={href}
            role="tab"
            aria-selected={active}
            className={cn(
              "rounded-pill border px-3 py-1 text-xs font-medium transition-colors duration-instant ease-standard",
              active
                ? "border-primary bg-primary text-primary-fg"
                : "border-border bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg"
            )}
          >
            {chip.label}
          </Link>
        );
      })}
    </div>
  );
}