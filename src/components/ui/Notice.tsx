import type { ReactNode } from 'react';
import { XIcon } from '../icons';

interface Props {
  title: string;
  children?: ReactNode;
  /** When given, a close button is shown. */
  onDismiss?: () => void;
}

/** A warning that stays on the page until the owner closes it (the server saved the change but wants attention). */
export function Notice({ title, children, onDismiss }: Props) {
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">{title}</p>
        {children ? <div className="text-sm break-words">{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="-m-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-amber-100"
        >
          <XIcon width={18} height={18} />
          <span className="sr-only">Close this warning</span>
        </button>
      ) : null}
    </div>
  );
}
