import type { FastifyReply, FastifyRequest } from "fastify";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { problem } from "@quillon/errors";

export interface Principal {
  id: string;
  kind: "customer" | "staff" | "service";
  profileId: string | null;
  scopes: string[];
}

declare module "fastify" {
  interface FastifyRequest {
    principal: Principal;
  }
}

const JWKS = createRemoteJWKSet(new URL(process.env.AUTH_JWKS_URL ?? "http://auth.quillon.svc.cluster.local/.well-known/jwks.json"));

export async function verify(token: string): Promise<Principal> {
  const { payload } = await jwtVerify(token, JWKS, { issuer: "https://auth.quillon.internal", audience: "quillon-services" });
  return {
    id: String(payload.sub),
    kind: (payload.kind as Principal["kind"]) ?? "service",
    profileId: (payload.profile_id as string | undefined) ?? null,
    scopes: String(payload.scope ?? "").split(" ").filter(Boolean),
  };
}

export function requireScope(scope: string) {
  return async (req: FastifyRequest, _reply: FastifyReply) => {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw problem(401, "unauthenticated", "Missing bearer token.");
    const principal = await verify(header.slice(7)).catch(() => {
      throw problem(401, "invalid_token", "Token could not be verified.");
    });
    const [svc] = scope.split(":");
    if (!principal.scopes.includes(scope) && !principal.scopes.includes(`${svc}:admin`)) {
      throw problem(403, "insufficient_scope", `Requires ${scope}.`);
    }
    req.principal = principal;
  };
}
