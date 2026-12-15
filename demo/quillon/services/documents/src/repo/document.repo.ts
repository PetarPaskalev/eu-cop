import { createRepository, sql } from "@quillon/db";
import type { Document, DocumentCreate, DocumentPatch } from "../domain/document.js";

/** `documents.documents` — standard CRUD from packages/db/src/repository.ts (soft deletes, idempotency, optimistic status). */
export const documentRepo = createRepository<Document, DocumentCreate, DocumentPatch>({
  table: "documents.documents",
  columns: ["id", "owner_profile_id", "kind", "storage_key", "sha256", "size_bytes", "status", "created_at", "updated_at"],
  filters: ["owner_profile_id", "kind", "status"],
  json: [],
  immutable: ["owner_profile_id"],
  statusColumn: "status",
}).extend((r) => ({
  /** Everything owned by one owner_profile_id, newest first (support tooling and data-subject requests). */
  listByOwner(ownerId: string, limit = 200) {
    return r.tx.many<Document>(sql`
      select ${r.columns} from documents.documents
      where owner_profile_id = ${ownerId} and deleted_at is null
      order by created_at desc
      limit ${limit}`);
  },
}));
