"use client";

import { useEffect, useReducer } from "react";

export function useRefreshableRequest(load: (signal: AbortSignal) => Promise<void>) {
  const [attempt, refresh] = useReducer((previous: number) => previous + 1, 0);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [attempt, load]);

  return refresh;
}
