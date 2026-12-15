import * as React from "react";
import { cx } from "../cx.js";

export interface SelectProps extends Omit<React.HTMLAttributes<HTMLSelectElement>, "options" | "label" | "invalid"> {
  options: Array<{ value: string;
  label: string }>;
  invalid?: boolean;
}

export function Select({ options, label, invalid, className, ...rest }: SelectProps) {
  return (
    <select className={cx("q-select", invalid && "q-select--invalid", className)} aria-invalid={invalid || undefined} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
