import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-fg shadow-elevation-1 hover:bg-primary-hover active:scale-[0.98] disabled:opacity-50",
  secondary:
    "bg-surface text-fg border border-border shadow-elevation-1 hover:bg-surface-hover active:scale-[0.98] disabled:opacity-50",
  ghost:
    "bg-transparent text-fg hover:bg-surface-hover active:scale-[0.98] disabled:opacity-50",
  danger:
    "bg-danger text-white shadow-elevation-1 hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
};

const SIZE: Record<Size, string> = {
  sm: "h-8 px-3 text-sm rounded-md gap-1.5",
  md: "h-10 px-4 text-sm rounded-md gap-2",
  lg: "h-12 px-6 text-base rounded-lg gap-2.5"
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant = "primary",
      size = "md",
      type = "button",
      loading = false,
      iconLeft,
      iconRight,
      children,
      disabled,
      ...rest
    },
    ref
  ) {
    const isDisabled = disabled || loading;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex items-center justify-center font-medium",
          "transition-[background-color,transform,opacity] duration-instant ease-standard",
          "focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2",
          VARIANT[variant],
          SIZE[size],
          className
        )}
        {...rest}
      >
        {loading ? (
          <Spinner />
        ) : iconLeft ? (
          <span aria-hidden className="inline-flex">
            {iconLeft}
          </span>
        ) : null}
        <span>{children}</span>
        {!loading && iconRight ? (
          <span aria-hidden className="inline-flex">
            {iconRight}
          </span>
        ) : null}
      </button>
    );
  }
);

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}