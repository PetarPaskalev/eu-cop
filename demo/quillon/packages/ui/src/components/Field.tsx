import * as React from "react";
import { cx } from "../cx.js";

export interface FieldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "label" | "hint" | "error" | "htmlFor"> {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
}

export function Field({ label, hint, error, htmlFor, children, className, ...rest }: FieldProps) {
  return (
    <div className={cx("q-field", error && "q-field--error", className)} {...rest}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p role="alert" className="q-field__error">{error}</p> : hint ? <p className="q-field__hint">{hint}</p> : null}
    </div>
  );
}
