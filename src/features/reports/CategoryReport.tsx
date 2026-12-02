import { errorMessage } from '../../api/errors';
import type { CategoryReportRow, ReportRange } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { DataList, type Column } from '../../components/ui/DataList';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatINR } from '../../utils/money';
import { useCategoryReport } from './queries';

const Gross = ({ value }: { value: number }) => (
  <span className={`font-semibold tabular-nums ${value < 0 ? 'text-red-700' : ''}`}>
    {formatINR(value)}
  </span>
);

const columns: Column<CategoryReportRow>[] = [
  { header: 'Category', cell: (r) => <span className="font-semibold">{r.categoryName}</span> },
  { header: 'Pieces', align: 'right', cell: (r) => r.pieces },
  { header: 'Sold for', align: 'right', cell: (r) => formatINR(r.sales) },
  { header: 'Cost', align: 'right', cell: (r) => formatINR(r.cogs) },
  { header: 'Gross profit', align: 'right', cell: (r) => <Gross value={r.grossProfit} /> },
];

/** Sales, cost and gross profit for each product category in the chosen days. */
export function CategoryReport({ range }: { range: ReportRange }) {
  const report = useCategoryReport(range);

  return (
    <section aria-labelledby="category-report-title" className="mt-6">
      <h2 id="category-report-title" className="font-display text-xl">
        Sales by category
      </h2>
      <p className="mt-1 mb-3 text-sm text-muted">
        Figures use each product&rsquo;s current category, so moving a product to another category
        moves its past sales too. Net profit is for the whole shop: expenses are not split by product
        category.
      </p>

      {report.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : report.isError ? (
        <StateMessage
          title="Couldn't load the category report"
          message={errorMessage(report.error)}
          action={<RetryButton onClick={() => void report.refetch()} />}
        />
      ) : report.data.rows.length === 0 ? (
        <StateMessage
          title="No sales in this period"
          message="Pick other days to see sales by category."
        />
      ) : (
        <div className={report.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
          <Bars rows={report.data.rows} />
          <DataList
            label="Sales and gross profit by category"
            items={report.data.rows}
            getKey={(r) => r.categoryId}
            columns={columns}
            renderCard={(r) => (
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold break-words">{r.categoryName}</p>
                  <p className="font-semibold tabular-nums">{formatINR(r.sales)}</p>
                </div>
                <p className="text-sm text-muted tabular-nums">
                  {r.pieces} {r.pieces === 1 ? 'piece' : 'pieces'} · cost {formatINR(r.cogs)}
                </p>
                <p className="text-sm tabular-nums">
                  Gross profit <Gross value={r.grossProfit} />
                </p>
              </div>
            )}
          />
          <p className="mt-3 text-sm tabular-nums">
            <span className="text-muted">All categories: </span>
            {report.data.totals.pieces} pieces · sold for {formatINR(report.data.totals.sales)} ·
            gross profit <Gross value={report.data.totals.grossProfit} />
          </p>
        </div>
      )}
    </section>
  );
}

/** Width of a bar as a percent of the best seller; any sales show at least 2%. */
const barWidth = (value: number, max: number): string =>
  max > 0 && value > 0 ? `${Math.max((value / max) * 100, 2)}%` : '0%';

/** One bar per category, scaled to the best seller. The words carry the meaning; the bar is only a hint. */
function Bars({ rows }: { rows: CategoryReportRow[] }) {
  const max = Math.max(...rows.map((r) => r.sales), 0);
  return (
    <ul
      aria-label="Sales by category"
      className="mb-4 space-y-3 rounded-2xl border border-line bg-white p-4"
    >
      {rows.map((r) => (
        <li key={r.categoryId}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 break-words">{r.categoryName}</span>
            <span className="font-semibold tabular-nums">{formatINR(r.sales)}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-plinth" aria-hidden="true">
            <div
              className="h-full rounded-full bg-oud"
              style={{ width: barWidth(r.sales, max) }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
