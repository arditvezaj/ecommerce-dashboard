"use client";

import { useEffect, useState } from "react";

/** The value once it stopped changing, so typing does not send a request per key. */
export function useDebouncedValue<TValue extends string | number | boolean | null>(value: TValue, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [delay, value]);

  return debounced;
}
