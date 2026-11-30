import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/errors';
import type { StockReport as StockReportData } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { Badge } from '../../components/ui/Badge';
import { DataList, type Column } from '../../components/ui/DataList';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatCard } from '../../components/ui/StatCard';
import { formatINR } from '../../utils/money';
import { useStockReport } from './queries';

type LowRow = StockReportData['lowStock'][number];

const status = (r: LowRow) =>
  r.status === 'OUT_OF_STOCK' ? (
    <Badge tone="bad">Out of stock</Badge>
  ) : (
    <Badge tone="warn">Low</Badge>
  );

/** What the shop holds right now, and what is running out. */
export function StockReport() {
  const report = useStockReport();

  if (report.isPending) return <Skeleton className="h-40 w-full" />;
  if (report.isError) {
    return (
      <StateMessage
        title="Couldn't load the stock report"
        message={errorMessage(report.error)}
        action={<RetryButton onClick={() => void report.refetch()} />}
      />
    );
  }
  const r = report.data;
  const columns: Column<LowRow>[] = [
    {
      header: 'Product',
      cell: (p) => (
        <Link
          to={`/admin/products/${p.id}`}
          className="font-semibold hover:text-oud hover:underline"
        >
          {p.name}
        </Link>
      ),
    },
    { header: 'In stock', align: 'right', cell: (p) => p.stockQty },
    { header: 'Low at', align: 'right', cell: (p) => p.lowStockAt },
    { header: 'Status', cell: status },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Stock value (at cost)" value={formatINR(r.stockValue)} strong />
        <StatCard label="Pieces in stock" value={String(r.totalUnits)} />
        <StatCard label="Products" value={String(r.productCount)} />
        <StatCard
          label="Running low"
          value={String(r.lowStockCount)}
          tone={r.lowStockCount > 0 ? 'bad' : undefined}
        />
      </div>

      <section aria-labelledby="low-stock-title">
        <h2 id="low-stock-title" className="mb-3 font-display text-xl">
          Running low or out
        </h2>
        {r.lowStock.length === 0 ? (
          <StateMessage
            title="Nothing is running low"
            message="Every product is above its low-stock level."
          />
        ) : (
          <DataList
            label="Products running low"
            items={r.lowStock}
            getKey={(p) => p.id}
            columns={columns}
            renderCard={(p) => (
              <Link to={`/admin/products/${p.id}`} className="-m-1 block space-y-1 rounded-lg p-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold break-words">{p.name}</p>
                  {status(p)}
                </div>
                <p className="text-sm text-muted">
                  {p.stockQty} in stock · low at {p.lowStockAt}
                </p>
              </Link>
            )}
          />
        )}
      </section>
    </div>
  );
}
