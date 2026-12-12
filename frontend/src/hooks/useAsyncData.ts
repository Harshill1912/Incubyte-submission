import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../api/client';

/**
 * Loads data when the component appears and whenever `load` changes, and tracks the
 * loading and error states. Pass a `load` function wrapped in useCallback.
 */
export function useAsyncData<T>(load: () => Promise<T>, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      setData(await load());
      setError(null);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setIsLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, isLoading, error, reload };
}
