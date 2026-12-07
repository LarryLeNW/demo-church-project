"use client";

import { useEffect, useState } from "react";
import type { PaginatedResponse } from "@/components/admin/pagination-bar";
import { apiFetch } from "./client";

export function usePublicList<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    path: string;
    attempt: number;
    data: PaginatedResponse<T> | null;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    apiFetch<PaginatedResponse<T>>(path, { auth: false, signal })
      .then((data) => {
        if (!signal.aborted) setResult({ path, attempt, data });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ path, attempt, data: null });
      });

    return () => controller.abort();
  }, [attempt, path]);

  const current = result?.path === path && result.attempt === attempt ? result : undefined;
  return {
    data: current?.data,
    loading: !current,
    error: current?.data === null,
    retry: () => setAttempt((value) => value + 1),
  };
}
