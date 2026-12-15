import * as React from "react";
import { cx } from "../cx.js";

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "items" | "label" | "value" | "onChange"> {
  items: Array<{ id: string;
  label: string }>;
  value: string;
  onChange: (id: string) => void;
}

export function Tabs({ items, label, value, onChange, className, ...rest }: TabsProps) {
  return (
    <div role="tablist" className={cx("q-tabs", className)} {...rest}>
      {items.map((i) => (
        <button key={i.id} role="tab" aria-selected={i.id === value} className={cx("q-tab", i.id === value && "q-tab--active")} onClick={() => onChange(i.id)}>
          {i.label}
        </button>
      ))}
    </div>
  );
}
