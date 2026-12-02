import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';

interface Props {
  label: string;
  /** Where the card goes when tapped. */
  to: string;
  /** The number, as text from the server's figures. Undefined while loading or after an error. */
  value: string | undefined;
  /** A smaller line under the number. */
  sub?: string | undefined;
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  strong?: boolean;
}

/** One number on the dashboard. It loads and fails on its own, so one bad call never blanks the page. */
export function DashboardCard({ label, to, value, sub, query, strong }: Props) {
  const box = 'rounded-2xl border border-line bg-white p-4';
  if (query.isError) {
    return (
      <div className={box}>
        <p className="text-sm text-muted">{label}</p>
        <p role="alert" className="mt-1 text-sm text-red-800">
          Couldn&rsquo;t load this.
        </p>
        <Button variant="secondary" className="mt-2" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return (
    <Link
      to={to}
      className={`${box} block transition hover:border-oud/40 hover:bg-oud-soft`}
      aria-busy={query.isPending}
    >
      <p className="text-sm text-muted">{label}</p>
      {query.isPending || value === undefined ? (
        <span className="mt-2 block h-7 w-24 animate-pulse rounded bg-plinth" aria-hidden="true" />
      ) : (
        <p
          className={`mt-1 font-semibold tabular-nums ${strong ? 'text-2xl' : 'text-xl'}`}
        >
          {value}
        </p>
      )}
      {sub ? <p className="mt-1 text-sm text-muted tabular-nums">{sub}</p> : null}
    </Link>
  );
}
