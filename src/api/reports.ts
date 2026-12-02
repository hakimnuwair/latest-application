import { getOne } from './helpers';

/** Plain days, "YYYY-MM-DD", read in India time; both days are included. */
export interface ReportRange {
  from: string;
  to: string;
}

/** Everything is in paise and calculated by the server. */
export interface ReportSummary {
  range?: { from?: string; to?: string };
  sales: { total: number; count: number; cash: number; online: number; credit: number };
  /** Cost of goods sold: quantity x the cost saved on each sale line. */
  cogs: number;
  grossProfit: number;
  expenses: {
    total: number;
    byCategory: { categoryId?: string; categoryName?: string; name?: string; total: number }[];
  };
  netProfit: number;
  owner: { totalWithdrawn: number; retainedProfit: number };
  /** As of right now. Ignores the range. */
  now: {
    stockValue: number;
    advanceOutstanding: number;
    moneyInHand: { cash: number; online: number; total: number };
    toCollect: number;
    toPay: number;
  };
}

export interface CategoryReportRow {
  categoryId: string;
  categoryName: string;
  /** Pieces sold. */
  pieces: number;
  sales: number;
  cogs: number;
  grossProfit: number;
}

/** Sales, cost and gross profit per PRODUCT category, by each product's current category. */
export interface CategoryReport {
  /** Only categories that had a sale in the range, biggest sales first. */
  rows: CategoryReportRow[];
  /** The rows added up; equals the summary's sales and gross profit for the same range. */
  totals: { pieces: number; sales: number; cogs: number; grossProfit: number };
}

export type BreakdownGroup = 'day' | 'month';

export interface BreakdownRow {
  /** "YYYY-MM-DD" for days, "YYYY-MM" for months. */
  period: string;
  salesCount: number;
  sales: number;
  cogs: number;
  grossProfit: number;
  expenses: number;
  netProfit: number;
}

export interface ReportBreakdown {
  rows: BreakdownRow[];
}

export interface StockReport {
  stockValue: number;
  totalUnits: number;
  productCount: number;
  lowStockCount: number;
  lowStock: {
    id: string;
    name: string;
    sku?: string | null;
    stockQty: number;
    lowStockAt: number;
    status: 'OUT_OF_STOCK' | 'LOW';
  }[];
}

/** One person who owes you, or whom you owe. The amount field may be named `balance` or `outstanding`. */
export interface OutstandingPerson {
  id: string;
  name: string;
  phone?: string | null;
  balance?: number;
  outstanding?: number;
}

export interface OutstandingReport {
  toCollect: { total: number; customers: OutstandingPerson[] };
  toPay: { total: number; suppliers: OutstandingPerson[] };
}

const url = (path: string, range: ReportRange, extra = '') =>
  `${path}?from=${range.from}&to=${range.to}${extra}`;

export const fetchReportSummary = (range: ReportRange, signal?: AbortSignal) =>
  getOne<ReportSummary>(url('/reports/summary', range), signal);

export const fetchReportBreakdown = (
  range: ReportRange,
  groupBy: BreakdownGroup,
  signal?: AbortSignal,
) => getOne<ReportBreakdown>(url('/reports/breakdown', range, `&groupBy=${groupBy}`), signal);

export const fetchCategoryReport = (range: ReportRange, signal?: AbortSignal) =>
  getOne<CategoryReport>(url('/reports/categories', range), signal);

/** Stock as of now; with `categoryId`, only the products of that product category. */
export const fetchStockReport = (categoryId: string, signal?: AbortSignal) =>
  getOne<StockReport>(
    categoryId ? `/reports/stock?categoryId=${categoryId}` : '/reports/stock',
    signal,
  );

export const fetchOutstandingReport = (signal?: AbortSignal) =>
  getOne<OutstandingReport>('/reports/outstanding', signal);

/** What a person owes or is owed, whichever name the server used. */
export const personAmount = (p: OutstandingPerson): number => p.balance ?? p.outstanding ?? 0;
