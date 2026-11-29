import type { ExpenseStatus } from '../../api/expenses';
import { Badge } from '../../components/ui/Badge';

const TONE = { UNPAID: 'warn', PARTIAL: 'info', PAID: 'good' } as const;
const LABEL: Record<ExpenseStatus, string> = {
  UNPAID: 'Unpaid',
  PARTIAL: 'Part paid',
  PAID: 'Paid',
};

/** The status exactly as the server calculated it. */
export function ExpenseStatusBadge({ status }: { status: ExpenseStatus }) {
  return <Badge tone={TONE[status]}>{LABEL[status]}</Badge>;
}
