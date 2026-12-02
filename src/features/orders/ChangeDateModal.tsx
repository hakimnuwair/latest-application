import { useState } from 'react';
import { errorMessage } from '../../api/errors';
import { Button } from '../../components/Button';
import { DateTimeField } from '../../components/ui/DateField';
import { FormError } from '../../components/ui/FormError';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../hooks/useToast';
import { inputToIso, isoToInput, nowForInput } from '../../utils/dates';

interface Props {
  open: boolean;
  /** "Change sale date" or "Change purchase date". */
  title: string;
  /** The date the server has now (ISO text). */
  currentIso: string;
  /** Saves the new date (ISO text with the India offset). Rejects with the server's refusal. */
  onSave: (iso: string) => Promise<unknown>;
  saving: boolean;
  onClose: () => void;
}

/**
 * Change ONLY the date of a saved sale or purchase (step 12d-3). Shown and typed in India time, never in the
 * future. Save stays disabled until the date really changes. The server has the final say: its refusal is
 * shown here.
 */
export function ChangeDateModal({ open, title, currentIso, onSave, saving, onClose }: Props) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <ChangeDateBody currentIso={currentIso} onSave={onSave} saving={saving} onClose={onClose} />
    </Modal>
  );
}

function ChangeDateBody({ currentIso, onSave, saving, onClose }: Omit<Props, 'open' | 'title'>) {
  const toast = useToast();
  const original = isoToInput(currentIso);
  const [value, setValue] = useState(original);
  const [serverError, setServerError] = useState<string | null>(null);

  const inFuture = value !== '' && value > nowForInput();
  const unchanged = value === original;
  const fieldError = inFuture ? 'The date cannot be in the future' : undefined;

  const submit = async () => {
    setServerError(null);
    if (value === '' || inFuture || unchanged) return;
    try {
      await onSave(inputToIso(value));
      toast.success('Date changed');
      onClose();
    } catch (error) {
      setServerError(errorMessage(error));
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      noValidate
      className="space-y-4"
    >
      <p className="text-sm text-muted">
        Only the date changes. Stock, cost, money and what is owed stay the same.
      </p>
      <DateTimeField
        label="Date and time"
        autoFocus
        value={value}
        error={fieldError}
        onChange={(e) => setValue(e.target.value)}
      />
      <FormError message={serverError} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} disabled={value === '' || unchanged || inFuture}>
          Save date
        </Button>
      </div>
    </form>
  );
}
