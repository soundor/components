import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * A function that calls the latest `callback` given, and stays the same
 * from render to render: for a handler of the caller's that memoised parts
 * are given, so a new function from the caller draws none of them again.
 * Call it from events, not while rendering.
 */
export function useLatestCallback<A extends unknown[], R>(
  callback: ((...args: A) => R) | undefined,
): (...args: A) => R | undefined {
  const latest = useRef(callback);
  useLayoutEffect(() => {
    latest.current = callback;
  });
  return useCallback((...args: A) => latest.current?.(...args), []);
}
