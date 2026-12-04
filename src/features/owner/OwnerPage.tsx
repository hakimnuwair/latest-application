import { useState } from 'react';
import { errorMessage } from '../../api/errors';
import type {
  MoneyInHandAfter,
  OwnerSaveResult,
  OwnerTransaction,
  OwnerType,
  TransferDeleteResult,
  TransferSaveResult,
} from '../../api/owner';
import { Button } from '../../components/Button';
import { PlusIcon, TrashIcon } from '../../components/icons';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataList, type Column } from '../../components/ui/DataList';
import { DateField } from '../../components/ui/DateField';
import { Notice } from '../../components/ui/Notice';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Segmented } from '../../components/ui/Segmented';
import { Select } from '../../components/ui/Select';
import { ListSkeleton, Skeleton } from '../../components/ui/Skeleton';
import { StatCard } from '../../components/ui/StatCard';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useListParams } from '../../hooks/useListParams';
import { useToast } from '../../hooks/useToast';
import { dayEndIso, dayStartIso, formatDateTime } from '../../utils/dates';
import { formatINR } from '../../utils/money';
import { MoveMoneyModal } from './MoveMoneyModal';
import { OpeningBalanceCard } from './OpeningBalanceCard';
import { OwnerTransactionModal } from './OwnerTransactionModal';
import {
  OWNER_PAGE_SIZE,
  useDeleteOwnerTransaction,
  useOwnerSummary,
  useOwnerTransactions,
} from './queries';
import { TransfersList } from './TransfersList';
import { OWNER_TYPES, TYPE_LABEL } from './schema';

const KEYS = ['view', 'type', 'from', 'to'] as const;
const VIEWS = [
  { value: 'owner', label: 'Owner money' },
  { value: 'transfers', label: 'Cash \u2194 Online' },
] as const;
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const TONE = {
  WITHDRAWAL: 'warn',
  ADVANCE_TAKEN: 'info',
  ADVANCE_RETURNED: 'good',
  CAPITAL_ADDED: 'good',
} as const;

const modeLabel = (m: OwnerTransaction['mode']) => (m === 'CASH' ? 'Cash' : 'Online');

/** The "money in hand after" text of a warning, from whatever shape the server sent. */
const inHandText = (after: MoneyInHandAfter | null): string | null => {
  if (after === null) return null;
  if (typeof after === 'number') return `Money in hand after this: ${formatINR(after)}`;
  const parts: string[] = [];
  if (after.cash !== undefined) parts.push(`cash ${formatINR(after.cash)}`);
  if (after.online !== undefined) parts.push(`online ${formatINR(after.online)}`);
  if (after.total !== undefined) parts.push(`total ${formatINR(after.total)}`);
  return parts.length > 0 ? `Money in hand after this: ${parts.join(', ')}` : null;
};

