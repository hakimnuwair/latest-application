import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { DateTimeField } from '../../components/ui/DateField';
import { labelClass } from '../../components/ui/fieldStyles';
import { FormError } from '../../components/ui/FormError';
import { Modal } from '../../components/ui/Modal';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { Segmented } from '../../components/ui/Segmented';
import { useToast } from '../../hooks/useToast';
import { inputToIso, nowForInput } from '../../utils/dates';
import { applyApiErrors } from '../../utils/formErrors';
import { formatINR, paiseToRupeesText, rupeesToPaise } from '../../utils/money';
import { useAddExpensePayment } from './queries';
import { expensePaymentSchema, type ExpensePaymentForm } from './schema';

const MODES = [
  { value: 'CASH', label: 'Cash' },
  { value: 'ONLINE', label: 'Online' },
] as const;

interface Props {
  open: boolean;
  expenseId: string;
  /** What is still unpaid (from the server). Shown as a hint; the server checks the real limit. */
  unpaid: number;
  /** Start with the full unpaid amount filled in (the "Pay in full" button). */
  prefillFull?: boolean;
  onClose: () => void;
}

/** Add a payment to an expense. */
export function ExpensePaymentModal({ open, expenseId, unpaid, prefillFull, onClose }: Props) {
  return (
    <Modal open={open} title="Add payment" onClose={onClose}>
      <PaymentBody
        expenseId={expenseId}
        unpaid={unpaid}
        prefillFull={prefillFull}
        onClose={onClose}
      />
    </Modal>
  );
}

function PaymentBody({ expenseId, unpaid, prefillFull, onClose }: Omit<Props, 'open'>) {
  const toast = useToast();
  const add = useAddExpensePayment(expenseId);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ExpensePaymentForm>({
    resolver: zodResolver(expensePaymentSchema),
    defaultValues: {
      amount: prefillFull ? paiseToRupeesText(unpaid) : '',
      mode: 'CASH',
      note: '',
      paidAt: nowForInput(),
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const paise = rupeesToPaise(values.amount);
    if (paise === null) return;
    try {
      const saved = await add.mutateAsync({
        amount: paise,
        mode: values.mode,
        ...(values.note ? { note: values.note } : {}),
        paidAt: inputToIso(values.paidAt),
      });
      // The still-unpaid amount comes from the server's answer.
      toast.success(
        saved.unpaid > 0
          ? `Payment added. ${formatINR(saved.unpaid)} still unpaid`
          : 'Payment added. This expense is paid in full',
      );
      onClose();
    } catch (error) {
      setServerError(applyApiErrors(error, setError, ['amount', 'mode', 'note', 'paidAt']));
    }
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <div>
        <MoneyInput
          label="Amount"
          autoFocus
          error={errors.amount?.message}
          hint={`Still unpaid: ${formatINR(unpaid)}`}
          {...register('amount')}
        />
        {unpaid > 0 ? (
          <button
            type="button"
            onClick={() =>
              setValue('amount', paiseToRupeesText(unpaid), {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            className="mt-1 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-oud hover:bg-oud-soft"
          >
            Use the full amount
          </button>
        ) : null}
      </div>

      <div className="space-y-1">
        <p className={labelClass}>Paid by</p>
        <Controller
          control={control}
          name="mode"
          render={({ field }) => (
            <Segmented
              ariaLabel="Paid by"
              value={field.value}
              options={MODES}
              onChange={(value) => field.onChange(value)}
            />
          )}
        />
      </div>

      <DateTimeField label="Date and time" error={errors.paidAt?.message} {...register('paidAt')} />
      <Input
        label="Note (optional)"
        maxLength={200}
        autoComplete="off"
        error={errors.note?.message}
        {...register('note')}
      />

      <FormError message={serverError} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose} disabled={add.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={add.isPending}>
          Add payment
        </Button>
      </div>
    </form>
  );
}
