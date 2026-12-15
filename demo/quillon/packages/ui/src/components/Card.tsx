import * as React from "react";
import { cx } from "../cx.js";

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, "padded" | "elevated"> {
  padded?: boolean;
  elevated?: boolean;
}

export function Card({ padded, elevated, children, className, ...rest }: CardProps) {
  return (
    <section className={cx("q-card", className)} data-padded={String(padded)} {...rest}>
      {children}
    </section>
  );
}
