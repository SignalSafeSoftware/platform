/** PostgreSQL text cannot store NUL or unpaired UTF-16 surrogate code units. */
const UNPAIRED_SURROGATE = /[\uD800-\uDFFF]/u;
export function nativeText(value: string): boolean {
    return !value.includes('\u0000') && !UNPAIRED_SURROGATE.test(value);
}
