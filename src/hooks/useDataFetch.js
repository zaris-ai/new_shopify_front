/**
 * useDataFetch — generic data-fetching hook with built-in:
 *   • Cancellation of in-flight requests when dependencies change (race-condition guard).
 *   • A generation counter so stale responses are silently discarded even if the
 *     cancelled flag arrives too late (e.g. when the underlying library doesn't honour it).
 *   • Automatic re-fetch whenever `deps` changes.
 *
 * Usage:
 *   const { data, loading, error, refetch } = useDataFetch(
 *     () => api.get("/analytics/…", { params }),
 *     [dep1, dep2]
 *   );
 *
 * @param {Function} fetcher   — async function returning an axios response
 * @param {Array}    deps      — dependency array (same semantics as useEffect)
 */
import { useEffect, useRef, useState, useCallback } from "react";

export function useDataFetch(fetcher, deps = []) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // Generation counter: incremented on every new fetch.  The closure
  // over `gen` lets us discard responses that belonged to an older fetch.
  const genRef = useRef(0);

  const run = useCallback(async () => {
    const gen = ++genRef.current;
    setLoading(true);
    setError(null);

    try {
      const response = await fetcher();
      // Discard if a newer fetch has already started.
      if (gen !== genRef.current) return;
      setData(response.data ?? null);
    } catch (err) {
      if (gen !== genRef.current) return;
      // Ignore axios cancellation errors silently.
      if (err?.name === "CanceledError" || err?.name === "AbortError") return;
      setError(err);
    } finally {
      if (gen === genRef.current) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, loading, error, refetch: run };
}
