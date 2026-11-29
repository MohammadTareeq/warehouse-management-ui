import { useRef, useState } from 'react';
import { ApiError, errorMessage } from '../api/client';

export function useAction() {
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function run(work: () => Promise<void>) {
    if (running.current) return false;
    running.current = true;
    setPending(true);
    setError(null);
    setFields({});
    try {
      await work();
      return true;
    } catch (failure) {
      setError(errorMessage(failure));
      setFields(failure instanceof ApiError ? failure.fields : {});
      return false;
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return { pending, error, fields, run };
}
