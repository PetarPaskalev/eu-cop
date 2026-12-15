import * as React from "react";
import { cx } from "../cx.js";

export interface ToastProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "kind" | "message" | "onDismiss"> {
  kind?: "info" | "success" | "error";
  message: string;
  onDismiss?: () => void;
}

export function Toast({ kind, message, onDismiss, children, className, ...rest }: ToastProps) {
  return (
    <div className={cx("q-toast", className)} data-kind={String(kind)} {...rest}>
      {children}
    </div>
  );
}
