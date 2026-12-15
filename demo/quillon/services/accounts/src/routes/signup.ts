// POST /v1/signup - regular (adult) accounts.
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { sql } from "@quillon/db";
import { isValidPhone } from "@quillon/validation";
import { marketFor } from "@quillon/config";

const Signup = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.string().date(),
  country: z.string().length(2),
  email: z.string().email(),
  phoneE164: z.string(),
  marketingOptIn: z.boolean().default(false),
  acceptsTerms: z.literal(true),
});

function isAdult(dob: string, now = new Date()): boolean {
  const d = new Date(dob);
  const eighteenth = new Date(Date.UTC(d.getUTCFullYear() + 18, d.getUTCMonth(), d.getUTCDate()));
  return eighteenth <= now;
}

const signup: FastifyPluginAsync = async (app) => {
  app.post("/v1/signup", async (req, reply) => {
    const body = Signup.parse(req.body);
    const market = marketFor(body.country);
    if (!isAdult(body.dateOfBirth)) return reply.code(422).send({ error: "too_young" });
    if (!isValidPhone(market.code, body.phoneE164)) return reply.code(422).send({ error: "invalid_phone" });
    const [p] = await sql<{ id: string }>`
      insert into profiles (first_name, last_name, date_of_birth, country, locale, email, phone_e164, kind, status, marketing_opt_in, marketing_opt_in_at, marketing_opt_in_source)
      values (${body.firstName}, ${body.lastName}, ${body.dateOfBirth}, ${market.code}, ${market.defaultLocale}, ${body.email}, ${body.phoneE164}, 'adult', 'pending_kyc',
              ${body.marketingOptIn}, ${body.marketingOptIn ? sql`now()` : null}, ${body.marketingOptIn ? "signup" : null})
      returning id`;
    return reply.code(201).send({ profileId: p.id, next: "kyc" });
  });
};

export default signup;
