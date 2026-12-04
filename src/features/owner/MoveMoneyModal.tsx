import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { TransferSaveResult } from '../../api/owner';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { DateTimeField } from '../../components/ui/DateField';
import { labelClass } from '../../components/ui/fieldStyles';
import { FormError } from '../../components/ui/FormError';
import { Modal } from '../../components/ui/Modal';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { Segmented } from '../../components/ui/Segmented';
import { useToast } from '../../hooks/useToast';
import { inputToIso, nowForInput, presetRange } from '../../utils/dates';
import { applyApiErrors } from '../../utils/formErrors';
import { formatINR, rupeesToPaise } from '../../utils/money';
import { useReportSummary } from '../reports/queries';
import { useCreateTransfer } from './queries';
import {
  DIRECTION_LABEL,
  DIRECTION_PLACES,
  TRANSFER_DIRECTIONS,
  transferFormSchema,
  type TransferForm,
} from './schema';

const DIRECTIONS = TRANSFER_DIRECTIONS.map((value) => ({ value, label: DIRECTION_LABEL[value] }));
const PLACE_LABEL = { CASH: 'Cash', ONLINE: 'Online' } as const;

interface Props {
  open: boolean;
  onClose: () => void;
  /** The page shows the server's warning, so it needs the whole answer. */
  onSaved: (result: TransferSaveResult) => void;
}

/** Move money between the business cash and the business online account. The total does not change. */
export function MoveMoneyModal({ open, onClose, onSaved }: Props) {
  return (
    <Modal open={open} title="Move money" onClose={onClose}>
      <FormBody onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function FormBody({ onClose, onSaved }: Omit<Props, 'open'>) {
  const toast = useToast();
  const create = useCreateTransfer();
  const [serverError, setServerError] = useState<string | null>(null);
  // How much is in each place right now (the same figures as Reports "Right now"); only a hint.
  const summary = useReportSummary(presetRange('month'));
  const inHand = summary.data?.now.moneyInHand;

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TransferForm>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: { direction: 'ONLINE_TO_CASH', amount: '', note: '', date: nowForInput() },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const paise = rupeesToPaise(values.amount);
    if (paise === null) return;
    const { from, to } = DIRECTION_PLACES[values.direction];
    try {
      const result = await create.mutateAsync({
        from,
        to,
        amount: paise,
        ...(values.note ? { note: values.note } : {}),
        date: inputToIso(values.date),
      });
      toast.success(
        `${formatINR(result.amount)} moved from ${PLACE_LABEL[from]} to ${PLACE_LABEL[to]}`,
      );
      onSaved(result);
      onClose();
    } catch (error) {
      setServerError(applyApiErrors(error, setError, ['amount', 'note', 'date']));
    }
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <p className="rounded-2xl bg-mist p-3 text-sm text-muted">
        Use Transfer when money only changes form (for example online money for family use, and your
        own cash put into the business). Use Withdrawal or Capital added when money really leaves or
        enters the business.
      </p>

      <div className="space-y-1">
        <p className={labelClass}>Direction</p>
        <Controller
          control={control}
          name="direction"
          render={({ field }) => (
            <Segmented
              ariaLabel="Direction"
              value={field.value}
              options={DIRECTIONS}
              onChange={(value) => field.onChange(value)}
            />
          )}
        />
        <p className="text-sm text-muted tabular-nums" aria-live="polite">
          {inHand
            ? `Cash now ${formatINR(inHand.cash)} · Online now ${formatINR(inHand.online)}`
            : ' '}
        </p>
      </div>

      <MoneyInput label="Amount" autoFocus error={errors.amount?.message} {...register('amount')} />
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
          Move money
        </Button>
      </div>
    </form>
  );
}
