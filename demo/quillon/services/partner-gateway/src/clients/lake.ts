import { storage } from "@quillon/documents-client";

export const lake = {
  async append(table: "conversations" | "credit_outcomes", rows: unknown[]) {
    if (!rows.length) return;
    const key = `${table}/dt=${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jsonl`;
    await storage.put("quillon-training-lake", key, Buffer.from(rows.map((r) => JSON.stringify(r)).join("\n")), { contentType: "application/x-ndjson" });
  },
};
