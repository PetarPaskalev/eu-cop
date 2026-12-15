import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { AddressCreate, AddressPatch, AddressStatus, assertTransition } from "../domain/address.js";
import { addressRepo } from "../repo/address.repo.js";

// Ordering is (created_at desc, id desc) so cursors stay stable under concurrent inserts.
export default crudRoutes({
  service: "accounts",
  resource: "addresses",
  repo: addressRepo,
  create: AddressCreate,
  patch: AddressPatch,
  filters: z.object({
    profile_id: z.string().uuid().optional(),
    kind: z.enum(["residential", "billing", "delivery"]).optional(),
    status: z.enum(["unverified", "verified", "superseded"]).optional(),
  }),
  events: { created: "accounts.address.created", updated: "accounts.address.updated" },
  transitions: { schema: AddressStatus, assert: assertTransition, event: "accounts.address.status_changed" },
  deletable: false,
});
