import type { ReportSummary } from '../../api/reports';
import { StatCard } from '../../components/ui/StatCard';
import { formatINR } from '../../utils/money';

/** Sales, profit and expenses for the chosen days, exactly as the server added them up. */
export function SummaryCards({ summary }: { summary: ReportSummary }) {
  const s = summary;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={`Sales (${s.sales.count} ${s.sales.count === 1 ? 'sale' : 'sales'})`}
          value={formatINR(s.sales.total)}
          strong
        />
        <StatCard label="Gross profit" value={formatINR(s.grossProfit)} strong />
        <StatCard label="Expenses" value={formatINR(s.expenses.total)} strong />
        <StatCard
          label="Net profit"
          value={formatINR(s.netProfit)}
          strong
          highlight
          tone={s.netProfit < 0 ? 'bad' : undefined}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Sold for cash" value={formatINR(s.sales.cash)} />
        <StatCard label="Sold online" value={formatINR(s.sales.online)} />
        <StatCard label="Sold on credit" value={formatINR(s.sales.credit)} />
        <StatCard label="Cost of goods sold" value={formatINR(s.cogs)} />
        <StatCard label="You withdrew" value={formatINR(s.owner.totalWithdrawn)} />
        <StatCard
          label="Profit kept in the shop"
          value={formatINR(s.owner.retainedProfit)}
          tone={s.owner.retainedProfit < 0 ? 'bad' : undefined}
        />
      </div>

      {s.expenses.byCategory.length > 0 ? (
        <div className="rounded-2xl border border-line bg-white p-4">
          <h3 className="mb-2 font-semibold">Expenses by category</h3>
          <ul className="space-y-1.5">
            {s.expenses.byCategory.map((c, i) => (
              <li
                key={c.categoryId ?? `${c.categoryName ?? c.name ?? 'category'}-${i}`}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <span className="break-words">{c.categoryName ?? c.name ?? 'Category'}</span>
                <span className="font-semibold tabular-nums">{formatINR(c.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
