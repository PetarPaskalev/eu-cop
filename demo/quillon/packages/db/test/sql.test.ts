import { describe, expect, it } from "vitest";
import { sql } from "../src/sql.js";

describe("sql tag", () => {
  it("numbers parameters across nested fragments", () => {
    const status = "active";
    const q = sql`select * from t where a = ${1} ${status ? sql`and status = ${status}` : sql``} limit ${10}`;
    expect(q.text).toBe("select * from t where a = $1 and status = $2 limit $3");
    expect(q.values).toEqual([1, "active", 10]);
  });
  it("rejects suspicious column names in assignments", () => {
    expect(() => sql.assignments({ "a; drop table x": 1 })).toThrow(/bad column/);
  });
});
