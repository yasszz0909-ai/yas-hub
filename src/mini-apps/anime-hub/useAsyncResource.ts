"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Loader<T> = () => Promise<T> | null;

interface ResourceState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Hook fetch data sisi klien dengan status loading/error dan retry.
 * `loader` boleh mengembalikan null untuk menunda fetch (mis. menunggu pilihan).
 */
export function useAsyncResource<T>(
  loader: Loader<T> | null,
  errorMessage: string
) {
  const [state, setState] = useState<ResourceState<T>>({
    data: null,
    loading: true,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    if (!loader) return;
    const promise = loader();
    if (!promise) return;

    let active = true;
    const id = ++requestId.current;

    promise
      .then((data) => {
        if (!active || id !== requestId.current) return;
        setState({ data, loading: false, error: null });
      })
      .catch(() => {
        if (!active || id !== requestId.current) return;
        setState({ data: null, loading: false, error: errorMessage });
      });

    return () => {
      active = false;
    };
  }, [loader, reloadKey, errorMessage]);

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true, error: null }));
    setReloadKey((key) => key + 1);
  }, []);

  const update = useCallback(
    (updater: (current: T | null) => T | null) => {
      setState((previous) => ({ ...previous, data: updater(previous.data) }));
    },
    []
  );

  return {
    data: state.data,
    loading: state.loading,
    error: state.error,
    reload,
    update,
  };
}
