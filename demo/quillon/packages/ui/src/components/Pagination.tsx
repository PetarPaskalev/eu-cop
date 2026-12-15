import * as React from "react";
import { cx } from "../cx.js";

export interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, "nextCursor" | "onNext" | "loading"> {
  nextCursor: string | null;
  onNext: (cursor: string) => void;
  loading?: boolean;
}

export function Pagination({ nextCursor, onNext, loading, className, ...rest }: PaginationProps) {
  return (
    <nav className={cx("q-pagination", className)} aria-label="Pagination" {...rest}>
      <button type="button" disabled={!nextCursor || loading} onClick={() => nextCursor && onNext(nextCursor)}>
        {loading ? "…" : "→"}
      </button>
    </nav>
  );
}
