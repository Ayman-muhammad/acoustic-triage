import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

type Variant = "surface" | "tinted";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: Variant;
}

const VARIANT: Record<Variant, string> = {
  surface: "bg-surface",
  tinted: "bg-tint-primary"
};

export function Card({
  className,
  variant = "surface",
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border shadow-elevation-1",
        "transition-[box-shadow,border-color] duration-fast ease-standard",
        "hover:border-border-strong hover:shadow-elevation-2",
        VARIANT[variant],
        className
      )}
      {...rest}
    />
  );
}

export function CardHeader({
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "border-b border-border bg-surface-alt px-5 py-3",
        className
      )}
      {...rest}
    />
  );
}

interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children: ReactNode;
}

export function CardTitle({ className, children, ...rest }: CardTitleProps) {
  return (
    <h3
      className={cn(
        "text-sm font-semibold tracking-tight text-fg",
        className
      )}
      {...rest}
    >
      {children}
    </h3>
  );
}

export function CardBody({
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...rest} />;
}