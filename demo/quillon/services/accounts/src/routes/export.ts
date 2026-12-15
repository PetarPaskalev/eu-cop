// GET /v1/me/export - "Download my data" (Settings > Privacy). Returns everything the customer gave us
// and their account history as machine-readable JSON. Authenticated, own data only.
import type { FastifyPluginAsync } from "fastify";
import { sql } from "@quillon/db";
import { requireUser } from "@quillon/auth";

const exportRoute: FastifyPluginAsync = async (app) => {
  app.get("/v1/me/export", { preHandler: requireUser }, async (req, reply) => {
    const id = req.user.id;
    const [profile] = await sql`select first_name, last_name, date_of_birth, country, locale, email, phone_e164, created_at from profiles where id = ${id}`;
    const addresses = await sql`select kind, street, postcode, city, country from addresses where profile_id = ${id}`;
    const transactions = await sql`select booked_at, amount_eur, counterparty, description from ledger_entries where profile_id = ${id} order by booked_at`;
    const goals = await sql`select name, target_eur, created_at from savings_goals where profile_id = ${id}`;
    const conversations = await sql`select source, transcript, created_at from memory_threads where person_id = ${id}`;
    reply.header("content-disposition", `attachment; filename="quillon-export-${new Date().toISOString().slice(0, 10)}.json"`);
    return { format: "quillon-export/v2", profile, addresses, transactions, goals, conversations };
  });
};

export default exportRoute;
