import * as React from "react";
import { cx } from "../cx.js";

export interface InputProps extends Omit<React.HTMLAttributes<HTMLInputElement>, "invalid" | "prefix" | "suffix"> {
  invalid?: boolean;
  prefix?: string;
  suffix?: string;
}

export function Input({ invalid, prefix, suffix, className, ...rest }: InputProps) {
  const input = <input className={cx("q-input", invalid && "q-input--invalid", className)} aria-invalid={invalid || undefined} {...rest} />;
  if (!prefix && !suffix) return input;
  return (
    <span className="q-input-group">
      {prefix ? <span className="q-input-group__affix">{prefix}</span> : null}
      {input}
      {suffix ? <span className="q-input-group__affix">{suffix}</span> : null}
    </span>
  );
}
