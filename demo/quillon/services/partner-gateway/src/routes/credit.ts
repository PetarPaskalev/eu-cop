// POST /v1/credit/decide - CreditWidget entry point for partner tenants.
import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { http } from "@quillon/http";
import { sql } from "@quillon/db";
import { authenticateClient } from "../auth/clients";

const Body = z.object({ customerRef: z.string(), basketEur: z.number().nonnegative() });

const credit: FastifyPluginAsync = async (app) => {
  app.post("/v1/credit/decide", { preHandler: authenticateClient }, async (req) => {
    const tenant = req.tenant.id;
    const body = Body.parse(req.body);
    const [cust] = await sql<{ id: string }>`select id from profiles where tenant = ${tenant} and external_ref = ${body.customerRef}`;
    const res = await http.post(`${process.env.LENDING_CORE_URL ?? "http://lending-core.lending.svc:4100"}/v1/limits/decide`, {
      customerId: cust.id,
      tenant,
      trigger: "partner_widget",
      basketEur: body.basketEur,
    });
    return res.json();
  });
};

export default credit;
