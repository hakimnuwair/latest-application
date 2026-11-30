import { DateField } from '../../components/ui/DateField';
import { Select } from '../../components/ui/Select';
import { PRESET_LABEL, type RangeChoice } from './range';

interface Props {
  choice: RangeChoice;
  from: string;
  to: string;
  /** For a quick range the dates are not kept in the link (they follow today); for Custom they are. */
  onChange: (next: { preset: string; from: string; to: string }) => void;
}

/** Pick the days a report covers: a quick range, or two dates. */
export function RangePicker({ choice, from, to, onChange }: Props) {
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-3">
      <Select
        label="Period"
        value={choice}
        onChange={(e) => {
          const next = e.target.value as RangeChoice;
          // Switching to Custom starts from the range that was showing.
          onChange(
            next === 'custom'
              ? { preset: 'custom', from, to }
              : { preset: next === 'month' ? '' : next, from: '', to: '' },
          );
        }}
      >
        {(Object.keys(PRESET_LABEL) as RangeChoice[]).map((c) => (
          <option key={c} value={c}>
            {PRESET_LABEL[c]}
          </option>
        ))}
      </Select>
      {choice === 'custom' ? (
        <>
          <DateField
            label="From"
            value={from}
            onChange={(e) => {
              const value = e.target.value;
              // A cleared box is ignored; a start after the end moves the end along with it.
              if (value) onChange({ preset: 'custom', from: value, to: value > to ? value : to });
            }}
          />
          <DateField
            label="To"
            value={to}
            min={from}
            onChange={(e) => {
              const value = e.target.value;
              if (value) {
                onChange({ preset: 'custom', from: value < from ? value : from, to: value });
              }
            }}
          />
        </>
      ) : null}
    </div>
  );
}
