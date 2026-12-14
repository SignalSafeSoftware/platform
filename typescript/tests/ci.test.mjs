import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const revision = '1234567890abcdef1234567890abcdef12345678';
const commands = vi.hoisted(() => ({ git: vi.fn() }));
vi.mock('node:child_process', () => ({ execFileSync: commands.git }));
const roots = [];
beforeEach(() => commands.git.mockReset().mockReturnValue(`${revision}\n`));
afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));
function fixture(source = 'src/component.ts') {
    const root = mkdtempSync(join(tmpdir(), 'platform-ci-'));
    roots.push(root);
    mkdirSync(join(root, 'typescript/coverage'), { recursive: true });
    mkdirSync(join(root, 'typescript/src'));
    writeFileSync(join(root, 'typescript/src/component.ts'), 'export const answer = 42;');
    for (const name of ['lcov.info', 'configuration.lcov']) {
        writeFileSync(
            join(root, 'typescript/coverage', name),
            `SF:${source}\nDA:1,1\nend_of_record\n`,
        );
    }
    return root;
}
it('normalizes both native reports without changing coverage counters and seals the checkout', async () => {
    const { normalizeCoverage } = await import('../../scripts/ci.mjs');
    const root = fixture();
    normalizeCoverage(root, revision);
    expect(commands.git).toHaveBeenCalledExactlyOnceWith('/usr/bin/git', ['rev-parse', 'HEAD'], {
        cwd: root,
        encoding: 'utf8',
    });
    for (const name of ['lcov.info', 'configuration.lcov']) {
        expect(readFileSync(join(root, 'typescript/coverage', name), 'utf8')).toBe(
            'SF:typescript/src/component.ts\nDA:1,1\nend_of_record\n',
        );
    }
    expect(readFileSync(join(root, 'coverage/typescript-revision.txt'), 'utf8')).toBe(
        `${revision}\n`,
    );
});
it('refuses stale revision seals', async () => {
    const { normalizeCoverage } = await import('../../scripts/ci.mjs');
    expect(() => normalizeCoverage(fixture(), 'stale')).toThrow();
});
it.each(['..', '../..'])(
    'rejects reports pointing outside an executable input: %s',
    async (source) => {
        const { normalizeCoverage } = await import('../../scripts/ci.mjs');
        expect(() => normalizeCoverage(fixture(source), revision)).toThrow();
    },
);
it('rejects an empty source inventory', async () => {
    const { normalizeCoverage } = await import('../../scripts/ci.mjs');
    const root = fixture();
    writeFileSync(join(root, 'typescript/coverage/lcov.info'), 'TN:\n');
    expect(() => normalizeCoverage(root, revision)).toThrow('no source records');
});
it('requires an exact version tag and current default commit before release', async () => {
    const { verifyRelease } = await import('../../scripts/ci.mjs');
    verifyRelease('ts-v1.2.3', '1.2.3', revision, revision);
    expect(() => verifyRelease('ts-v1.2.2', '1.2.3', revision, revision)).toThrow('tag/version');
    expect(() => verifyRelease('ts-v1.2.3', '1.2.3', 'missing', 'missing')).toThrow(
        'checkout revision',
    );
    expect(() => verifyRelease('ts-v1.2.3', '1.2.3', revision, 'old')).toThrow('current default');
});
