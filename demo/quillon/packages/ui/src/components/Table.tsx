import * as React from "react";
import { cx } from "../cx.js";

export interface TableProps extends Omit<React.HTMLAttributes<HTMLTableElement>, "columns" | "header" | "align" | "rows" | "rowKey"> {
  columns: Array<{ key: string;
  header: string;
  align?: "left" | "right" }>;
  rows: Array<Record<string, React.ReactNode>>;
  rowKey: string;
}

export function Table({ columns, header, align, rows, rowKey, className, ...rest }: TableProps) {
  return (
    <table className={cx("q-table", className)} {...rest}>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} style={{ textAlign: c.align ?? "left" }} scope="col">
              {c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={String(r[rowKey])}>
            {columns.map((c) => (
              <td key={c.key} style={{ textAlign: c.align ?? "left" }}>
                {r[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
