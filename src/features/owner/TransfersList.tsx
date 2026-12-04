import { useState } from 'react';
import { errorMessage } from '../../api/errors';
import type { MoneyTransfer, TransferDeleteResult } from '../../api/owner';
import { Button } from '../../components/Button';
import { TrashIcon } from '../../components/icons';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { Badge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataList, type Column } from '../../components/ui/DataList';
import { Pagination } from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../hooks/useToast';
import { dayEndIso, dayStartIso, formatDateTime } from '../../utils/dates';
import { formatINR } from '../../utils/money';
import { OWNER_PAGE_SIZE, useDeleteTransfer, useTransfers } from './queries';

const PLACE = { CASH: 'Cash', ONLINE: 'Online' } as const;
const direction = (t: MoneyTransfer) => `${PLACE[t.from]} \u2192 ${PLACE[t.to]}`;

interface Props {
  page: number;
  /** "YYYY-MM-DD" or ''. */
  from: string;
  to: string;
  filtered: boolean;
  onPage: (page: number) => void;
  onClear: () => void;
  onAdd: () => void;
  /** Called with the server's answer when a deletion leaves cash or online below zero. */
  onDeleted: (result: TransferDeleteResult) => void;
}

/** The cash and online transfers, newest first, with delete. The filters live on the page above. */
export function TransfersList({ page, from, to, filtered, onPage, onClear, onAdd, onDeleted }: Props) {
  const toast = useToast();
  const list = useTransfers({
    page,
    limit: OWNER_PAGE_SIZE,
    ...(from ? { from: dayStartIso(from) } : {}),
    ...(to ? { to: dayEndIso(to) } : {}),
  });
  const remove = useDeleteTransfer();
  const [deleting, setDeleting] = useState<MoneyTransfer | null>(null);

  const deleteButton = (t: MoneyTransfer) => (
    <Button
      variant="secondary"
      onClick={() => setDeleting(t)}
      aria-label={`Delete the move of ${formatINR(t.amount)}, ${direction(t)}`}
    >
      <TrashIcon className="mr-1.5" />
      Delete
    </Button>
  );

  const columns: Column<MoneyTransfer>[] = [
    { header: 'Date', cell: (t) => formatDateTime(t.date) },
    { header: 'Moved', cell: (t) => <Badge tone="info">{direction(t)}</Badge> },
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
    <>
      <p className="mb-3 min-h-5 text-sm text-muted" aria-live="polite">
        {list.data
          ? `${list.data.meta.total} ${list.data.meta.total === 1 ? 'transfer' : 'transfers'}`
          : ''}
      </p>

      {list.isPending ? (
        <ListSkeleton />
      ) : list.isError ? (
        <StateMessage
          title="Couldn't load the transfers"
          message={errorMessage(list.error)}
          action={<RetryButton onClick={() => void list.refetch()} />}
        />
      ) : list.data.items.length === 0 ? (
        page > 1 ? (
          <StateMessage
            title="That page is empty"
            action={<Button onClick={() => onPage(1)}>Back to page 1</Button>}
          />
        ) : filtered ? (
          <StateMessage
            title="No transfers match"
            message="Try a wider date range."
            action={<Button onClick={onClear}>Clear filters</Button>}
          />
        ) : (
          <StateMessage
            title="No transfers yet"
            message="When money only changes form between cash and online, record it here."
            action={<Button onClick={onAdd}>Move money</Button>}
          />
        )
      ) : (
        <div className={list.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
          <DataList
            label="Cash and online transfers"
            items={list.data.items}
            getKey={(t) => t.id}
            columns={columns}
            renderCard={(t) => (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <Badge tone="info">{direction(t)}</Badge>
                  <p className="font-semibold tabular-nums">{formatINR(t.amount)}</p>
                </div>
                <p className="text-sm text-muted">{formatDateTime(t.date)}</p>
                {t.note ? <p className="text-sm break-words">{t.note}</p> : null}
                {deleteButton(t)}
              </div>
            )}
          />
          <Pagination
            page={list.data.meta.page}
            totalPages={list.data.meta.totalPages}
            onChange={(p) => onPage(p)}
          />
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete transfer"
        message={
          deleting
            ? `Delete this move of ${formatINR(deleting.amount)} (${direction(deleting)})? Your cash and online figures go back as they were. The total stays the same.`
            : ''
        }
        confirmLabel="Delete transfer"
        danger
        onConfirm={async () => {
          if (!deleting) return;
          const result = await remove.mutateAsync(deleting.id);
          toast.success('Transfer deleted');
          onDeleted(result);
        }}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
