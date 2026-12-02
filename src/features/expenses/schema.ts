import { z } from 'zod';
import { nowForInput } from '../../utils/dates';
import { isMoneyText, rupeesToPaise } from '../../utils/money';

export const expenseFormSchema = z.object({
  title: z.string().trim().min(1, 'Enter a title').max(120, 'At most 120 characters'),
  categoryId: z.string().min(1, 'Choose a category'),
  amount: z
    .string()
    .trim()
    .refine(isMoneyText, 'Enter an amount like 500 or 499.50')
    .refine((v) => (rupeesToPaise(v) ?? 0) > 0, 'Amount must be more than 0'),
  payeeName: z.string().trim().max(120, 'At most 120 characters'),
  note: z.string().trim().max(500, 'At most 500 characters'),
  spentAt: z
    .string()
    .min(1, 'Pick a date and time')
    .refine((v) => v <= nowForInput(), 'The date cannot be in the future'),
  /** Only used when adding: pay the full amount right now. */
  paidNow: z.boolean(),
  payMode: z.enum(['CASH', 'ONLINE']),
});
export type ExpenseForm = z.infer<typeof expenseFormSchema>;

export const expenseCategorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(60, 'At most 60 characters'),
});
export type ExpenseCategoryForm = z.infer<typeof expenseCategorySchema>;

/** The payment form is the same as a customer or supplier payment (amount, mode, note, date). */
export {
  paymentFormSchema as expensePaymentSchema,
  type PaymentForm as ExpensePaymentForm,
} from '../parties/schema';
