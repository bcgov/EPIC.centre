import { useCallback, useState } from "react";

// Lives until the page reloads (e.g. sign-out), so a table looks as it did when you come back to it
const remembered = new Map<string, unknown>();

/** useState that keeps its value under key when the component unmounts, and starts from it next time. */
export const useRememberedState = <T>(key: string | undefined, initial: T) => {
  const [value, setValue] = useState<T>(() =>
    key !== undefined && remembered.has(key) ? (remembered.get(key) as T) : initial,
  );
  const set = useCallback(
    (next: T) => {
      if (key !== undefined) remembered.set(key, next);
      setValue(next);
    },
    [key],
  );
  return [value, set] as const;
};

/** Forget every remembered value; for tests, which share one page. */
export const forgetRememberedState = () => remembered.clear();
