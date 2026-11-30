import { afterEach, it, expect, vi } from 'vitest';
import { operationId } from '../src/operationId.js';
afterEach(() => vi.unstubAllGlobals());
it('uses the platform UUID generator in secure contexts', () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const randomUUID = vi.fn(() => id);
    vi.stubGlobal('crypto', { randomUUID });
    expect(operationId()).toBe(id);
    expect(randomUUID).toHaveBeenCalledTimes(1);
});
it('uses cryptographic entropy with valid UUID version/variant bits on HTTP development hosts', () => {
    const getRandomValues = vi.fn((bytes: Uint8Array) => {
        bytes.fill(255);
        return bytes;
    });
    vi.stubGlobal('crypto', { getRandomValues });
    expect(operationId()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    expect(getRandomValues).toHaveBeenCalledTimes(1);
});
