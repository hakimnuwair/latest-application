import type { BreakdownGroup } from '../../api/reports';
import { formatYm, formatYmd } from '../../utils/dates';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;

/** Which kind of rows these are, read from the rows themselves ("YYYY-MM" is a month, "YYYY-MM-DD" a day). */
export const groupOf = (rows: readonly { period: string }[]): BreakdownGroup =>
  rows[0] && MONTH.test(rows[0].period) ? 'month' : 'day';

/**
 * "26 Nov 2026" for a day row, "Nov 2026" for a month row. The kind is read from the text itself, because
 * while the next grouping loads the screen can still hold rows of the previous one; anything unreadable is
 * shown as it came.
 */
export const periodLabel = (period: string): string => {
  if (DAY.test(period)) return formatYmd(period);
  if (MONTH.test(period)) return formatYm(period);
  return period;
};

/** The short name under a chart bar: the day number, or the month name. */
export const periodShort = (period: string): string => {
  if (DAY.test(period)) return String(Number(period.slice(8, 10)));
  if (MONTH.test(period)) return formatYm(period).split(' ')[0] ?? period;
  return period;
};
