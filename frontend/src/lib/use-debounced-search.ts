"use client";

import { useEffect, useRef, useState } from "react";

const SEARCH_DELAY_MS = 400;

export function useDebouncedSearch(onQueryChange?: () => void) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const appliedQuery = useRef("");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function applyQuery(nextQuery: string) {
    if (nextQuery === appliedQuery.current) return;
    appliedQuery.current = nextQuery;
    setQuery(nextQuery);
    onQueryChange?.();
  }

  function update(value: string) {
    setInput(value);
    window.clearTimeout(timer.current);
    const nextQuery = value.trim();
    if (nextQuery !== appliedQuery.current) {
      timer.current = window.setTimeout(() => applyQuery(nextQuery), SEARCH_DELAY_MS);
    }
  }

  function clear() {
    window.clearTimeout(timer.current);
    setInput("");
    applyQuery("");
  }

  return { input, query, update, clear };
}
