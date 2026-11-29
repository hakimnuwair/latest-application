import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { errorMessage } from '../../api/errors';
import type { OpeningBalance } from '../../api/owner';
import { Button } from '../../components/Button';
import { RetryButton } from '../../components/StateMessage';
import { FormError } from '../../components/ui/FormError';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/dates';
import { applyApiErrors } from '../../utils/formErrors';
import { formatINR, paiseToRupeesText, rupeesToPaise } from '../../utils/money';
import { useOpeningBalance, useSaveOpeningBalance } from './queries';
import { openingBalanceSchema, type OpeningBalanceForm } from './schema';

/** The cash and online money the shop already had on the day it started using the app. */
export function OpeningBalanceCard() {
  const opening = useOpeningBalance();
  return (
    <section
      aria-labelledby="opening-balance-title"
      className="mb-6 rounded-2xl border border-line bg-white p-4"
    >
      <h2 id="opening-balance-title" className="font-display text-xl">
        Opening balance
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted">
        Money you already had on the day you started using this app. Set once.
      </p>
      {opening.isPending ? (
        <Skeleton className="h-28 w-full" />
      ) : opening.isError ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-red-800">
            {errorMessage(opening.error)}
          </p>
          <RetryButton onClick={() => void opening.refetch()} />
        </div>
      ) : (
        // Keyed by the saved numbers, so the form starts fresh (and unchanged) after every save.
        <OpeningForm key={`${opening.data.cash}-${opening.data.online}`} data={opening.data} />
      )}
    </section>
  );
}

function OpeningForm({ data }: { data: OpeningBalance }) {
  const toast = useToast();
  const save = useSaveOpeningBalance();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<OpeningBalanceForm>({
    resolver: zodResolver(openingBalanceSchema),
    defaultValues: {
      cash: paiseToRupeesText(data.cash),
      online: paiseToRupeesText(data.online),
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const cash = rupeesToPaise(values.cash);
    const online = rupeesToPaise(values.online);
    if (cash === null || online === null) return;
    try {
      await save.mutateAsync({ cash, online });
      toast.success('Opening balance saved');
    } catch (error) {
      setServerError(applyApiErrors(error, setError, ['cash', 'online']));
    }
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput label="Cash" error={errors.cash?.message} {...register('cash')} />
        <MoneyInput
          label="Online (bank, UPI)"
          error={errors.online?.message}
          {...register('online')}
        />
      </div>
      <p className="text-sm text-muted">
        Total {formatINR(data.total)}
        {data.updatedAt ? ` · last saved ${formatDateTime(data.updatedAt)}` : ' · not set yet'}
      </p>
      <FormError message={serverError} />
      <div className="flex sm:justify-end">
        <Button
          type="submit"
          loading={save.isPending}
          disabled={!isDirty}
          className="w-full sm:w-auto"
        >
          Save opening balance
        </Button>
      </div>
    </form>
  );
}
