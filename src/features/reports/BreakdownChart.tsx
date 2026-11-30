import { errorMessage } from '../../api/errors';
import type { BreakdownGroup, BreakdownRow, ReportRange } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { DataList, type Column } from '../../components/ui/DataList';
import { Segmented } from '../../components/ui/Segmented';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatINR } from '../../utils/money';
import { groupOf, periodLabel, periodShort } from './format';
import { useReportBreakdown } from './queries';

const GROUPS = [
  { value: 'day', label: 'By day' },
  { value: 'month', label: 'By month' },
] as const;

interface Props {
  range: ReportRange;
  group: BreakdownGroup;
  onGroupChange: (group: BreakdownGroup) => void;
}

/** Sales for each day or month of the range as bars, with every figure in a table below. */
export function BreakdownChart({ range, group, onGroupChange }: Props) {
  const breakdown = useReportBreakdown(range, group);

  return (
    <section aria-labelledby="breakdown-title" className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="breakdown-title" className="font-display text-xl">
          Sales over time
        </h2>
        <Segmented
          ariaLabel="Group the breakdown"
          value={group}
          options={GROUPS}
          onChange={onGroupChange}
        />
      </div>

      {breakdown.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : breakdown.isError ? (
        <StateMessage
          title="Couldn't load the breakdown"
          message={errorMessage(breakdown.error)}
          action={<RetryButton onClick={() => void breakdown.refetch()} />}
        />
      ) : breakdown.data.rows.length === 0 ? (
        <StateMessage
          title="No sales or expenses in this period"
          message="Pick other days to see them here."
        />
      ) : (
        <div className={breakdown.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
          <Bars rows={breakdown.data.rows} />
          <DataList
            label="Sales and profit by period"
            items={breakdown.data.rows}
            getKey={(r) => r.period}
            columns={columns(groupOf(breakdown.data.rows))}
            renderCard={(r) => (
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">{periodLabel(r.period)}</p>
                  <p className="font-semibold tabular-nums">{formatINR(r.sales)}</p>
                </div>
                <p className="text-sm text-muted tabular-nums">
                  {r.salesCount} {r.salesCount === 1 ? 'sale' : 'sales'} · cost {formatINR(r.cogs)}
                  {' · '}expenses {formatINR(r.expenses)}
                </p>
                <p className="text-sm tabular-nums">
                  Net profit <NetProfit value={r.netProfit} />
                </p>
              </div>
            )}
          />
        </div>
      )}
    </section>
  );
}

const NetProfit = ({ value }: { value: number }) => (
  <span className={`font-semibold tabular-nums ${value < 0 ? 'text-red-700' : ''}`}>
    {formatINR(value)}
  </span>
);

const columns = (group: BreakdownGroup): Column<BreakdownRow>[] => [
  { header: group === 'month' ? 'Month' : 'Day', cell: (r) => periodLabel(r.period) },
  { header: 'Sales', align: 'right', cell: (r) => r.salesCount },
  { header: 'Sold for', align: 'right', cell: (r) => formatINR(r.sales) },
  { header: 'Cost', align: 'right', cell: (r) => formatINR(r.cogs) },
  { header: 'Gross profit', align: 'right', cell: (r) => formatINR(r.grossProfit) },
  { header: 'Expenses', align: 'right', cell: (r) => formatINR(r.expenses) },
  { header: 'Net profit', align: 'right', cell: (r) => <NetProfit value={r.netProfit} /> },
];

/** Height of a bar as a percent of the tallest; a bar with any sales is at least 2% so it shows. */
const barHeight = (value: number, max: number): string =>
  max > 0 && value > 0 ? `${Math.max((value / max) * 100, 2)}%` : '0%';

/** Plain bars, tallest = the best period. It scrolls inside its own box, so the page never scrolls sideways. */
function Bars({ rows }: { rows: BreakdownRow[] }) {
  const group = groupOf(rows);
  const max = Math.max(...rows.map((r) => r.sales), 0);
  return (
    <div className="mb-4 rounded-2xl border border-line bg-white p-4">
      <div className="overflow-x-auto">
        <div
          role="img"
          aria-label={`Bar chart of sales ${group === 'month' ? 'by month' : 'by day'}. The same figures are in the table below.`}
          className="flex h-44 items-end gap-2 border-b border-line"
          style={{ minWidth: `${rows.length * 40}px` }}
        >
          {rows.map((r) => (
            <div
              key={r.period}
              title={`${periodLabel(r.period)}: ${formatINR(r.sales)}`}
              className="flex h-full max-w-16 min-w-0 flex-1 flex-col justify-end"
            >
              <div
                className="mx-auto w-full max-w-9 rounded-t bg-oud"
                style={{ height: barHeight(r.sales, max) }}
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="mt-1 flex gap-2"
          style={{ minWidth: `${rows.length * 40}px` }}
        >
          {rows.map((r) => (
            <span
              key={r.period}
              className="max-w-16 min-w-0 flex-1 text-center text-xs text-muted"
            >
              {periodShort(r.period)}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">Tallest bar: {formatINR(max)}</p>
    </div>
  );
}
