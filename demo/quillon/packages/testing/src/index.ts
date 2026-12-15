import { afterAll, beforeAll, beforeEach } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import pg from "pg";

/** Unsigned test token accepted only when AUTH_TEST_MODE=1 (never set outside CI). */
export function testToken(o: { scopes: string[]; sub?: string; kind?: string; profileId?: string }): string {
  const payload = { sub: o.sub ?? "svc-test", kind: o.kind ?? "service", profile_id: o.profileId ?? null, scope: o.scopes.join(" ") };
  return `test.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`;
}

export function withTestDb(o: { migrationsDir: string; truncate: string[] }) {
  const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:55432/quillon_test" });
  beforeAll(async () => {
    const dir = resolve(process.cwd(), o.migrationsDir);
    const done = await pool.query("select to_regclass('public.schema_migrations') as t");
    if (!done.rows[0].t) await pool.query("create table schema_migrations (name text primary key)");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      const seen = await pool.query("select 1 from schema_migrations where name = $1", [file]);
      if (seen.rowCount) continue;
      await pool.query(readFileSync(join(dir, file), "utf8"));
      await pool.query("insert into schema_migrations (name) values ($1)", [file]);
    }
  });
  beforeEach(async () => {
    for (const t of o.truncate) await pool.query(`truncate ${t} cascade`);
  });
  afterAll(() => pool.end());
  return pool;
}
