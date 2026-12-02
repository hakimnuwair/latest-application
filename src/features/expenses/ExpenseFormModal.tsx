import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { Expense, ExpenseChanges, NewExpense } from '../../api/expenses';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { DateTimeField } from '../../components/ui/DateField';
import { FormError } from '../../components/ui/FormError';
import { Modal } from '../../components/ui/Modal';
import { MoneyInput } from '../../components/ui/MoneyInput';
import { labelClass } from '../../components/ui/fieldStyles';
import { Segmented } from '../../components/ui/Segmented';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { Toggle } from '../../components/ui/Toggle';
import { useToast } from '../../hooks/useToast';
import { inputToIso, isoToInput, nowForInput } from '../../utils/dates';
import { applyApiErrors } from '../../utils/formErrors';
import { paiseToRupeesText, rupeesToPaise } from '../../utils/money';
import { useExpenseCategories, useSaveExpense } from './queries';
import { expenseFormSchema, type ExpenseForm } from './schema';

interface Props {
  open: boolean;
  /** The expense being edited, or null to add a new one. */
  expense: Expense | null;
  onClose: () => void;
  /** Called with the saved expense's id (a screen can use it to open the new expense). */
  onSaved?: (id: string) => void;
}

/** Add or edit an expense. Payments are added on the expense's own page. */
export function ExpenseFormModal({ open, expense, onClose, onSaved }: Props) {
  return (
    <Modal open={open} title={expense ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <ExpenseFormBody expense={expense} onClose={onClose} onSaved={onSaved} />
    </Modal>
  );
}

function ExpenseFormBody({ expense, onClose, onSaved }: Omit<Props, 'open'>) {
  const toast = useToast();
  const save = useSaveExpense();
  const categories = useExpenseCategories();
  const [serverError, setServerError] = useState<string | null>(null);

  const initialAt = expense ? isoToInput(expense.spentAt) : nowForInput();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<ExpenseForm>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      title: expense?.title ?? '',
      categoryId: expense?.categoryId ?? '',
      amount: expense ? paiseToRupeesText(expense.amount) : '',
      payeeName: expense?.payeeName ?? '',
      note: expense?.note ?? '',
      spentAt: initialAt,
      paidNow: false,
      payMode: 'CASH',
    },
  });
  const paidNow = useWatch({ control, name: 'paidNow' });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const paise = rupeesToPaise(values.amount);
    if (paise === null) return;
    try {
      if (expense) {
        // Send only what changed, so an untouched date keeps its exact seconds.
        const changes: ExpenseChanges = {};
        if (values.title !== expense.title) changes.title = values.title;
        if (values.categoryId !== expense.categoryId) changes.categoryId = values.categoryId;
        if (paise !== expense.amount) changes.amount = paise;
        if (values.payeeName !== (expense.payeeName ?? '')) changes.payeeName = values.payeeName;
        if (values.note !== (expense.note ?? '')) changes.note = values.note;
        if (values.spentAt !== initialAt) changes.spentAt = inputToIso(values.spentAt);
        const saved = await save.mutateAsync({ id: expense.id, changes });
        toast.success('Expense updated');
        onSaved?.(saved.id);
      } else {
        const create: NewExpense = {
          title: values.title,
          categoryId: values.categoryId,
          amount: paise,
          ...(values.payeeName ? { payeeName: values.payeeName } : {}),
          ...(values.note ? { note: values.note } : {}),
          spentAt: inputToIso(values.spentAt),
          // Paid on the date entered above, in the same save.
          ...(values.paidNow
            ? { payNow: { mode: values.payMode, paidAt: inputToIso(values.spentAt) } }
            : {}),
        };
        const saved = await save.mutateAsync({ create });
        toast.success(values.paidNow ? 'Expense added and paid' : 'Expense added');
        onSaved?.(saved.id);
      }
      onClose();
    } catch (error) {
      setServerError(
        applyApiErrors(error, setError, [
          'title',
          'categoryId',
          'amount',
          'payeeName',
          'note',
          'spentAt',
        ]),
      );
    }
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-4">
      <Input
        label="Title"
        autoFocus
        maxLength={120}
        autoComplete="off"
        placeholder="For example Shop rent"
        error={errors.title?.message}
        {...register('title')}
      />
      <Select
        label="Category"
        error={errors.categoryId?.message}
        hint={
          categories.isError
            ? 'Could not load the categories. Close this and try again.'
            : categories.data?.length === 0
              ? 'No categories yet. Close this, tap Categories, and add one first.'
              : undefined
        }
        {...register('categoryId')}
      >
        <option value="">Choose a category</option>
        {(categories.data ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <MoneyInput
        label="Amount"
        error={errors.amount?.message}
        hint={expense ? 'It cannot be less than what is already paid.' : undefined}
        {...register('amount')}
      />
      <Input
        label="Paid to (optional)"
        maxLength={120}
        autoComplete="off"
        placeholder="For example Ramesh"
        error={errors.payeeName?.message}
        {...register('payeeName')}
      />
      <DateTimeField
        label="Date and time"
        error={errors.spentAt?.message}
        {...register('spentAt')}
      />
      {expense ? null : (
        <div className="space-y-3 rounded-2xl border border-line p-3">
          <Toggle
            label="Paid now"
            hint="Turn on if you have already paid this in full. Leave off to pay later."
            {...register('paidNow')}
          />
          {paidNow ? (
            <div className="space-y-1">
              <p className={labelClass}>Paid by</p>
              <Controller
                control={control}
                name="payMode"
                render={({ field }) => (
                  <Segmented
                    ariaLabel="Paid by"
                    value={field.value}
                    options={[
                      { value: 'CASH', label: 'Cash' },
                      { value: 'ONLINE', label: 'Online' },
                    ]}
                    onChange={(value) => field.onChange(value)}
                  />
                )}
              />
            </div>
          ) : null}
        </div>
      )}
      <Textarea
        label="Note (optional)"
        rows={2}
        maxLength={500}
        error={errors.note?.message}
        {...register('note')}
      />

      <FormError message={serverError} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending} disabled={expense !== null && !isDirty}>
          {expense ? 'Save changes' : 'Add expense'}
        </Button>
      </div>
    </form>
  );
}
