// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import './domSetup.js';
import { act, renderHook, cleanup } from '@testing-library/react';
import { expect, it, vi, afterEach } from 'vitest';
import { useCommittedCallback } from '../src/useCommittedCallback.js';

it('retains event identity while invoking the latest committed callback and arguments', () => {
    const first = vi.fn((value: number) => value + 1);
    const second = vi.fn((value: number) => value + 2);
    const { result, rerender } = renderHook(({ callback }) => useCommittedCallback(callback), {
        initialProps: { callback: first },
    });
    const event = result.current;
    expect(event(4)).toBe(5);
    rerender({ callback: second });
    expect(result.current).toBe(event);
    act(() => {
        expect(event(4)).toBe(6);
    });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledWith(4);
});

afterEach(cleanup);
