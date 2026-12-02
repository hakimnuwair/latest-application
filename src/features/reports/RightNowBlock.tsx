import type { ReportSummary } from '../../api/reports';
import { StatCard } from '../../components/ui/StatCard';
import { formatINR } from '../../utils/money';

/** Where the shop stands today. These figures ignore the chosen days. */
export function RightNowBlock({ now }: { now: ReportSummary['now'] }) {
  return (
    <section aria-labelledby="right-now-title" className="mb-6">
      <h2 id="right-now-title" className="font-display text-xl">
        Right now
      </h2>
      <p className="mt-1 mb-3 text-sm text-muted">
        As of today. Not limited to the period you picked.
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          className="col-span-2 rounded-2xl border border-oud/30 bg-oud-soft p-3.5 lg:col-span-1"
        >
          <p className="text-sm text-muted">Money in hand</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">
            {formatINR(now.moneyInHand.total)}
          </p>
          <p className="mt-1 text-sm text-muted tabular-nums">
            Cash {formatINR(now.moneyInHand.cash)} · Online {formatINR(now.moneyInHand.online)}
          </p>
        </div>
        <StatCard label="Stock value" value={formatINR(now.stockValue)} />
        <StatCard label="To collect from customers" value={formatINR(now.toCollect)} />
        <StatCard label="To pay suppliers" value={formatINR(now.toPay)} />
        <StatCard label="Advance to return" value={formatINR(now.advanceOutstanding)} />
      </div>
    </section>
  );
}
