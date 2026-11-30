/**
 * Every date in the app is shown and typed in India time (Asia/Kolkata, UTC+05:30, no daylight saving), whatever
 * the time zone of the phone or computer. The API wants ISO text with an offset, so we always send "+05:30".
 */
const TZ = 'Asia/Kolkata';
const OFFSET = '+05:30';

const dateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
const dateOnly = new Intl.DateTimeFormat('en-IN', {
  timeZone: TZ,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "26 Nov 2026, 1:06 pm" */
export const formatDateTime = (iso: string): string =>
  dateTime.format(new Date(iso)).replace(/\b(am|pm)\b/i, (m) => m.toLowerCase());
/** "26 Nov 2026" */
export const formatDate = (iso: string): string => dateOnly.format(new Date(iso));

const wallClock = (date: Date): Record<string, string> =>
  Object.fromEntries(parts.formatToParts(date).map((p) => [p.type, p.value]));

/** Today in India as "YYYY-MM-DD". */
export const todayYmd = (now: Date = new Date()): string => {
  const w = wallClock(now);
  return `${w.year}-${w.month}-${w.day}`;
};

/** Now in India as "YYYY-MM-DDTHH:mm" (the value of a datetime-local field). */
export const nowForInput = (now: Date = new Date()): string => {
  const w = wallClock(now);
  return `${w.year}-${w.month}-${w.day}T${w.hour}:${w.minute}`;
};

/** An ISO time from the API as "YYYY-MM-DDTHH:mm" in India time, for editing in a datetime-local field. */
export const isoToInput = (iso: string): string => nowForInput(new Date(iso));

/** "YYYY-MM-DDTHH:mm" typed in India time -> ISO text with the offset the API requires. */
export const inputToIso = (value: string): string => `${value}:00${OFFSET}`;

/** First and last moment of an India calendar day, for from/to filters. */
export const dayStartIso = (ymd: string): string => `${ymd}T00:00:00.000${OFFSET}`;
export const dayEndIso = (ymd: string): string => `${ymd}T23:59:59.999${OFFSET}`;

const pad = (n: number): string => String(n).padStart(2, '0');
/** "YYYY-MM-DD" from numbers (month 1 to 12). */
const ymd = (year: number, month: number, day: number): string =>
  `${year}-${pad(month)}-${pad(day)}`;

export type RangePreset = 'today' | 'month' | 'last' | 'year';

/** The first and last day ("YYYY-MM-DD", India time) of a quick range. A range never ends after today. */
export const presetRange = (
  preset: RangePreset,
  now: Date = new Date(),
): { from: string; to: string } => {
  const today = todayYmd(now);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'month':
      return { from: ymd(year, month, 1), to: today };
    case 'year':
      return { from: ymd(year, 1, 1), to: today };
    case 'last': {
      const y = month === 1 ? year - 1 : year;
      const m = month === 1 ? 12 : month - 1;
      // Day 0 of the next month is the last day of this one.
      const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return { from: ymd(y, m, 1), to: ymd(y, m, lastDay) };
    }
  }
};

/** "26 Nov 2026" from "YYYY-MM-DD". */
export const formatYmd = (value: string): string => formatDate(`${value}T12:00:00${OFFSET}`);
/** "Nov 2026" from "YYYY-MM". */
export const formatYm = (value: string): string =>
  new Intl.DateTimeFormat('en-IN', { timeZone: TZ, month: 'short', year: 'numeric' }).format(
    new Date(`${value}-15T12:00:00${OFFSET}`),
  );
