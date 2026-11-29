import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { errorMessage } from '../../api/errors';
import type { ExpenseCategory } from '../../api/expenses';
import { Button } from '../../components/Button';
import { EditIcon, TrashIcon } from '../../components/icons';
import { Input } from '../../components/Input';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FormError } from '../../components/ui/FormError';
import { Modal } from '../../components/ui/Modal';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../hooks/useToast';
import { applyApiErrors } from '../../utils/formErrors';
import { useDeleteExpenseCategory, useExpenseCategories, useSaveExpenseCategory } from './queries';
import { expenseCategorySchema, type ExpenseCategoryForm } from './schema';

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Add, rename and delete expense categories, in a sheet opened from the expenses page. */
export function ExpenseCategoriesSheet({ open, onClose }: Props) {
  return (
    <Modal open={open} title="Expense categories" onClose={onClose}>
      <SheetBody onClose={onClose} />
    </Modal>
  );
}

function SheetBody({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const list = useExpenseCategories();
  const remove = useDeleteExpenseCategory();
  const [editing, setEditing] = useState<ExpenseCategory | null>(null);
  const [deleting, setDeleting] = useState<ExpenseCategory | null>(null);

  return (
    <div className="space-y-4">
      {/* Keyed so the box starts empty for adding and filled for renaming. */}
      <NameForm key={editing?.id ?? 'new'} category={editing} onDone={() => setEditing(null)} />

      {list.isPending ? (
        <ListSkeleton rows={3} />
      ) : list.isError ? (
        <StateMessage
          title="Couldn't load the categories"
          message={errorMessage(list.error)}
          action={<RetryButton onClick={() => void list.refetch()} />}
        />
      ) : list.data.length === 0 ? (
        <p className="rounded-2xl border border-line bg-mist p-4 text-sm text-muted">
          No categories yet. Add one above, for example Rent, Salary or Electricity.
        </p>
      ) : (
        <ul aria-label="Expense categories" className="space-y-2">
          {list.data.map((c) => (
            <li
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-white p-3"
            >
              <div className="min-w-0">
                <p className="font-semibold break-words">{c.name}</p>
                <p className="text-sm text-muted">
                  {c.expenseCount} {c.expenseCount === 1 ? 'expense' : 'expenses'}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="secondary"
                  onClick={() => setEditing(c)}
                  aria-label={`Rename ${c.name}`}
                >
                  <EditIcon />
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setDeleting(c)}
                  aria-label={`Delete ${c.name}`}
                >
                  <TrashIcon />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete category"
        message={`Delete "${deleting?.name ?? ''}"? A category with expenses cannot be deleted.`}
        confirmLabel="Delete category"
        danger
        onConfirm={async () => {
          if (!deleting) return;
          await remove.mutateAsync(deleting.id);
          if (editing?.id === deleting.id) setEditing(null);
          toast.success(`"${deleting.name}" deleted`);
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function NameForm({ category, onDone }: { category: ExpenseCategory | null; onDone: () => void }) {
  const toast = useToast();
  const save = useSaveExpenseCategory();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ExpenseCategoryForm>({
    resolver: zodResolver(expenseCategorySchema),
    defaultValues: { name: category?.name ?? '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await save.mutateAsync({ id: category?.id, name: values.name });
      toast.success(category ? 'Category renamed' : 'Category added');
      reset({ name: '' });
      onDone();
    } catch (error) {
      setServerError(applyApiErrors(error, setError, ['name']));
    }
  });

  return (
    <form
      onSubmit={(e) => {
        // Never let this submit reach another form behind the sheet.
        e.stopPropagation();
        void onSubmit(e);
      }}
      noValidate
      className="space-y-2"
    >
      <Input
        label={category ? `Rename "${category.name}"` : 'New category'}
        maxLength={60}
        autoComplete="off"
        placeholder="For example Rent"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormError message={serverError} />
      <div className="flex gap-2">
        <Button type="submit" loading={save.isPending}>
          {category ? 'Save name' : 'Add category'}
        </Button>
        {category ? (
          <Button type="button" variant="secondary" onClick={onDone} disabled={save.isPending}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
