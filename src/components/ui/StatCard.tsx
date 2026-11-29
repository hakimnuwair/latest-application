interface Props {
  label: string;
  value: string;
  /** A bigger number, for the main figure of a screen. */
  strong?: boolean;
  /** Red text for money that is owed. */
  tone?: 'bad';
  /** A soft coloured background to draw the eye to one card. */
  highlight?: boolean;
}

/** One labelled number in a card (Total, Paid, Still owed...). The value is always text from the server. */
export function StatCard({ label, value, strong, tone, highlight }: Props) {
  return (
    <div
      className={`rounded-2xl border p-3.5 ${highlight ? 'border-oud/30 bg-oud-soft' : 'border-line bg-white'}`}
    >
      <p className="text-sm text-muted">{label}</p>
      <p
        className={`mt-1 tabular-nums ${strong ? 'text-xl font-semibold' : 'text-lg font-medium'} ${tone === 'bad' ? 'text-red-700' : ''}`}
      >
        {value}
      </p>
    </div>
  );
}
