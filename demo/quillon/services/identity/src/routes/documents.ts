// POST /v1/onboarding/:applicationId/documents - upload an ID document or income proof.
import type { FastifyPluginAsync } from "fastify";
import { randomUUID } from "node:crypto";
import { storage } from "@quillon/documents-client";
import { sql } from "@quillon/db";
import { runAgent } from "@quillon/llm";
import { ONBOARDING } from "../onboarding";
import { marketFor } from "@quillon/config";

const documents: FastifyPluginAsync = async (app) => {
  app.post("/v1/onboarding/:applicationId/documents", async (req) => {
    const { applicationId } = req.params as { applicationId: string };
    const file = await req.file();
    if (!file) throw app.httpErrors.badRequest("file required");
    const docType = (file.fields.document_type as { value: string }).value;
    const key = `scans/${applicationId}/${randomUUID()}`;
    await storage.put("quillon-kyc-vault", key, await file.toBuffer(), { contentType: file.mimetype });

    const [doc] = await sql<{ id: string }>`
      insert into identity_documents (application_id, document_type, scan_object_key) values (${applicationId}, ${docType}, ${key}) returning id`;
    const extracted = (await runAgent("kyc", { documentId: doc.id, documentType: docType })) as Record<string, unknown>;
    await sql`update identity_documents set extracted = ${extracted} where id = ${doc.id}`;

    const [appRow] = await sql<{ country: string }>`select country from onboarding_applications where id = ${applicationId}`;
    await ONBOARDING[marketFor(appRow.country).code].afterVerification(applicationId, extracted);
    return { documentId: doc.id };
  });
};

export default documents;
