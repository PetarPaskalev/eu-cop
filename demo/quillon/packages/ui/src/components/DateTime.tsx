import * as React from "react";
import { cx } from "../cx.js";

export interface DateTimeProps extends Omit<React.HTMLAttributes<HTMLTimeElement>, "value" | "locale" | "withTime"> {
  value: string;
  locale: string;
  withTime?: boolean;
}

export function DateTime({ value, locale, withTime, className, ...rest }: DateTimeProps) {
  const d = new Date(value);
  const text = new Intl.DateTimeFormat(locale, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(d);
  return (
    <time dateTime={value} className={cx("q-datetime", className)} {...rest}>
      {text}
    </time>
  );
}
