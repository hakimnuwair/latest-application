import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/errors';
import { personAmount, type OutstandingPerson } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { DataList, type Column } from '../../components/ui/DataList';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatINR } from '../../utils/money';
import { useOutstandingReport } from './queries';

/** Who owes you and whom you owe. Each name opens that person's ledger. */
export function OutstandingReport() {
  const report = useOutstandingReport();

  if (report.isPending) return <Skeleton className="h-40 w-full" />;
  if (report.isError) {
    return (
      <StateMessage
        title="Couldn't load the balances"
        message={errorMessage(report.error)}
        action={<RetryButton onClick={() => void report.refetch()} />}
      />
    );
  }
  const { toCollect, toPay } = report.data;
  return (
    <div className="space-y-8">
      <PeopleList
        title="To collect from customers"
        total={toCollect.total}
        people={toCollect.customers}
        base="/admin/customers"
        empty="No customer owes you anything."
      />
      <PeopleList
        title="To pay suppliers"
        total={toPay.total}
        people={toPay.suppliers}
        base="/admin/suppliers"
        empty="You don't owe any supplier."
      />
    </div>
  );
}

interface ListProps {
  title: string;
  total: number;
  people: OutstandingPerson[];
  base: string;
  empty: string;
}

function PeopleList({ title, total, people, base, empty }: ListProps) {
  const columns: Column<OutstandingPerson>[] = [
    {
      header: 'Name',
      cell: (p) => (
        <Link to={`${base}/${p.id}`} className="font-semibold hover:text-oud hover:underline">
          {p.name}
        </Link>
      ),
    },
    { header: 'Phone', cell: (p) => p.phone ?? <span className="text-muted">-</span> },
    {
      header: 'Balance',
      align: 'right',
      cell: (p) => <span className="font-semibold">{formatINR(personAmount(p))}</span>,
    },
  ];
  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl">{title}</h2>
        <p className="text-lg font-semibold tabular-nums">{formatINR(total)}</p>
      </div>
      {people.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-4 text-sm text-muted">{empty}</p>
      ) : (
        <DataList
          label={title}
          items={people}
          getKey={(p) => p.id}
          columns={columns}
          renderCard={(p) => (
            <Link to={`${base}/${p.id}`} className="-m-1 block space-y-1 rounded-lg p-1">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold break-words">{p.name}</p>
                <p className="font-semibold tabular-nums">{formatINR(personAmount(p))}</p>
              </div>
              {p.phone ? <p className="text-sm text-muted">{p.phone}</p> : null}
            </Link>
          )}
        />
      )}
    </section>
  );
}
