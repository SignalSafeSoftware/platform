import { useCallback, useLayoutEffect, useRef } from 'react';

/** Stable event callback that observes only the latest committed render. */
export function useCommittedCallback<Args extends readonly unknown[], Result>(
    callback: (...args: Args) => Result,
) {
    const latest = useRef(callback);
    useLayoutEffect(() => {
        latest.current = callback;
    });
    return useCallback((...args: Args): Result => latest.current(...args), []);
}
