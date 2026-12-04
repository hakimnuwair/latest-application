import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createOwnerTransaction,
  createTransfer,
  deleteOwnerTransaction,
  deleteTransfer,
  fetchOpeningBalance,
  fetchOwnerSummary,
  fetchOwnerTransactions,
  fetchTransfers,
  saveOpeningBalance,
  type NewOwnerTransaction,
  type NewTransfer,
  type OwnerListParams,
  type TransferListParams,
} from '../../api/owner';
import { invalidateOwner, keys } from '../../api/queryKeys';

export const OWNER_PAGE_SIZE = 20;

export const useOwnerSummary = () =>
  useQuery({
    queryKey: [...keys.owner, 'summary'],
    queryFn: ({ signal }) => fetchOwnerSummary(signal),
  });

/** `enabled` is false while the page shows the transfers instead, so nothing is fetched for nothing. */
export const useOwnerTransactions = (params: OwnerListParams, enabled = true) =>
  useQuery({
    queryKey: [...keys.owner, 'list', params],
    queryFn: ({ signal }) => fetchOwnerTransactions(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  });

// Transfers live under keys.owner too, so invalidateOwner refreshes them together with the owner figures and
// the reports (money in hand).
export const useTransfers = (params: TransferListParams, enabled = true) =>
  useQuery({
    queryKey: [...keys.owner, 'transfers', params],
    queryFn: ({ signal }) => fetchTransfers(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useCreateTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewTransfer) => createTransfer(input),
    onSuccess: () => invalidateOwner(qc),
  });
};

export const useDeleteTransfer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTransfer,
    onSuccess: () => invalidateOwner(qc),
  });
};

export const useCreateOwnerTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewOwnerTransaction) => createOwnerTransaction(input),
    onSuccess: () => invalidateOwner(qc),
  });
};

export const useDeleteOwnerTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteOwnerTransaction,
    onSuccess: () => invalidateOwner(qc),
  });
};

export const useOpeningBalance = () =>
  useQuery({
    queryKey: [...keys.owner, 'opening'],
    queryFn: ({ signal }) => fetchOpeningBalance(signal),
  });

export const useSaveOpeningBalance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { cash: number; online: number }) => saveOpeningBalance(input),
    onSuccess: () => invalidateOwner(qc),
  });
};
