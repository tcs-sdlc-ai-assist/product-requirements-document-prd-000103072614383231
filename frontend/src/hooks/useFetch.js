import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * useFetch — generic data-fetching hook with loading/error states.
 *
 * @param {() => Promise} fetchFn  A function that returns a promise
 *                                 (typically an axios call).
 * @param {any[]}         deps     Dependency array — refetches when any
 *                                 value changes (default: []).
 * @returns {{ data: any, loading: boolean, error: any, refetch: () => void }}
 */
export default function useFetch(fetchFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /* Track whether the component is still mounted to avoid state updates
     on an unmounted component. */
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchFn();
      if (mountedRef.current) {
        setData(response?.data ?? response);
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(err);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    execute();
  }, [execute]);

  return { data, loading, error, refetch: execute };
}
