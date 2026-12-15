import * as React from "react";
import { cx } from "../cx.js";

export interface ProgressBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "value" | "max" | "label"> {
  value: number;
  max: number;
  label?: string;
}

export function ProgressBar({ value, max, label, className, ...rest }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className={cx("q-progress", className)} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label} {...rest}>
      <div className="q-progress__bar" style={{ width: `${pct}%` }} />
    </div>
  );
}
