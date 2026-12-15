import * as React from "react";
import { cx } from "../cx.js";

export interface BannerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "tone" | "title" | "dismissible"> {
  tone?: "info" | "warning" | "danger";
  title: string;
  dismissible?: boolean;
}

export function Banner({ tone, title, dismissible, children, className, ...rest }: BannerProps) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cx("q-banner", `q-banner--${tone ?? "info"}`, className)} {...rest}>
      <strong>{title}</strong>
      {children}
      {dismissible ? <button type="button" aria-label="Dismiss" className="q-banner__close">×</button> : null}
    </div>
  );
}
