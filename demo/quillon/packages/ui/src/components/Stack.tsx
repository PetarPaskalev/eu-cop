import * as React from "react";
import { cx } from "../cx.js";

export interface StackProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "gap" | "direction" | "align"> {
  gap?: 1 | 2 | 3 | 4 | 6 | 8;
  direction?: "row" | "column";
  align?: "start" | "center" | "end";
}

export function Stack({ gap, direction, align, children, className, ...rest }: StackProps) {
  return (
    <div className={cx("q-stack", className)} data-gap={String(gap)} {...rest}>
      {children}
    </div>
  );
}
