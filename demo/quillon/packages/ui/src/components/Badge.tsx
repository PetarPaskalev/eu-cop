import * as React from "react";
import { cx } from "../cx.js";

export interface BadgeProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "tone"> {
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
}

export function Badge({ tone, children, className, ...rest }: BadgeProps) {
  return (
    <span className={cx("q-badge", className)} data-tone={String(tone)} {...rest}>
      {children}
    </span>
  );
}
