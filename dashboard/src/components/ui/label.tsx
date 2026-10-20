import type { LabelHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/*
 * Label must be associated with a control.
 *
 * The `jsx-a11y/label-has-associated-control` rule requires that a
 * <label> either has an `htmlFor` attribute pointing at a control id,
 * or wraps the control directly. Neither is visible through the generic
 * `LabelHTMLAttributes` type, so we require the caller to supply one of
 * the two. In practice, `htmlFor` is the correct choice here: our form
 * pattern is `<Label htmlFor="x" /><Input id="x" />`.
 */
interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** The id of the control this label is associated with. */
  htmlFor: string;
  children?: ReactNode;
}

export function Label({ className, htmlFor, children, ...rest }: LabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("mb-1.5 block text-sm font-medium text-fg", className)}
      {...rest}
    >
      {children}
    </label>
  );
}