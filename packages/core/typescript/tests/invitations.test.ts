import { expect, it } from 'vitest';
import { invitationExpired } from '../src/invitations.js';
it('retains closed expiry boundaries and missing/invalid timestamps', () => {
    const now = new Date('2026-10-13T00:00:00Z');
    expect(invitationExpired(null, now)).toBe(true);
    expect(invitationExpired(new Date('invalid'), now)).toBe(true);
    expect(invitationExpired(now, new Date('invalid'))).toBe(true);
    expect(invitationExpired(new Date(now.getTime() - 1), now)).toBe(true);
    expect(invitationExpired(now, now)).toBe(true);
    expect(invitationExpired(new Date(now.getTime() + 1), now)).toBe(false);
});
