import { db, type Tx } from "./pool.js";
import { sql, type SqlQuery } from "./sql.js";
import { ConcurrencyError } from "./errors.js";

export interface RepositoryConfig {
  /** schema-qualified table, e.g. "payments.transfers" */
  table: string;
  columns: readonly string[];
  /** columns that may be used as equality filters on list() */
  filters: readonly string[];
  /** jsonb columns, serialised on write */
  json: readonly string[];
  /** columns that update() silently ignores */
  immutable: readonly string[];
  statusColumn: string | null;
}

export interface Page<T> {
  rows: T[];
  last: { ts: string; id: string } | null;
}

export interface Repository<T extends { id: string; created_at: string }, C, P> {
  readonly columns: ReturnType<typeof sql.raw>;
  readonly tx: Tx;
  list(filter: Record<string, unknown>, page: { limit?: number; offset?: number; after?: { ts: string; id: string } }, tx?: Tx): Promise<Page<T>>;
  get(id: string, tx?: Tx): Promise<T | null>;
  findByIdempotencyKey(key: string, tx?: Tx): Promise<T | null>;
  insert(input: C, idempotencyKey: string | null, tx?: Tx): Promise<T>;
  update(id: string, patch: P, tx?: Tx): Promise<T | null>;
  setStatus(id: string, from: string, to: string, tx?: Tx): Promise<T>;
  softDelete(id: string, tx?: Tx): Promise<boolean>;
  extend<X extends object>(fn: (r: Repository<T, C, P>) => X): Repository<T, C, P> & X;
}

const IDENT = /^[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)?$/;

/**
 * Generic repository used by most resources. Hand-written repositories remain for tables with unusual access
 * patterns. Every query excludes soft-deleted rows (ADR-0023); idempotency keys are honoured for 24h (ADR-0009).
 */
export function createRepository<T extends { id: string; created_at: string }, C, P>(cfg: RepositoryConfig): Repository<T, C, P> {
  for (const c of [cfg.table, ...cfg.columns]) if (!IDENT.test(c)) throw new Error(`bad identifier ${c}`);
  const cols = sql.raw(cfg.columns.join(", "));
  const table = sql.raw(cfg.table);
  const kind = cfg.table.split(".").pop()!;
  const ser = (k: string, v: unknown) => (cfg.json.includes(k) ? JSON.stringify(v) : v);

  const where = (filter: Record<string, unknown>): SqlQuery => {
    let q = sql`deleted_at is null`;
    for (const [k, v] of Object.entries(filter)) {
      if (v === undefined || v === null) continue;
      if (cfg.filters.includes(k)) q = sql`${q} and ${sql.raw(k)} = ${v}`;
      else if (k.endsWith("_from") && cfg.columns.includes(k.slice(0, -5))) q = sql`${q} and ${sql.raw(k.slice(0, -5))} >= ${v}`;
      else if (k.endsWith("_to") && cfg.columns.includes(k.slice(0, -3))) q = sql`${q} and ${sql.raw(k.slice(0, -3))} < ${v}`;
    }
    return q;
  };

  const repo: Repository<T, C, P> = {
    columns: cols,
    tx: db,
    async list(filter, page, tx = db) {
      const limit = page.limit ?? 50;
      const after = page.after ? sql`and (created_at, id) < (${page.after.ts}, ${page.after.id})` : sql``;
      const rows = await tx.many<T>(sql`select ${cols} from ${table} where ${where(filter)} ${after}
        order by created_at desc, id desc limit ${limit + 1} offset ${page.offset ?? 0}`);
      const more = rows.length > limit;
      const items = more ? rows.slice(0, limit) : rows;
      const tail = items.at(-1);
      return { rows: items, last: more && tail ? { ts: tail.created_at, id: tail.id } : null };
    },
    get: (id, tx = db) => tx.maybeOne<T>(sql`select ${cols} from ${table} where id = ${id} and deleted_at is null`),
    findByIdempotencyKey: (key, tx = db) =>
      tx.maybeOne<T>(sql`select ${cols} from ${table} where idempotency_key = ${key} and created_at > now() - interval '24 hours'`),
    insert(input, key, tx = db) {
      const entries = Object.entries(input as Record<string, unknown>).filter(([, v]) => v !== undefined);
      const names = sql.raw([...entries.map(([k]) => k), "idempotency_key"].join(", "));
      const values = entries.reduce<SqlQuery>((acc, [k, v], i) => (i === 0 ? sql`${ser(k, v)}` : sql`${acc}, ${ser(k, v)}`), sql``);
      return tx.one<T>(sql`insert into ${table} (${names}) values (${values}, ${key}) returning ${cols}`);
    },
    update(id, patch, tx = db) {
      const allowed = Object.fromEntries(
        Object.entries(patch as Record<string, unknown>).filter(([k, v]) => v !== undefined && !cfg.immutable.includes(k) && k !== cfg.statusColumn).map(([k, v]) => [k, ser(k, v)]),
      );
      if (Object.keys(allowed).length === 0) return repo.get(id, tx);
      return tx.maybeOne<T>(sql`update ${table} set ${sql.assignments(allowed)}, updated_at = now()
        where id = ${id} and deleted_at is null returning ${cols}`);
    },
    async setStatus(id, from, to, tx = db) {
      if (!cfg.statusColumn) throw new Error(`${cfg.table} has no status column`);
      const row = await tx.maybeOne<T>(sql`update ${table} set ${sql.raw(cfg.statusColumn)} = ${to}, updated_at = now()
        where id = ${id} and ${sql.raw(cfg.statusColumn)} = ${from} and deleted_at is null returning ${cols}`);
      if (!row) throw new ConcurrencyError(kind, id);
      return row;
    },
    async softDelete(id, tx = db) {
      const r = await tx.query(sql`update ${table} set deleted_at = now() where id = ${id} and deleted_at is null`);
      return r.rowCount === 1;
    },
    extend(fn) {
      return Object.assign(repo, fn(repo));
    },
  };
  return repo;
}