/** Money the owner takes out, advances, capital put in, cash and online transfers, and the opening balance. */
export function OwnerPage() {
  useDocumentTitle('Owner money');
  const toast = useToast();
  const { page, values, set, clear } = useListParams(KEYS);
  const type = (OWNER_TYPES as readonly string[]).includes(values.type)
    ? (values.type as OwnerType)
    : '';
  const from = YMD.test(values.from) ? values.from : '';
  const to = YMD.test(values.to) ? values.to : '';
  const filtered = type !== '' || from !== '' || to !== '';
  // "?view=transfers" shows the cash and online transfers instead of the owner transactions.
  const view = values.view === 'transfers' ? 'transfers' : 'owner';

  const summary = useOwnerSummary();
  const list = useOwnerTransactions(
    {
      page,
      limit: OWNER_PAGE_SIZE,
      ...(type ? { type } : {}),
      ...(from ? { from: dayStartIso(from) } : {}),
      ...(to ? { to: dayEndIso(to) } : {}),
    },
    view === 'owner',
  );
  const remove = useDeleteOwnerTransaction();

  const [formOpen, setFormOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleting, setDeleting] = useState<OwnerTransaction | null>(null);
  // The server's warning stays here until the owner closes it. `saved` says what was saved anyway.
  const [warning, setWarning] = useState<{
    message: string;
    after: string | null;
    saved: string;
  } | null>(null);

  const showWarning = (
    message: string | null,
    after: MoneyInHandAfter | null,
    saved: string,
  ): void => setWarning(message ? { message, after: inHandText(after), saved } : null);

  const onSaved = (result: OwnerSaveResult) =>
    showWarning(result.warning, result.moneyInHandAfter, 'The withdrawal was saved.');
  const onMoved = (result: TransferSaveResult) =>
    showWarning(result.warning, result.moneyInHandAfter, 'The transfer was saved.');
  const onTransferDeleted = (result: TransferDeleteResult) =>
    showWarning(result.warning, result.moneyInHandAfter, 'The transfer was deleted.');

  const addButton = (
    <Button onClick={() => setFormOpen(true)}>
      <PlusIcon className="mr-1.5" />
      Add owner money
    </Button>
  );
  const moveButton = (
    <Button variant="secondary" onClick={() => setMoveOpen(true)}>
      Move money
    </Button>
  );

  const deleteButton = (t: OwnerTransaction) => (
    <Button
      variant="secondary"
      onClick={() => setDeleting(t)}
      aria-label={`Delete ${TYPE_LABEL[t.type]} of ${formatINR(t.amount)}`}
    >
      <TrashIcon className="mr-1.5" />
      Delete
    </Button>
  );

  const columns: Column<OwnerTransaction>[] = [
    { header: 'Date', cell: (t) => formatDateTime(t.date) },
    { header: 'Type', cell: (t) => <Badge tone={TONE[t.type]}>{TYPE_LABEL[t.type]}</Badge> },
    { header: 'Paid by', cell: (t) => modeLabel(t.mode) },
    { header: 'Note', cell: (t) => <span className="text-muted">{t.note ?? ''}</span> },
    {
      header: 'Amount',
      align: 'right',
      cell: (t) => <span className="font-semibold">{formatINR(t.amount)}</span>,
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (t) => <div className="flex justify-end">{deleteButton(t)}</div>,
    },
  ];

  return (
    <section>
      <PageHeader
        title="Owner money"
        description="Money you take out, advances, money you put in, and moves between cash and online."
        action={
          <div className="hidden gap-2 md:flex">
            {moveButton}
            {addButton}
          </div>
        }
      />

      {warning ? (
        <Notice title={warning.message} onDismiss={() => setWarning(null)}>
          {warning.after ? <p>{warning.after}</p> : null}
          <p>{warning.saved} Check that your cash and online figures are right.</p>
        </Notice>
      ) : null}

      {summary.isPending ? (
        <Skeleton className="mb-6 h-24 w-full" />
      ) : summary.isError ? (
        <div className="mb-6">
          <StateMessage
            title="Couldn't load the totals"
            message={errorMessage(summary.error)}
            action={<RetryButton onClick={() => void summary.refetch()} />}
          />
        </div>
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Withdrawn" value={formatINR(summary.data.totalWithdrawn)} />
          <StatCard label="Advance taken" value={formatINR(summary.data.advanceTaken)} />
          <StatCard label="Advance returned" value={formatINR(summary.data.advanceReturned)} />
          <StatCard
            label="Advance to return"
            value={formatINR(summary.data.advanceOutstanding)}
            strong
            highlight={summary.data.advanceOutstanding > 0}
          />
          <StatCard label="Capital added" value={formatINR(summary.data.capitalAdded)} />
        </div>
      )}

      <OpeningBalanceCard />

      <div className="mb-4">
        <Segmented
          ariaLabel="Show"
          value={view}
          options={VIEWS}
          // The type filter belongs to the owner transactions only, so it is cleared when the view changes.
          onChange={(value) => set({ view: value === 'owner' ? '' : value, type: '' }, true)}
        />
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {view === 'owner' ? (
          <Select
            label="Type"
            hideLabel
            value={type}
            onChange={(e) => set({ type: e.target.value }, true)}
          >
            <option value="">All types</option>
            {OWNER_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABEL[t]}
              </option>
            ))}
          </Select>
        ) : null}
        <DateField
          label="From"
          value={from}
          onChange={(e) => set({ from: e.target.value }, true)}
        />
        <DateField label="To" value={to} onChange={(e) => set({ to: e.target.value }, true)} />
      </div>

      {view === 'transfers' ? (
        <TransfersList
          page={page}
          from={from}
          to={to}
          filtered={from !== '' || to !== ''}
          onPage={(p) => set({ page: p > 1 ? String(p) : '' })}
          // Only the dates; "clear" would also leave the transfers view.
          onClear={() => set({ from: '', to: '' }, true)}
          onAdd={() => setMoveOpen(true)}
          onDeleted={onTransferDeleted}
        />
      ) : null}

      {view === 'owner' ? (
        <p className="mb-3 min-h-5 text-sm text-muted" aria-live="polite">
          {list.data
            ? `${list.data.meta.total} ${list.data.meta.total === 1 ? 'transaction' : 'transactions'}`
            : ''}
        </p>
      ) : null}

      {view !== 'owner' ? null : list.isPending ? (
        <ListSkeleton />
      ) : list.isError ? (
        <StateMessage
          title="Couldn't load the transactions"
          message={errorMessage(list.error)}
          action={<RetryButton onClick={() => void list.refetch()} />}
        />
      ) : list.data.items.length === 0 ? (
        page > 1 ? (
          <StateMessage
            title="That page is empty"
            action={<Button onClick={() => set({ page: '' })}>Back to page 1</Button>}
          />
        ) : filtered ? (
          <StateMessage
            title="No transactions match"
            message="Try another type or a wider date range."
            action={<Button onClick={clear}>Clear filters</Button>}
          />
        ) : (
          <StateMessage
            title="Nothing recorded yet"
            message="Add a withdrawal, an advance or capital when it happens."
            action={<Button onClick={() => setFormOpen(true)}>Add owner money</Button>}
          />
        )
      ) : (
        <div className={list.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
          <DataList
            label="Owner transactions"
            items={list.data.items}
            getKey={(t) => t.id}
            columns={columns}
            renderCard={(t) => (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <Badge tone={TONE[t.type]}>{TYPE_LABEL[t.type]}</Badge>
                  <p className="font-semibold tabular-nums">{formatINR(t.amount)}</p>
                </div>
                <p className="text-sm text-muted">
                  {formatDateTime(t.date)} · {modeLabel(t.mode)}
                </p>
                {t.note ? <p className="text-sm break-words">{t.note}</p> : null}
                {deleteButton(t)}
              </div>
            )}
          />
          <Pagination
            page={list.data.meta.page}
            totalPages={list.data.meta.totalPages}
            onChange={(p) => set({ page: p > 1 ? String(p) : '' })}
          />
        </div>
      )}

      <div className="sticky bottom-20 z-10 mt-6 flex gap-2 md:hidden">
        <Button
          className="flex-1 shadow-lg"
          variant="secondary"
          onClick={() => setMoveOpen(true)}
        >
          Move money
        </Button>
        <Button className="flex-1 shadow-lg" onClick={() => setFormOpen(true)}>
          Add owner money
        </Button>
      </div>

      <OwnerTransactionModal
        open={formOpen}
        advanceOutstanding={summary.data?.advanceOutstanding}
        onClose={() => setFormOpen(false)}
        onSaved={onSaved}
      />
      <MoveMoneyModal open={moveOpen} onClose={() => setMoveOpen(false)} onSaved={onMoved} />
      <ConfirmDialog
        open={deleting !== null}
        title="Delete transaction"
        message={
          deleting
            ? `Delete this ${TYPE_LABEL[deleting.type].toLowerCase()} of ${formatINR(deleting.amount)}? Your money in hand and advance figures change.`
            : ''
        }
        confirmLabel="Delete transaction"
        danger
        onConfirm={async () => {
          if (!deleting) return;
          await remove.mutateAsync(deleting.id);
          toast.success('Transaction deleted');
        }}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}
