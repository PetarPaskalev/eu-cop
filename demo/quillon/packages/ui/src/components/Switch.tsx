import * as React from "react";
import { cx } from "../cx.js";

export interface SwitchProps extends Omit<React.HTMLAttributes<HTMLButtonElement>, "checked" | "onCheckedChange" | "label"> {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label: string;
}

export function Switch({ checked, onCheckedChange, label, className, ...rest }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cx("q-switch", checked && "q-switch--on", className)}
      onClick={() => onCheckedChange(!checked)}
      {...rest}
    >
      <span className="q-switch__thumb" />
    </button>
  );
}
