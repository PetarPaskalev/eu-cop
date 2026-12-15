import { http } from "./http";

export interface Budget {
  id: string;
  profile_id: string;
  month: string;
  total_cents: number;
  currency: string;
  rollover: boolean;
  status: "draft" | "active" | "closed";
  created_at: string;
}

export const listBudgets = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Budget[]; next_cursor: string | null }>("/budgeting/v1/budgets", q);
export const getBudget = (id: string) => http.get<Budget>(`/budgeting/v1/budgets/${id}`);

export interface Category {
  id: string;
  key: string;
  label_key: string;
  group_key: string;
  icon: string;
  sort_order: number;
  created_at: string;
}

export const listCategories = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: Category[]; next_cursor: string | null }>("/budgeting/v1/categories", q);
export const getCategory = (id: string) => http.get<Category>(`/budgeting/v1/categories/${id}`);

export interface CategoryRule {
  id: string;
  profile_id: string;
  match_field: "merchant" | "description" | "iban";
  pattern: string;
  category_id: string;
  priority: number;
  status: "active" | "disabled";
  created_at: string;
}

export const listCategoryRules = (q: { cursor?: string; limit?: number }) =>
  http.get<{ items: CategoryRule[]; next_cursor: string | null }>("/budgeting/v1/category-rules", q);
export const getCategoryRule = (id: string) => http.get<CategoryRule>(`/budgeting/v1/category-rules/${id}`);
