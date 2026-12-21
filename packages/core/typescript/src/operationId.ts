/** Secure operation identities also work on explicitly configured HTTP development hosts. */
export function operationId(): string {
    if (typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
    const hex = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)), (value) =>
        value.toString(16).padStart(2, '0'),
    ).join('');
    // RFC UUID v4 reserves the version nibble and the top two variant bits.
    const variant = (Number.parseInt(hex.charAt(16), 16) & 0x03) | 0x08;
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant.toString(16)}${hex.slice(17, 20)}-${hex.slice(20)}`;
}
