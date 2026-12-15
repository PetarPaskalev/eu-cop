import { z } from "zod";
import { crudRoutes } from "@quillon/http";
import { CategoryCreate, CategoryPatch } from "../domain/category.js";
import { categoryRepo } from "../repo/category.repo.js";

// Amounts are integer cents (ADR-0008). Never use floating point for money.
export default crudRoutes({
  service: "budgeting",
  resource: "categories",
  repo: categoryRepo,
  create: CategoryCreate,
  patch: CategoryPatch,
  filters: z.object({

  }),
  events: { created: "budgeting.category.created", updated: "budgeting.category.updated" },
  deletable: true,
});
