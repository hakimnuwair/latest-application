import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { errorMessage, isNotFound } from '../../api/errors';
import { categoryNameOf, type ExpensePayment } from '../../api/expenses';
import { Button } from '../../components/Button';
import { EditIcon, PlusIcon, TrashIcon } from '../../components/icons';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataList, type Column } from '../../components/ui/DataList';
import { PageHeader } from '../../components/ui/PageHeader';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatCard } from '../../components/ui/StatCard';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useToast } from '../../hooks/useToast';
import { formatDateTime } from '../../utils/dates';
import { formatINR } from '../../utils/money';
import { ExpenseFormModal } from './ExpenseFormModal';
import { ExpensePaymentModal } from './ExpensePaymentModal';
import { ExpenseStatusBadge } from './ExpenseStatusBadge';
import { useDeleteExpense, useExpense, useExpenseCategories } from './queries';

const back = (
  <Link to="/admin/expenses" className="text-sm text-muted hover:text-ink">
    All expenses
  </Link>
);

/** One expense and its payments, exactly as the server calculated them. */
export function ExpenseDetailPage() {
  useDocumentTitle('Expense');
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const expense = useExpense(id);
  const categories = useExpenseCategories();
  const remove = useDeleteExpense();
  const names = useMemo(
    () => new Map((categories.data ?? []).map((c) => [c.id, c.name] as const)),
    [categories.data],
  );

  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  // True when the payment form was opened with "Pay in full" (amount already filled).
  const [payFull, setPayFull] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (expense.isPending) {
    return (
      <section>
        <PageHeader title="Expense" back={back} />
        <Skeleton className="h-40 w-full" />
      </section>
    );
  }
  if (expense.isError) {
    return (
      <section>
        <PageHeader title="Expense" back={back} />
        {isNotFound(expense.error) ? (
          <StateMessage
            title="Expense not found"
            message="It may have been deleted, or the link is wrong."
            action={
              <Link to="/admin/expenses">
                <Button>Back to expenses</Button>
              </Link>
            }
          />
        ) : (
          <StateMessage
            title="Couldn't load this expense"
            message={errorMessage(expense.error)}
            action={<RetryButton onClick={() => void expense.refetch()} />}
          />
        )}
      </section>
    );
  }

  const e = expense.data;
  const fullyPaid = e.unpaid <= 0;

  const columns: Column<ExpensePayment>[] = [
    { header: 'Date', cell: (p) => formatDateTime(p.paidAt) },
    {
      header: 'Paid by',
      cell: (p) => <Badge tone="info">{p.mode === 'CASH' ? 'Cash' : 'Online'}</Badge>,
    },
    { header: 'Note', cell: (p) => <span className="text-muted">{p.note ?? ''}</span> },
    {
      header: 'Amount',
      align: 'right',
      cell: (p) => <span className="font-semibold">{formatINR(p.amount)}</span>,
    },
  ];

  const openPayment = (full: boolean) => {
    setPayFull(full);
    setPayOpen(true);
  };

  const addPayment = (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => openPayment(false)} disabled={fullyPaid}>
        <PlusIcon className="mr-1.5" />
        Add payment
      </Button>
      <Button onClick={() => openPayment(true)} disabled={fullyPaid}>
        Pay in full
      </Button>
    </div>
  );

  return (
    <section>
      <PageHeader
        title={e.title}
        description={`${categoryNameOf(e, names)} · ${formatDateTime(e.spentAt)}`}
        back={back}
        action={<div className="hidden md:block">{addPayment}</div>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total" value={formatINR(e.amount)} strong />
        <StatCard label="Paid" value={formatINR(e.paid)} />
        <StatCard
          label="Still unpaid"
          value={formatINR(e.unpaid)}
          tone={e.unpaid > 0 ? 'bad' : undefined}
        />
        <div className="rounded-2xl border border-line bg-white p-3.5">
          <p className="text-sm text-muted">Status</p>
          <p className="mt-1">
            <ExpenseStatusBadge status={e.status} />
          </p>
        </div>
      </div>

      <dl className="mb-4 space-y-1 text-base">
        <div className="flex gap-2">
          <dt className="text-muted">Paid to:</dt>
          <dd className="font-medium break-words">{e.payeeName ?? 'Not recorded'}</dd>
        </div>
        {e.note ? (
          <div className="flex gap-2">
            <dt className="text-muted">Note:</dt>
            <dd className="break-words whitespace-pre-line">{e.note}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mb-6 flex gap-2">
        <Button variant="secondary" onClick={() => setEditOpen(true)}>
          <EditIcon className="mr-1.5" />
          Edit
        </Button>
        <Button variant="secondary" onClick={() => setDeleting(true)}>
          <TrashIcon className="mr-1.5" />
          Delete
        </Button>
      </div>

      <h2 className="mb-2 font-display text-xl">Payments</h2>
      {e.payments.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-4 text-sm text-muted">
          Nothing paid yet. Add a payment when you pay this expense, in full or in parts.
        </p>
      ) : (
        <DataList
          label="Payments"
          items={e.payments}
          getKey={(p) => p.id}
          columns={columns}
          renderCard={(p) => (
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold tabular-nums">{formatINR(p.amount)}</p>
                <Badge tone="info">{p.mode === 'CASH' ? 'Cash' : 'Online'}</Badge>
              </div>
              <p className="text-sm text-muted">{formatDateTime(p.paidAt)}</p>
              {p.note ? <p className="text-sm break-words">{p.note}</p> : null}
            </div>
          )}
        />
      )}

      <div className="sticky bottom-20 z-10 mt-6 md:hidden">
        {fullyPaid ? (
          <Button className="w-full shadow-lg" disabled>
            Paid in full
          </Button>
        ) : (
          <div className="flex gap-2 rounded-2xl bg-white/90 p-2 shadow-lg">
            <Button className="flex-1" variant="secondary" onClick={() => openPayment(false)}>
              Add payment
            </Button>
            <Button className="flex-1" onClick={() => openPayment(true)}>
              Pay in full
            </Button>
          </div>
        )}
      </div>

      <ExpenseFormModal open={editOpen} expense={e} onClose={() => setEditOpen(false)} />
      <ExpensePaymentModal
        open={payOpen}
        expenseId={e.id}
        unpaid={e.unpaid}
        prefillFull={payFull}
        onClose={() => setPayOpen(false)}
      />
      <ConfirmDialog
        open={deleting}
        title="Delete expense"
        message={`Delete "${e.title}"? It is removed from the list and from your profit figures.`}
        confirmLabel="Delete expense"
        danger
        onConfirm={async () => {
          await remove.mutateAsync(e.id);
          toast.success('Expense deleted');
          navigate('/admin/expenses', { replace: true });
        }}
        onClose={() => setDeleting(false)}
      />
    </section>
  );
}
