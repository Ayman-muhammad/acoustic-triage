import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, type = "text", invalid = false, ...rest }, ref) {
    return (
      <input
        ref={ref}
        type={type}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-10 w-full rounded-md border bg-surface px-3 text-sm text-fg",
          "placeholder:text-fg-subtle",
          "transition-[border-color,box-shadow] duration-instant ease-standard",
          "focus:outline-none focus:ring-2 focus:ring-primary/20",
          invalid
            ? "border-danger focus:border-danger focus:ring-danger/20"
            : "border-border focus:border-primary",
          "disabled:opacity-60",
          className
        )}
        {...rest}
      />
    );
  }
);