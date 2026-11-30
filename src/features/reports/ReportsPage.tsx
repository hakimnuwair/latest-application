import { errorMessage } from '../../api/errors';
import type { BreakdownGroup } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { PageHeader } from '../../components/ui/PageHeader';
import { Segmented } from '../../components/ui/Segmented';
import { Skeleton } from '../../components/ui/Skeleton';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useListParams } from '../../hooks/useListParams';
import { formatYmd } from '../../utils/dates';
import { BreakdownChart } from './BreakdownChart';
import { OutstandingReport } from './OutstandingReport';
import { useReportSummary } from './queries';
import { RangePicker } from './RangePicker';
import { readRange } from './range';
import { RightNowBlock } from './RightNowBlock';
import { StockReport } from './StockReport';
import { SummaryCards } from './SummaryCards';

const KEYS = ['tab', 'preset', 'from', 'to', 'group'] as const;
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
  const summary = useReportSummary({ from: range.from, to: range.to });

  return (
    <section>
      <PageHeader title="Reports" description="Sales, profit, stock and what is owed." />

      <div className="mb-4">
        <Segmented
          ariaLabel="Report"
          value={tab}
          options={TABS}
          onChange={(value) => set({ tab: value === 'summary' ? '' : value }, true)}
        />
      </div>

      {tab === 'stock' ? <StockReport /> : null}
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
