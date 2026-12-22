/** Invitation expiry; malformed/missing timestamps fail closed. */
export function invitationExpired(expiration: Date | null, now: Date): boolean {
    return (
        expiration === null ||
        !Number.isFinite(expiration.getTime()) ||
        !Number.isFinite(now.getTime()) ||
        now.getTime() >= expiration.getTime()
    );
}
