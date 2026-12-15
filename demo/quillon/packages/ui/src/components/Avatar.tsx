import * as React from "react";
import { cx } from "../cx.js";

export interface AvatarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "name" | "size"> {
  name: string;
  size?: number;
}

export function Avatar({ name, size, className, ...rest }: AvatarProps) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
  return (
    <span className={cx("q-avatar", className)} style={{ width: size ?? 32, height: size ?? 32 }} aria-hidden {...rest}>
      {initials}
    </span>
  );
}
