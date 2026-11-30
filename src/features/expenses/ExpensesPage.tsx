import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/errors';
import { categoryNameOf, type Expense, type ExpenseTotals } from '../../api/expenses';
import { Button } from '../../components/Button';
import { PlusIcon, TagIcon } from '../../components/icons';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { DataList, type Column } from '../../components/ui/DataList';
import { DateField } from '../../components/ui/DateField';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { SearchBox } from '../../components/ui/SearchBox';
import { Select } from '../../components/ui/Select';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useListParams, useSearchInput } from '../../hooks/useListParams';
import { dayEndIso, dayStartIso, formatDateTime } from '../../utils/dates';
import { formatINR } from '../../utils/money';
import { ExpenseCategoriesSheet } from './ExpenseCategoriesSheet';
import { ExpenseFormModal } from './ExpenseFormModal';
import { ExpenseStatusBadge } from './ExpenseStatusBadge';
import { EXPENSES_PAGE_SIZE, useExpenseCategories, useExpenses } from './queries';

const KEYS = ['search', 'categoryId', 'from', 'to', 'add'] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Running costs, newest first, with totals for everything the filters match. */
export function ExpensesPage() {
  useDocumentTitle('Expenses');
  const { page, values, set, clear } = useListParams(KEYS);
  const search = useSearchInput(values.search, (value) => set({ search: value }, true));
  const categoryId = UUID.test(values.categoryId) ? values.categoryId : '';
  const from = YMD.test(values.from) ? values.from : '';
  const to = YMD.test(values.to) ? values.to : '';
  const filtered = values.search !== '' || categoryId !== '' || from !== '' || to !== '';

  const categories = useExpenseCategories();
  const names = useMemo(
    () => new Map((categories.data ?? []).map((c) => [c.id, c.name] as const)),
    [categories.data],
  );
  const list = useExpenses({
    page,
    limit: EXPENSES_PAGE_SIZE,
    ...(values.search ? { search: values.search } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(from ? { from: dayStartIso(from) } : {}),
    ...(to ? { to: dayEndIso(to) } : {}),
  });

  // "?add=1" opens the add form (the dashboard's Add expense button links to it).
  const formOpen = values.add === '1';
  const openForm = () => set({ add: '1' }, true);
  const closeForm = () => set({ add: '' }, true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const owed = (e: Expense) =>
    e.unpaid > 0 ? (
      <span className="font-semibold text-red-700 tabular-nums">{formatINR(e.unpaid)}</span>
    ) : (
      <span className="text-muted">Nothing</span>
    );

  const columns: Column<Expense>[] = [
    {
      header: 'Expense',
      cell: (e) => (
        <Link
          to={`/admin/expenses/${e.id}`}
          className="font-semibold hover:text-oud hover:underline"
        >
          {e.title}
        </Link>
      ),
    },
    { header: 'Category', cell: (e) => categoryNameOf(e, names) },
    {
      header: 'Paid to',
      cell: (e) => e.payeeName ?? <span className="text-muted">-</span>,
    },
    { header: 'Date', cell: (e) => formatDateTime(e.spentAt) },
    { header: 'Amount', align: 'right', cell: (e) => formatINR(e.amount) },
    { header: 'Still unpaid', align: 'right', cell: owed },
    { header: 'Status', cell: (e) => <ExpenseStatusBadge status={e.status} /> },
  ];

  return (
    <section>
      <PageHeader
        title="Expenses"
        description="Rent, salary, electricity and other running costs."
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>
              <TagIcon className="mr-1.5" />
              Categories
            </Button>
            <Button onClick={openForm}>
              <PlusIcon className="mr-1.5" />
              Add expense
            </Button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <SearchBox
            id="expense-search"
            label="Search expenses by title"
            placeholder="Search by title"
            value={search.text}
            onChange={search.onChange}
            onSubmit={search.submit}
          />
        </div>
        <Select
          label="Category"
          hideLabel
          value={categoryId}
          onChange={(e) => set({ categoryId: e.target.value }, true)}
        >
          <option value="">All categories</option>
          {(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <DateField
          label="From"
          value={from}
          onChange={(e) => set({ from: e.target.value }, true)}
        />
        <DateField label="To" value={to} onChange={(e) => set({ to: e.target.value }, true)} />
      </div>

      {list.data ? <TotalsBar totals={list.data.totals} dimmed={list.isPlaceholderData} /> : null}

      <p className="mb-3 min-h-5 text-sm text-muted" aria-live="polite">
        {list.data
          ? `${list.data.meta.total} ${list.data.meta.total === 1 ? 'expense' : 'expenses'}`
          : ''}
      </p>

      {list.isPending ? (
        <ListSkeleton />
      ) : list.isError ? (
        <StateMessage
          title="Couldn't load the expenses"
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
            title="No expenses match"
            message="Try other words, another category or a wider date range."
            action={<Button onClick={clear}>Clear filters</Button>}
          />
        ) : (
          <StateMessage
            title="No expenses yet"
            message="Add your first expense, for example this month's rent."
            action={<Button onClick={openForm}>Add expense</Button>}
          />
        )
      ) : (
        <div className={list.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
          <DataList
            label="Expenses"
            items={list.data.items}
            getKey={(e) => e.id}
            columns={columns}
            renderCard={(e) => (
              <Link to={`/admin/expenses/${e.id}`} className="-m-1 block space-y-1 rounded-lg p-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold break-words">{e.title}</p>
                  <p className="font-semibold tabular-nums">{formatINR(e.amount)}</p>
                </div>
                <p className="text-sm text-muted">
                  {categoryNameOf(e, names)}
                  {e.payeeName ? ` · ${e.payeeName}` : ''} · {formatDateTime(e.spentAt)}
                </p>
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <ExpenseStatusBadge status={e.status} />
                  {e.unpaid > 0 ? <span>Still unpaid {owed(e)}</span> : null}
                </p>
              </Link>
            )}
          />
          <Pagination
            page={list.data.meta.page}
            totalPages={list.data.meta.totalPages}
            onChange={(p) => set({ page: p > 1 ? String(p) : '' })}
          />
        </div>
      )}

      <ExpenseFormModal open={formOpen} expense={null} onClose={closeForm} />
      <ExpenseCategoriesSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </section>
  );
}

/** Grand total and per-category totals for ALL matching expenses (from the server, not the page). */
function TotalsBar({ totals, dimmed }: { totals: ExpenseTotals; dimmed: boolean }) {
  return (
    <div
      className={`mb-4 rounded-2xl border border-line bg-white p-4 ${dimmed ? 'opacity-60' : ''}`}
      aria-label="Totals for the expenses that match"
    >
      <p className="text-sm text-muted">
        Total spent ({totals.count} {totals.count === 1 ? 'expense' : 'expenses'})
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{formatINR(totals.grandTotal)}</p>
      {totals.byCategory.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Total by category">
          {totals.byCategory.map((c) => (
            <li
              key={c.categoryId}
              className="rounded-full bg-plinth px-3 py-1 text-sm break-words tabular-nums"
            >
              <span className="text-muted">{c.categoryName}</span>{' '}
              <span className="font-semibold">{formatINR(c.total)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
