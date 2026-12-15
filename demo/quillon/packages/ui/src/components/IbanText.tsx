import * as React from "react";
import { cx } from "../cx.js";

export interface IbanTextProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "iban" | "masked"> {
  iban: string;
  masked?: boolean;
}

export function IbanText({ iban, masked, className, ...rest }: IbanTextProps) {
  const compact = iban.replace(/\s+/g, "");
  const shown = masked ? `${compact.slice(0, 4)} •••• ${compact.slice(-4)}` : compact.replace(/(.{4})/g, "$1 ").trim();
  return (
    <span className={cx("q-iban", className)} aria-label={masked ? "IBAN (masked)" : "IBAN"} {...rest}>
      {shown}
    </span>
  );
}
