import * as React from "react";
import { cx } from "../cx.js";

export interface MoneyProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "cents" | "currency" | "locale" | "signed"> {
  cents: number;
  currency: string;
  locale: string;
  signed?: boolean;
}

export function Money({ cents, currency, locale, signed, className, ...rest }: MoneyProps) {
  const value = new Intl.NumberFormat(locale, { style: "currency", currency, signDisplay: signed ? "exceptZero" : "auto" }).format(cents / 100);
  return (
    <span className={cx("q-money", cents < 0 && "q-money--negative", className)} {...rest}>
      {value}
    </span>
  );
}
