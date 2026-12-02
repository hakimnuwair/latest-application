import { api } from './client';
import { getOne } from './helpers';
import type { ApiSuccess, PageMeta } from './types';

export type ExpenseStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type ExpensePayMode = 'CASH' | 'ONLINE';

export interface ExpenseCategory {
  id: string;
  name: string;
  /** Expenses (not deleted) in this category. */
  expenseCount: number;
}

/** One expense. `paid`, `unpaid` and `status` are calculated by the server, never here. Money is in paise. */
export interface Expense {
  id: string;
  title: string;
  payeeName: string | null;
  categoryId: string;
  /** The server may send the category as an object or as a name; the screens accept both (see `categoryNameOf`). */
  category?: { id: string; name: string } | null;
  categoryName?: string | null;
  amount: number;
  paid: number;
  unpaid: number;
  status: ExpenseStatus;
  note: string | null;
  spentAt: string;
}

export interface ExpensePayment {
  id: string;
  amount: number;
  mode: ExpensePayMode;
  note: string | null;
  paidAt: string;
}

export interface ExpenseDetail extends Expense {
  /** Oldest first. */
  payments: ExpensePayment[];
}

/** Totals over ALL pages of the same filters. */
export interface ExpenseTotals {
  grandTotal: number;
  count: number;
  byCategory: { categoryId: string; categoryName: string; total: number; count: number }[];
}

export interface ExpenseList {
  items: Expense[];
  totals: ExpenseTotals;
  meta: PageMeta;
}

export interface ExpenseListParams {
  page: number;
  limit: number;
  search?: string | undefined;
  categoryId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
}

export interface NewExpense {
  title: string;
  categoryId: string;
  amount: number;
  payeeName?: string;
  note?: string;
  spentAt?: string;
  /** Pay the whole amount at the moment it is saved (saved together by the server). */
  payNow?: { mode: ExpensePayMode; paidAt?: string };
}

/** Only the fields that changed. */
export type ExpenseChanges = Partial<{
  title: string;
  categoryId: string;
  amount: number;
  payeeName: string;
  note: string;
  spentAt: string;
}>;

export interface NewExpensePayment {
  amount: number;
  mode: ExpensePayMode;
  note?: string;
  paidAt?: string;
}

/** The category name, however the server sent it; `names` is id -> name from the category list. */
export const categoryNameOf = (e: Expense, names: ReadonlyMap<string, string>): string =>
  e.category?.name ?? e.categoryName ?? names.get(e.categoryId) ?? 'Category';

// Categories (the list is not paged).
export const fetchExpenseCategories = (signal?: AbortSignal): Promise<ExpenseCategory[]> =>
  getOne<ExpenseCategory[]>('/expense-categories', signal);

export const createExpenseCategory = async (name: string): Promise<ExpenseCategory> =>
  (await api.post<ApiSuccess<ExpenseCategory>>('/expense-categories', { name })).data.data;

export const renameExpenseCategory = async (id: string, name: string): Promise<ExpenseCategory> =>
  (await api.patch<ApiSuccess<ExpenseCategory>>(`/expense-categories/${id}`, { name })).data.data;

export const deleteExpenseCategory = async (id: string): Promise<void> => {
  await api.delete(`/expense-categories/${id}`);
};

// Expenses. The list answers `data: { items, totals }` plus `meta`, so it is not read with `getList`.
export const fetchExpenses = async (
  params: ExpenseListParams,
  signal?: AbortSignal,
): Promise<ExpenseList> => {
  const res = await api.get<ApiSuccess<{ items: Expense[]; totals: ExpenseTotals }>>('/expenses', {
    params: Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    ),
    ...(signal ? { signal } : {}),
  });
  if (!res.data.meta) throw new Error('The server answered without paging details');
  return { items: res.data.data.items, totals: res.data.data.totals, meta: res.data.meta };
};

export const fetchExpense = (id: string, signal?: AbortSignal): Promise<ExpenseDetail> =>
  getOne<ExpenseDetail>(`/expenses/${id}`, signal);

export const createExpense = async (input: NewExpense): Promise<ExpenseDetail> =>
  (await api.post<ApiSuccess<ExpenseDetail>>('/expenses', input)).data.data;

export const updateExpense = async (id: string, changes: ExpenseChanges): Promise<ExpenseDetail> =>
  (await api.patch<ApiSuccess<ExpenseDetail>>(`/expenses/${id}`, changes)).data.data;

export const deleteExpense = async (id: string): Promise<void> => {
  await api.delete(`/expenses/${id}`);
};

/** Answers the expense with its payments (201). */
export const addExpensePayment = async (
  id: string,
  input: NewExpensePayment,
): Promise<ExpenseDetail> =>
  (await api.post<ApiSuccess<ExpenseDetail>>(`/expenses/${id}/payments`, input)).data.data;
