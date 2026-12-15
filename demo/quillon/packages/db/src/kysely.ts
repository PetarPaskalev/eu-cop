import { Kysely, PostgresDialect } from "kysely";
import { pool } from "./pool.js";

// Tables are typed per service via declaration merging; the shared shape is intentionally loose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type QuillonDb = Record<string, any>;

export const kysely = new Kysely<QuillonDb>({ dialect: new PostgresDialect({ pool }) });
export type { Kysely };
