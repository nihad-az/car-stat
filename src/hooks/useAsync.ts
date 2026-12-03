"use client";

import { useEffect, useState } from "react";

export type AsyncState<T> =
  | { status: "idle"; data: null; error: null }
  | { status: "loading"; data: null; error: null }
  | { status: "success"; data: T; error: null }
  | { status: "error"; data: null; error: Error };

const IDLE = { status: "idle", data: null, error: null } as const;
const LOADING = { status: "loading", data: null, error: null } as const;

/**
 * Runs `load` whenever `key` changes and keeps only the latest result, so a
 * slow response for an old key can never overwrite a newer one.
 * Pass `null` as the key to stay idle.
 */
export function useAsync<T>(key: string | null, load: () => Promise<T>): AsyncState<T> {
  const [state, setState] = useState<{ key: string | null; value: AsyncState<T> }>({
    key: null,
    value: IDLE,
  });

  useEffect(() => {
    if (key === null) return;
    let live = true;
    load().then(
      (data) => live && setState({ key, value: { status: "success", data, error: null } }),
      (error: unknown) =>
        live &&
        setState({
          key,
          value: {
            status: "error",
            data: null,
            error: error instanceof Error ? error : new Error(String(error)),
          },
        })
    );
    return () => {
      live = false;
    };
    // `load` is expected to be derived from `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (key === null) return IDLE;
  return state.key === key ? state.value : LOADING;
}
