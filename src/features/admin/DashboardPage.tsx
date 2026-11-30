import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { PlusIcon } from '../../components/icons';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { presetRange } from '../../utils/dates';
import { formatINR } from '../../utils/money';
import { useInventory } from '../inventory/queries';
import { useReportSummary } from '../reports/queries';
import { DashboardCard } from './DashboardCard';

/** Home: how the shop is doing today, this month and right now, with the three most common actions. */
export function DashboardPage() {
  useDocumentTitle('Home');
  const { user } = useAuth();
  // Each card has its own request, so a failure shows on that card only.
  const today = useReportSummary(presetRange('today'));
  const month = useReportSummary(presetRange('month'));
  const low = useInventory({ page: 1, limit: 1, lowStock: 'true' });

  const now = month.data?.now;
  const lowCount = low.data?.meta.total;

  return (
    <section>
      <PageHeader title="Welcome" description={user?.email} />

      <div className="mb-6 flex flex-wrap gap-2">
        <Link to="/admin/sales/new">
          <Button>
            <PlusIcon className="mr-1.5" />
            New sale
          </Button>
        </Link>
        <Link to="/admin/purchases/new">
          <Button variant="secondary">
            <PlusIcon className="mr-1.5" />
            New purchase
          </Button>
        </Link>
        <Link to="/admin/expenses?add=1">
          <Button variant="secondary">
            <PlusIcon className="mr-1.5" />
            Add expense
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <DashboardCard
          label="Today's sales"
          to="/admin/sales"
          query={today}
          value={today.data ? formatINR(today.data.sales.total) : undefined}
          sub={
            today.data
              ? `${today.data.sales.count} ${today.data.sales.count === 1 ? 'sale' : 'sales'}`
              : undefined
          }
          strong
        />
        <DashboardCard
          label="Net profit this month"
          to="/admin/reports"
          query={month}
          value={month.data ? formatINR(month.data.netProfit) : undefined}
          strong
        />
        <DashboardCard
          label="Money in hand"
          to="/admin/reports"
          query={month}
          value={now ? formatINR(now.moneyInHand.total) : undefined}
          sub={
            now
              ? `Cash ${formatINR(now.moneyInHand.cash)} · Online ${formatINR(now.moneyInHand.online)}`
              : undefined
          }
          strong
        />
        <DashboardCard
          label="To collect from customers"
          to="/admin/reports?tab=outstanding"
          query={month}
          value={now ? formatINR(now.toCollect) : undefined}
        />
        <DashboardCard
          label="To pay suppliers"
          to="/admin/reports?tab=outstanding"
          query={month}
          value={now ? formatINR(now.toPay) : undefined}
        />
        <DashboardCard
          label="Running low on stock"
          to="/admin/inventory?lowStock=true"
          query={low}
          value={
            lowCount === undefined
              ? undefined
              : `${lowCount} ${lowCount === 1 ? 'product' : 'products'}`
          }
        />
      </div>
    </section>
  );
}
