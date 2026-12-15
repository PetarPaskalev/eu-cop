import * as React from "react";
import { cx } from "../cx.js";

export interface SkeletonProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "lines" | "height"> {
  lines?: number;
  height?: number;
}

export function Skeleton({ lines, height, children, className, ...rest }: SkeletonProps) {
  return (
    <div className={cx("q-skeleton", className)} data-lines={String(lines)} {...rest}>
      {children}
    </div>
  );
}
