import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createOwnerTransaction,
  deleteOwnerTransaction,
  fetchOpeningBalance,
  fetchOwnerSummary,
  fetchOwnerTransactions,
  saveOpeningBalance,
  type NewOwnerTransaction,
  type OwnerListParams,
} from '../../api/owner';
import { invalidateOwner, keys } from '../../api/queryKeys';

export const OWNER_PAGE_SIZE = 20;

export const useOwnerSummary = () =>
  useQuery({
    queryKey: [...keys.owner, 'summary'],
    queryFn: ({ signal }) => fetchOwnerSummary(signal),
  });

export const useOwnerTransactions = (params: OwnerListParams) =>
  useQuery({
    queryKey: [...keys.owner, 'list', params],
    queryFn: ({ signal }) => fetchOwnerTransactions(params, signal),
    placeholderData: keepPreviousData,
  });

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
