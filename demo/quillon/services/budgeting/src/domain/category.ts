import { z } from "zod";
import { DomainError } from "@quillon/errors";

// Keep field names aligned with openapi/budgeting.yaml — the contract tests diff both.

export const Category = z.object({
  id: z.string().uuid(),
  key: z.string().trim().min(1).max(40),
  label_key: z.string().trim().min(1).max(80),
  group_key: z.string().trim().min(1).max(40),
  icon: z.string().trim().min(1).max(40),
  sort_order: z.number().int().nonnegative(),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
});
export type Category = z.infer<typeof Category>;

const CategoryInput = Category.omit({ id: true, created_at: true, updated_at: true });

export const CategoryCreate = CategoryInput;
export const CategoryPatch = CategoryInput.omit({ key: true }).partial();
export type CategoryCreate = z.infer<typeof CategoryCreate>;
export type CategoryPatch = z.infer<typeof CategoryPatch>;
