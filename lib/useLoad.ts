import { useEffect, useState } from "react";

/** Loads something for a page. Give `load` a new identity, with useCallback, to load again. */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{
    load?: () => Promise<T>;
    data?: T;
    error?: string;
  }>({});

  useEffect(() => {
    let current = true; // an answer that comes too late is ignored
    load().then(
      (data) => current && setState({ load, data }),
      (error: Error) => current && setState({ load, error: error.message }),
    );
    return () => {
      current = false;
    };
  }, [load]);

  return {
    data: state.data,
    error: state.error,
    loading: state.load !== load,
    setData: (data: T) => setState({ load, data }),
  };
}
