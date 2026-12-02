import { errorMessage } from '../../api/errors';
import type { BreakdownGroup } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { PageHeader } from '../../components/ui/PageHeader';
import { Segmented } from '../../components/ui/Segmented';
import { Skeleton } from '../../components/ui/Skeleton';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useListParams } from '../../hooks/useListParams';
import { formatYmd } from '../../utils/dates';
import { isUuid } from '../../utils/ids';
import { BreakdownChart } from './BreakdownChart';
import { CategoryReport } from './CategoryReport';
import { OutstandingReport } from './OutstandingReport';
import { useReportSummary } from './queries';
import { RangePicker } from './RangePicker';
import { readRange } from './range';
import { RightNowBlock } from './RightNowBlock';
import { StockReport } from './StockReport';
import { SummaryCards } from './SummaryCards';

const KEYS = ['tab', 'preset', 'from', 'to', 'group', 'categoryId'] as const;
const TABS = [
  { value: 'summary', label: 'Summary' },
  { value: 'stock', label: 'Stock' },
  { value: 'outstanding', label: 'Balances' },
] as const;
type Tab = (typeof TABS)[number]['value'];

/** Sales, profit, stock and balances. The tab, period and grouping live in the link. */
export function ReportsPage() {
  useDocumentTitle('Reports');
  const { values, set } = useListParams(KEYS);
  const tab: Tab = TABS.some((t) => t.value === values.tab) ? (values.tab as Tab) : 'summary';
  const group: BreakdownGroup = values.group === 'month' ? 'month' : 'day';
  const range = readRange(values);
  // The Stock tab's product category; a junk value in the link means all categories.
  const categoryId = isUuid(values.categoryId) ? values.categoryId : '';
  const summary = useReportSummary({ from: range.from, to: range.to });

  return (
    <section>
      <PageHeader title="Reports" description="Sales, profit, stock and what is owed." />

      <div className="mb-4">
        <Segmented
          ariaLabel="Report"
          value={tab}
          options={TABS}
          // The category filter belongs to the Stock tab only, so it is cleared when the tab changes.
          onChange={(value) =>
            set({ tab: value === 'summary' ? '' : value, categoryId: '' }, true)
          }
        />
      </div>

      {tab === 'stock' ? (
        <StockReport
          categoryId={categoryId}
          onCategoryChange={(value) => set({ categoryId: value }, true)}
        />
      ) : null}
      {tab === 'outstanding' ? <OutstandingReport /> : null}

      {tab === 'summary' ? (
        <>
          <RangePicker
            choice={range.choice}
            from={range.from}
            to={range.to}
            onChange={(next) => set(next, true)}
          />
          <p className="mb-4 text-sm text-muted" aria-live="polite">
            {range.from === range.to
              ? formatYmd(range.from)
              : `${formatYmd(range.from)} to ${formatYmd(range.to)}`}
          </p>

          {summary.isPending ? (
            <Skeleton className="h-64 w-full" />
          ) : summary.isError ? (
            <StateMessage
              title="Couldn't load the report"
              message={errorMessage(summary.error)}
              action={<RetryButton onClick={() => void summary.refetch()} />}
            />
          ) : (
            <div className={summary.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
              <div className="mb-6">
                <SummaryCards summary={summary.data} />
              </div>
              <RightNowBlock now={summary.data.now} />
            </div>
          )}

          <CategoryReport range={range} />

          <BreakdownChart
            range={range}
            group={group}
            onGroupChange={(value) => set({ group: value === 'day' ? '' : value }, true)}
          />
        </>
      ) : null}
    </section>
  );
}
