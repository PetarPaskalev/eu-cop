import * as React from "react";
import { cx } from "../cx.js";

export interface ButtonProps extends Omit<React.HTMLAttributes<HTMLButtonElement>, "variant" | "size" | "loading"> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({ variant, size, loading, children, className, ...rest }: ButtonProps) {
  return (
    <button className={cx("q-button", className)} data-variant={String(variant)} {...rest}>
      {children}
    </button>
  );
}
