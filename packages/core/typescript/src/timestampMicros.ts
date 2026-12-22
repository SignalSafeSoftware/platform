/** Preserve transport timestamp precision through comparisons; callers validate RFC 3339 first. */
const FRACTION_AND_OFFSET = /^(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/;
export const MIN_TIMESTAMP_MICROS = BigInt(Date.parse('0001-01-01T00:00:00Z')) * 1000n;
export const MAX_TIMESTAMP_MICROS = BigInt(Date.parse('9999-12-31T23:59:59Z')) * 1000n + 999999n;
export function timestampMicros(value: string): bigint | undefined {
    const match = FRACTION_AND_OFFSET.exec(value.slice(19));
    const offset = match?.[2];
    if (match === null || offset === undefined) return undefined;
    const whole = Date.parse(value.slice(0, 19) + offset);
    if (!Number.isSafeInteger(whole)) return undefined;
    const micros = BigInt(whole) * 1000n + BigInt((match[1] ?? '').padEnd(6, '0'));
    return micros < MIN_TIMESTAMP_MICROS || micros > MAX_TIMESTAMP_MICROS ? undefined : micros;
}
