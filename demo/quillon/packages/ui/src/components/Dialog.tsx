import * as React from "react";
import { cx } from "../cx.js";

export interface DialogProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "open" | "title" | "onClose" | "footer"> {
  open: boolean;
  title: string;
  onClose: () => void;
  footer?: React.ReactNode;
}

export function Dialog({ open, title, onClose, footer, children, className, ...rest }: DialogProps) {
  return (
    <div className={cx("q-dialog", className)} data-open={String(open)} {...rest}>
      {children}
    </div>
  );
}
