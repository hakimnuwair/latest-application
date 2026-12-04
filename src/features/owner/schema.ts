import { z } from 'zod';
import { nowForInput } from '../../utils/dates';
import { isMoneyText, rupeesToPaise } from '../../utils/money';
import type { OwnerType } from '../../api/owner';

export const OWNER_TYPES = [
  'WITHDRAWAL',
  'ADVANCE_TAKEN',
  'ADVANCE_RETURNED',
  'CAPITAL_ADDED',
] as const satisfies readonly OwnerType[];

export const TYPE_LABEL: Record<OwnerType, string> = {
  WITHDRAWAL: 'Withdrawal',
  ADVANCE_TAKEN: 'Advance taken',
  ADVANCE_RETURNED: 'Advance returned',
  CAPITAL_ADDED: 'Capital added',
};

/** One line under each type in the add form, so the owner picks the right one. */
export const TYPE_HINT: Record<OwnerType, string> = {
  WITHDRAWAL: 'Money you take out of the shop for yourself.',
  ADVANCE_TAKEN: 'Money you take from the shop and will give back later.',
  ADVANCE_RETURNED: 'Money you give back for an advance you took earlier.',
  CAPITAL_ADDED: 'Your own money that you put into the shop.',
};

export const ownerFormSchema = z.object({
  type: z.enum(OWNER_TYPES),
  amount: z
    .string()
    .trim()
    .refine(isMoneyText, 'Enter an amount like 500 or 499.50')
    .refine((v) => (rupeesToPaise(v) ?? 0) > 0, 'Amount must be more than 0'),
  mode: z.enum(['CASH', 'ONLINE']),
  note: z.string().trim().max(200, 'At most 200 characters'),
  date: z
    .string()
    .min(1, 'Pick a date and time')
    .refine((v) => v <= nowForInput(), 'The date cannot be in the future'),
});
export type OwnerForm = z.infer<typeof ownerFormSchema>;

/** Zero is allowed (a shop that started with no cash), so an empty box is an error but "0" is not. */
const moneyOrZero = z
  .string()
  .trim()
  .refine(isMoneyText, 'Enter an amount like 5000 or 0 (use 0 if none)');

export const openingBalanceSchema = z.object({ cash: moneyOrZero, online: moneyOrZero });
export type OpeningBalanceForm = z.infer<typeof openingBalanceSchema>;

/** The two directions of a transfer. The form picks one; "from" and "to" are never typed separately. */
export const TRANSFER_DIRECTIONS = ['ONLINE_TO_CASH', 'CASH_TO_ONLINE'] as const;
export type TransferDirection = (typeof TRANSFER_DIRECTIONS)[number];

export const DIRECTION_LABEL: Record<TransferDirection, string> = {
  ONLINE_TO_CASH: 'Online \u2192 Cash',
  CASH_TO_ONLINE: 'Cash \u2192 Online',
};

export const DIRECTION_PLACES: Record<TransferDirection, { from: 'CASH' | 'ONLINE'; to: 'CASH' | 'ONLINE' }> = {
  ONLINE_TO_CASH: { from: 'ONLINE', to: 'CASH' },
  CASH_TO_ONLINE: { from: 'CASH', to: 'ONLINE' },
};

export const transferFormSchema = z.object({
  direction: z.enum(TRANSFER_DIRECTIONS),
  amount: z
    .string()
    .trim()
    .refine(isMoneyText, 'Enter an amount like 500 or 499.50')
    .refine((v) => (rupeesToPaise(v) ?? 0) > 0, 'Amount must be more than 0'),
  note: z.string().trim().max(200, 'At most 200 characters'),
  date: z
    .string()
    .min(1, 'Pick a date and time')
    .refine((v) => v <= nowForInput(), 'The date cannot be in the future'),
});
export type TransferForm = z.infer<typeof transferFormSchema>;
