import { presetRange, type RangePreset } from '../../utils/dates';

export type RangeChoice = RangePreset | 'custom';

export const PRESET_LABEL: Record<RangeChoice, string> = {
  today: 'Today',
  month: 'This month',
  last: 'Last month',
  year: 'This year',
  custom: 'Custom dates',
};

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const CHOICES = Object.keys(PRESET_LABEL) as RangeChoice[];

/**
 * The range from the page's URL values (?preset=, ?from=, ?to=). Anything odd falls back to This month, so a
 * bad or hand-edited link never breaks the page. "Custom" needs two valid days with from not after to.
 */
export function readRange(values: { preset: string; from: string; to: string }): {
  choice: RangeChoice;
  from: string;
  to: string;
} {
  const choice = CHOICES.includes(values.preset as RangeChoice)
    ? (values.preset as RangeChoice)
    : 'month';
  if (choice === 'custom') {
    if (YMD.test(values.from) && YMD.test(values.to) && values.from <= values.to) {
      return { choice, from: values.from, to: values.to };
    }
    return { choice: 'month', ...presetRange('month') };
  }
  return { choice, ...presetRange(choice) };
}
