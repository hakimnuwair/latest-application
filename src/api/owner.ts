import { api } from './client';
import { getList, getOne, type Paged } from './helpers';
import type { ApiSuccess } from './types';

export type OwnerType = 'WITHDRAWAL' | 'ADVANCE_TAKEN' | 'ADVANCE_RETURNED' | 'CAPITAL_ADDED';
export type OwnerMode = 'CASH' | 'ONLINE';

/** One owner transaction. Money is in paise. */
export interface OwnerTransaction {
  id: string;
  type: OwnerType;
  amount: number;
  mode: OwnerMode;
  note: string | null;
  date: string;
}

/** All-time totals, calculated by the server. */
export interface OwnerSummary {
  totalWithdrawn: number;
  advanceTaken: number;
  advanceReturned: number;
  advanceOutstanding: number;
  capitalAdded: number;
}

/** Money in hand after a withdrawal. The server may send one number or cash, online and total. */
export type MoneyInHandAfter = number | { cash?: number; online?: number; total?: number };

/** What saving a transaction answers: the transaction plus what the owner should know now. */
export interface OwnerSaveResult {
  transaction: OwnerTransaction;
  /** Set for the advance types (and may be set for the others). */
  advanceOutstanding: number | null;
  /** Set only for a withdrawal that takes money in hand below zero. The withdrawal is saved anyway. */
  warning: string | null;
  moneyInHandAfter: MoneyInHandAfter | null;
}

export interface NewOwnerTransaction {
  type: OwnerType;
  amount: number;
  mode: OwnerMode;
  note?: string;
  date?: string;
}

export interface OwnerListParams {
  page: number;
  limit: number;
  type?: OwnerType | undefined;
  from?: string | undefined;
  to?: string | undefined;
}

export interface OpeningBalance {
  cash: number;
  online: number;
  total: number;
  /** null until it is set for the first time. */
  updatedAt: string | null;
}

export const fetchOwnerTransactions = (
  params: OwnerListParams,
  signal?: AbortSignal,
): Promise<Paged<OwnerTransaction>> =>
  getList<OwnerTransaction>('/owner-transactions', { ...params }, signal);

export const fetchOwnerSummary = (signal?: AbortSignal): Promise<OwnerSummary> =>
  getOne<OwnerSummary>('/owner-transactions/summary', signal);

/** The answer holds the transaction fields next to the extras; a nested `transaction` is accepted too. */
type SaveRaw = Partial<OwnerTransaction> & {
  transaction?: OwnerTransaction;
  advanceOutstanding?: number | null;
  warning?: string | null;
  moneyInHandAfter?: MoneyInHandAfter | null;
};

export const createOwnerTransaction = async (
  input: NewOwnerTransaction,
): Promise<OwnerSaveResult> => {
  const raw = (await api.post<ApiSuccess<SaveRaw>>('/owner-transactions', input)).data.data;
  return {
    transaction: raw.transaction ?? (raw as OwnerTransaction),
    advanceOutstanding: raw.advanceOutstanding ?? null,
    warning: raw.warning ?? null,
    moneyInHandAfter: raw.moneyInHandAfter ?? null,
  };
};

export const deleteOwnerTransaction = async (id: string): Promise<void> => {
  await api.delete(`/owner-transactions/${id}`);
};

export const fetchOpeningBalance = (signal?: AbortSignal): Promise<OpeningBalance> =>
  getOne<OpeningBalance>('/opening-balance', signal);

export const saveOpeningBalance = async (input: {
  cash: number;
  online: number;
}): Promise<OpeningBalance> =>
  (await api.put<ApiSuccess<OpeningBalance>>('/opening-balance', input)).data.data;

// Cash and online transfers (Step 12e): money that only changes form between the two places.

/** One transfer. `from` and `to` are always different. Money is in paise. */
export interface MoneyTransfer {
  id: string;
  from: OwnerMode;
  to: OwnerMode;
  amount: number;
  note: string | null;
  date: string;
  createdAt: string;
}

/** Cash, online and their total, as the server works them out. */
export interface MoneyInHandNow {
  cash: number;
  online: number;
  total: number;
}

/** Saving a transfer answers the transfer plus a warning when the place the money came from goes below zero. */
export interface TransferSaveResult extends MoneyTransfer {
  /** The transfer is saved anyway. */
  warning: string | null;
  moneyInHandAfter: MoneyInHandNow;
}

export interface TransferDeleteResult {
  deleted: true;
  /** Set when cash or online ends below zero after the deletion. The deletion is saved anyway. */
  warning: string | null;
  moneyInHandAfter: MoneyInHandNow;
}

export interface NewTransfer {
  from: OwnerMode;
  to: OwnerMode;
  amount: number;
  note?: string;
  date?: string;
}

export interface TransferListParams {
  page: number;
  limit: number;
  from?: string | undefined;
  to?: string | undefined;
}

export const fetchTransfers = (
  params: TransferListParams,
  signal?: AbortSignal,
): Promise<Paged<MoneyTransfer>> => getList<MoneyTransfer>('/money-transfers', { ...params }, signal);

export const createTransfer = async (input: NewTransfer): Promise<TransferSaveResult> =>
  (await api.post<ApiSuccess<TransferSaveResult>>('/money-transfers', input)).data.data;

export const deleteTransfer = async (id: string): Promise<TransferDeleteResult> =>
  (await api.delete<ApiSuccess<TransferDeleteResult>>(`/money-transfers/${id}`)).data.data;
