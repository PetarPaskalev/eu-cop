import * as React from "react";
import { cx } from "../cx.js";

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "description" | "action"> {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action, className, ...rest }: EmptyStateProps) {
  return (
    <div className={cx("q-emptystate", className)} {...rest}>
      <p className="q-emptystate__title">{title}</p>
      {description ? <p className="q-emptystate__description">{description}</p> : null}
      {action}
    </div>
  );
}
