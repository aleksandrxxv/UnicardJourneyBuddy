import { useCallback, useEffect, useState } from 'react';

interface Loaded<T> {
  data?: T;
  error?: string;
  loading: boolean;
  reload: () => void;
}

/** Loads data once (and again on reload), keeping the old data visible while reloading. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]): Loaded<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    load().then(
      (d) => active && (setData(d), setError(undefined), setLoading(false)),
      (e: Error) => active && (setError(e.message), setLoading(false)),
    );
    return () => {
      active = false;
    };
  }, [...deps, tick]);

  return { data, error, loading, reload: useCallback(() => setTick((t) => t + 1), []) };
}
