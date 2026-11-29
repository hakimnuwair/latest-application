import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { OwnerSaveResult } from '../../api/owner';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { DateTimeField } from '../../components/ui/DateField';
import { labelClass } from '../../components/ui/fieldStyles';
import { FormError } from '../../components/ui/FormError';
import { Modal } from '../../components/ui/Modal';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { Segmented } from '../../components/ui/Segmented';
import { Select } from '../../components/ui/Select';
import { useToast } from '../../hooks/useToast';
import { inputToIso, nowForInput } from '../../utils/dates';
import { applyApiErrors } from '../../utils/formErrors';
import { formatINR, paiseToRupeesText, rupeesToPaise } from '../../utils/money';
import { useCreateOwnerTransaction } from './queries';
import { OWNER_TYPES, ownerFormSchema, TYPE_HINT, TYPE_LABEL, type OwnerForm } from './schema';

const MODES = [
  { value: 'CASH', label: 'Cash' },
  { value: 'ONLINE', label: 'Online' },
] as const;

interface Props {
  open: boolean;
  /** Advance still to be returned (from the summary). Only a hint; the server checks the limit. */
  advanceOutstanding: number | undefined;
  onClose: () => void;
  /** The page shows the server's warning, so it needs the whole answer. */
  onSaved: (result: OwnerSaveResult) => void;
}

/** Add a withdrawal, an advance (taken or returned) or capital you put in. */
export function OwnerTransactionModal({ open, advanceOutstanding, onClose, onSaved }: Props) {
  return (
    <Modal open={open} title="Add owner money" onClose={onClose}>
      <FormBody advanceOutstanding={advanceOutstanding} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function FormBody({ advanceOutstanding, onClose, onSaved }: Omit<Props, 'open'>) {
  const toast = useToast();
  const create = useCreateOwnerTransaction();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<OwnerForm>({
    resolver: zodResolver(ownerFormSchema),
    defaultValues: { type: 'WITHDRAWAL', amount: '', mode: 'CASH', note: '', date: nowForInput() },
  });
  const type = useWatch({ control, name: 'type' });
  const returning = type === 'ADVANCE_RETURNED';

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const paise = rupeesToPaise(values.amount);
    if (paise === null) return;
    try {
      const result = await create.mutateAsync({
        type: values.type,
        amount: paise,
        mode: values.mode,
        ...(values.note ? { note: values.note } : {}),
        date: inputToIso(values.date),
      });
      const advance = result.advanceOutstanding;
      const isAdvance = values.type === 'ADVANCE_TAKEN' || values.type === 'ADVANCE_RETURNED';
      toast.success(
        isAdvance && advance !== null
          ? `${TYPE_LABEL[values.type]} saved. Advance still to return: ${formatINR(advance)}`
          : `${TYPE_LABEL[values.type]} saved`,
      );
      onSaved(result);
      onClose();
    } catch (error) {
      setServerError(applyApiErrors(error, setError, ['type', 'amount', 'mode', 'note', 'date']));
    }
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <Select
        label="Type"
        autoFocus
        error={errors.type?.message}
        hint={TYPE_HINT[type]}
        {...register('type')}
      >
        {OWNER_TYPES.map((t) => (
          <option key={t} value={t}>
            {TYPE_LABEL[t]}
          </option>
        ))}
      </Select>

      <div>
        <MoneyInput
          label="Amount"
          error={errors.amount?.message}
          hint={
            returning ? `Advance still to return: ${formatINR(advanceOutstanding ?? 0)}` : undefined
          }
          {...register('amount')}
        />
        {returning && (advanceOutstanding ?? 0) > 0 ? (
          <button
            type="button"
            onClick={() =>
              setValue('amount', paiseToRupeesText(advanceOutstanding ?? 0), {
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

      <DateTimeField label="Date and time" error={errors.date?.message} {...register('date')} />
      <Input
        label="Note (optional)"
        maxLength={200}
        autoComplete="off"
        error={errors.note?.message}
        {...register('note')}
      />

      <FormError message={serverError} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose} disabled={create.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={create.isPending}>
          Save
        </Button>
      </div>
    </form>
  );
}
