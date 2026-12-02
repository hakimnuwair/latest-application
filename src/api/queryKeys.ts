import type { QueryClient } from '@tanstack/react-query';

/**
 * Every query key in one place: ['admin', area, ...]. Later parts add their areas here.
 * After a change, call the matching invalidate function so every screen that shows that data refreshes.
 */
export const keys = {
  categories: ['admin', 'categories'] as const,
  products: ['admin', 'products'] as const,
  media: (productId: string) => ['admin', 'media', productId] as const,
  inventory: ['admin', 'inventory'] as const,
  movements: ['admin', 'movements'] as const,
  customers: ['admin', 'customers'] as const,
  suppliers: ['admin', 'suppliers'] as const,
  /** One customer's or supplier's ledger: ['admin', 'ledger', kind, id, page]. */
  ledger: (kind: 'customer' | 'supplier', id: string) => ['admin', 'ledger', kind, id] as const,
  sales: ['admin', 'sales'] as const,
  purchases: ['admin', 'purchases'] as const,
  expenses: ['admin', 'expenses'] as const,
  expenseCategories: ['admin', 'expense-categories'] as const,
  /** Owner money: summary, transactions and the opening balance. */
  owner: ['admin', 'owner'] as const,
  /** Reports and the dashboard (built in 12c-3). Changes to money invalidate them already. */
  reports: ['admin', 'reports'] as const,
  /** The public shop pages (catalog, product page, categories). */
  public: ['public'] as const,
};

/** A category was added, renamed, deleted or restored. */
export const invalidateCategories = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.categories }),
    qc.invalidateQueries({ queryKey: keys.products }),
    qc.invalidateQueries({ queryKey: keys.public }),
  ]);

/** A product or its photos changed. */
export const invalidateProducts = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.products }),
    qc.invalidateQueries({ queryKey: keys.inventory }),
    qc.invalidateQueries({ queryKey: keys.categories }),
    qc.invalidateQueries({ queryKey: ['admin', 'media'] }),
    qc.invalidateQueries({ queryKey: keys.public }),
  ]);

/** Stock changed (adjustment now; purchases and sales in later parts). */
export const invalidateStock = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.inventory }),
    qc.invalidateQueries({ queryKey: keys.movements }),
    qc.invalidateQueries({ queryKey: keys.products }),
    qc.invalidateQueries({ queryKey: keys.public }),
  ]);

/** A customer or supplier was added, edited or deleted, or a payment changed what they owe. */
export const invalidateParties = (qc: QueryClient, kind?: 'customer' | 'supplier') =>
  Promise.all([
    ...(kind !== 'supplier' ? [qc.invalidateQueries({ queryKey: keys.customers })] : []),
    ...(kind !== 'customer' ? [qc.invalidateQueries({ queryKey: keys.suppliers })] : []),
  ]);

/**
 * A payment was recorded, edited or deleted: the party's balance, its ledger, and the reports and dashboard
 * (money in hand) all change.
 */
export const invalidateLedger = (qc: QueryClient, kind: 'customer' | 'supplier', id: string) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.ledger(kind, id) }),
    invalidateParties(qc, kind),
    qc.invalidateQueries({ queryKey: keys.reports }),
  ]);

/**
 * A sale was saved. It changes stock, the sales list, the customer's balance and ledger, and the reports
 * (money in hand, profit), so all of those refresh.
 */
export const invalidateSales = (qc: QueryClient, customerId?: string | null) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.sales }),
    invalidateStock(qc),
    qc.invalidateQueries({ queryKey: keys.reports }),
    customerId ? invalidateLedger(qc, 'customer', customerId) : invalidateParties(qc, 'customer'),
  ]);

/**
 * A purchase was saved. It changes stock and average cost, the purchases list, what you owe the supplier
 * (balance and ledger) and the reports (money in hand, profit), so all of those refresh.
 */
export const invalidatePurchases = (qc: QueryClient, supplierId?: string | null) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.purchases }),
    invalidateStock(qc),
    qc.invalidateQueries({ queryKey: keys.reports }),
    supplierId ? invalidateLedger(qc, 'supplier', supplierId) : invalidateParties(qc, 'supplier'),
  ]);

/**
 * Only the DATE of a sale or a purchase changed (step 12d-3). Stock, cost and balances are the same, but the
 * lists, the detail, the customer or supplier ledger (entry order) and the reports (which day or month the
 * sale or purchase belongs to) all follow the new date.
 */
export const invalidateOrderDate = (
  qc: QueryClient,
  kind: 'sale' | 'purchase',
  partyId?: string | null,
) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: kind === 'sale' ? keys.sales : keys.purchases }),
    qc.invalidateQueries({ queryKey: keys.reports }),
    ...(partyId
      ? [
          qc.invalidateQueries({
            queryKey: keys.ledger(kind === 'sale' ? 'customer' : 'supplier', partyId),
          }),
        ]
      : []),
  ]);

/**
 * An expense, an expense payment or an expense category changed. That moves the expenses list and
 * detail, the category counts, and the reports (net profit, money in hand), so all of those refresh.
 */
export const invalidateExpenses = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.expenses }),
    qc.invalidateQueries({ queryKey: keys.expenseCategories }),
    qc.invalidateQueries({ queryKey: keys.reports }),
  ]);

/**
 * An owner transaction or the opening balance changed. That moves the owner summary and list and the reports
 * (money in hand), so all of those refresh.
 */
export const invalidateOwner = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: keys.owner }),
    qc.invalidateQueries({ queryKey: keys.reports }),
  ]);
