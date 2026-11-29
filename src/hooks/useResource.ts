import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage, isDenied } from '../api/client';

interface Resource<T> {
  data: T | null;
  error: string | null;
  pending: boolean;
}

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, pollMs?: number) {
  const [result, setResult] = useState<Resource<T>>({ data: null, error: null, pending: true });
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let inFlight: AbortController | null = null;
    let timer: number | undefined;

    async function read() {
      window.clearTimeout(timer);
      // An explicit refresh supersedes the old read, so it cannot restore stale inventory.
      inFlight?.abort();
      const controller = new AbortController();
      inFlight = controller;
      setResult((previous) => ({ ...previous, pending: true }));
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted) setResult({ data, error: null, pending: false });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((previous) => ({
            data: isDenied(error) ? null : previous.data, error: errorMessage(error), pending: false,
          }));
        }
      } finally {
        if (!controller.signal.aborted) {
          inFlight = null;
          if (pollMs && !document.hidden) timer = window.setTimeout(() => void read(), pollMs);
        }
      }
    }

    function onVisibility() {
      window.clearTimeout(timer);
      if (!document.hidden && !inFlight) void read();
    }

    refreshRef.current = read;
    if (pollMs) document.addEventListener('visibilitychange', onVisibility);
    void read();
    return () => {
      window.clearTimeout(timer);
      inFlight?.abort();
      refreshRef.current = async () => {};
      if (pollMs) document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load, pollMs]);

  const refresh = useCallback(() => refreshRef.current(), []);
  return { ...result, refresh };
}
