import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/errors';
import type { StockReport as StockReportData } from '../../api/reports';
import { RetryButton, StateMessage } from '../../components/StateMessage';
import { Badge } from '../../components/ui/Badge';
import { DataList, type Column } from '../../components/ui/DataList';
import { Select } from '../../components/ui/Select';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatCard } from '../../components/ui/StatCard';
import { formatINR } from '../../utils/money';
import { useCategories } from '../categories/queries';
import { useStockReport } from './queries';

type LowRow = StockReportData['lowStock'][number];

const status = (r: LowRow) =>
  r.status === 'OUT_OF_STOCK' ? (
    <Badge tone="bad">Out of stock</Badge>
  ) : (
    <Badge tone="warn">Low</Badge>
  );

interface Props {
  /** A product category id, or '' for all products. */
  categoryId: string;
  onCategoryChange: (categoryId: string) => void;
}

/** What the shop holds right now, and what is running out; optionally for one product category. */
export function StockReport({ categoryId, onCategoryChange }: Props) {
  const report = useStockReport(categoryId);
  const categories = useCategories();

  const filter = (
    <div className="mb-4 max-w-sm">
      <Select
        label="Product category"
        value={categoryId}
        onChange={(e) => onCategoryChange(e.target.value)}
      >
        <option value="">All categories</option>
        {(categories.data ?? []).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
    </div>
  );

  if (report.isPending) {
    return (
      <>
        {filter}
        <Skeleton className="h-40 w-full" />
      </>
    );
  }
  if (report.isError) {
    return (
      <>
        {filter}
        <StateMessage
          title="Couldn't load the stock report"
          message={errorMessage(report.error)}
          action={<RetryButton onClick={() => void report.refetch()} />}
        />
      </>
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
    <div className={`space-y-6 ${report.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}`}>
      {filter}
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
