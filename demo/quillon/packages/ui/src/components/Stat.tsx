import * as React from "react";
import { cx } from "../cx.js";

export interface StatProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "label" | "value" | "delta"> {
  label: string;
  value: React.ReactNode;
  delta?: string;
}

export function Stat({ label, value, delta, className, ...rest }: StatProps) {
  return (
    <div className={cx("q-stat", className)} {...rest}>
      <span className="q-stat__label">{label}</span>
      <span className="q-stat__value">{value}</span>
      {delta ? <span className="q-stat__delta">{delta}</span> : null}
    </div>
  );
}
