import { expect, it } from 'vitest';
import { nativeText } from '../src/nativeText.js';
import {
    timestampMicros,
    MIN_TIMESTAMP_MICROS,
    MAX_TIMESTAMP_MICROS,
} from '../src/timestampMicros.js';
it('preserves Unicode text while rejecting database-unsafe code units', () => {
    expect(nativeText('Safe ✅')).toBe(true);
    expect(nativeText('')).toBe(true);
    expect(nativeText('NUL\u0000')).toBe(false);
    // Construct lone surrogates at runtime so the test syntax tree remains UTF-8 encodable.
    expect(nativeText(String.fromCodePoint(0xd800))).toBe(false);
    expect(nativeText(String.fromCodePoint(0xdfff))).toBe(false);
    expect(nativeText(String.fromCodePoint(0x10000))).toBe(true);
});
it('compares exact microseconds and enforces the supported UTC range', () => {
    expect(timestampMicros('2026-01-01T00:00:00.0009Z')).toBe(1767225600000900n);
    expect(timestampMicros('2026-01-01T01:00:00.000900+01:00')).toBe(1767225600000900n);
    expect(timestampMicros('0001-01-01T00:00:00Z')).toBe(MIN_TIMESTAMP_MICROS);
    expect(timestampMicros('9999-12-31T23:59:59.999999Z')).toBe(MAX_TIMESTAMP_MICROS);
    expect(timestampMicros('0001-01-01T00:00:00+01:00')).toBeUndefined();
    expect(timestampMicros('9999-12-31T23:59:59-01:00')).toBeUndefined();
    expect(timestampMicros('2026-01-01T00:00:00.1234567Z')).toBeUndefined();
    expect(timestampMicros('2026-01-01T00:00:00.1234567+01:00')).toBeUndefined();
    expect(timestampMicros('2024-02-29T23:59:59.999999Z')).toBe(
        BigInt(Date.parse('2024-03-01T00:00:00Z')) * 1000n - 1n,
    );
    expect(timestampMicros('not a clock')).toBeUndefined();
    expect(timestampMicros('2026-01-01T00:00:00+99:99')).toBeUndefined();
});
