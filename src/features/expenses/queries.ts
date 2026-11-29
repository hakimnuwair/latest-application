import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addExpensePayment,
  createExpense,
  createExpenseCategory,
  deleteExpense,
  deleteExpenseCategory,
  fetchExpense,
  fetchExpenseCategories,
  fetchExpenses,
  renameExpenseCategory,
  updateExpense,
  type ExpenseChanges,
  type ExpenseListParams,
  type NewExpense,
  type NewExpensePayment,
} from '../../api/expenses';
import { invalidateExpenses, keys } from '../../api/queryKeys';

export const EXPENSES_PAGE_SIZE = 20;

export const useExpenseCategories = () =>
  useQuery({
    queryKey: keys.expenseCategories,
    queryFn: ({ signal }) => fetchExpenseCategories(signal),
    staleTime: 30_000,
  });

export const useSaveExpenseCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id?: string | undefined; name: string }) =>
      input.id ? renameExpenseCategory(input.id, input.name) : createExpenseCategory(input.name),
    onSuccess: () => invalidateExpenses(qc),
  });
};

export const useDeleteExpenseCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteExpenseCategory,
    onSuccess: () => invalidateExpenses(qc),
  });
};

export const useExpenses = (params: ExpenseListParams) =>
  useQuery({
    queryKey: [...keys.expenses, 'list', params],
    queryFn: ({ signal }) => fetchExpenses(params, signal),
    placeholderData: keepPreviousData,
  });

export const useExpense = (id: string) =>
  useQuery({
    queryKey: [...keys.expenses, 'one', id],
    queryFn: ({ signal }) => fetchExpense(id, signal),
    retry: false,
  });

export const useSaveExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; changes: ExpenseChanges } | { create: NewExpense }) =>
      'id' in input ? updateExpense(input.id, input.changes) : createExpense(input.create),
    onSuccess: () => invalidateExpenses(qc),
  });
};

export const useDeleteExpense = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteExpense, onSuccess: () => invalidateExpenses(qc) });
};

export const useAddExpensePayment = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewExpensePayment) => addExpensePayment(id, input),
    onSuccess: () => invalidateExpenses(qc),
  });
};
