import pg from "pg";
import type { SqlQuery } from "./sql.js";

export interface Queryable {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(text: string | SqlQuery, params?: unknown[]): Promise<pg.QueryResult<R>>;
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX ?? 10),
  idleTimeoutMillis: 30_000,
  statement_timeout: Number(process.env.DB_STATEMENT_TIMEOUT_MS ?? 5_000),
  application_name: process.env.QUILLON_SERVICE ?? "quillon",
});

function toArgs(q: string | SqlQuery, params?: unknown[]): [string, unknown[]] {
  return typeof q === "string" ? [q, params ?? []] : [q.text, q.values];
}

export interface Tx extends Queryable {
  many<R extends pg.QueryResultRow>(q: SqlQuery): Promise<R[]>;
  one<R extends pg.QueryResultRow>(q: SqlQuery): Promise<R>;
  maybeOne<R extends pg.QueryResultRow>(q: SqlQuery): Promise<R | null>;
}

function wrap(client: Queryable): Tx {
  return {
    query: (q, p) => client.query(...toArgs(q, p)),
    async many(q) {
      return (await client.query(...toArgs(q))).rows;
    },
    async one(q) {
      const r = await client.query(...toArgs(q));
      if (r.rows.length !== 1) throw new Error(`expected one row, got ${r.rows.length}`);
      return r.rows[0];
    },
    async maybeOne(q) {
      const r = await client.query(...toArgs(q));
      if (r.rows.length > 1) throw new Error(`expected at most one row, got ${r.rows.length}`);
      return r.rows[0] ?? null;
    },
  };
}

export const db = Object.assign(wrap(pool), {
  async ping(): Promise<void> {
    await pool.query("select 1");
  },
  end: () => pool.end(),
  async transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query("begin");
      const out = await fn(wrap(client));
      await client.query("commit");
      return out;
    } catch (e) {
      await client.query("rollback");
      throw e;
    } finally {
      client.release();
    }
  },
});
