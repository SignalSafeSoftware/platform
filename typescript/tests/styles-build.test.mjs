import { expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ copy: vi.fn(), remove: vi.fn(), run: vi.fn(), mkdir: vi.fn() }));
vi.mock('node:child_process', () => ({ execFileSync: state.run }));
vi.mock('node:fs', () => ({
    readdirSync: () => [
        'DialogFooter.css',
        'NativePagedTable.css',
        'PropertyTable.css',
        'styles.d.ts',
        'MemberForm.tsx',
    ],
    copyFileSync: state.copy,
    rmSync: state.remove,
    mkdirSync: state.mkdir,
}));
it('removes superseded build modules and includes styles with declarations in the exact package output', async () => {
    await import('../../scripts/build.mjs');
    expect(state.remove).toHaveBeenCalledWith(expect.stringContaining('/typescript/dist/'), {
        recursive: true,
        force: true,
    });
    expect(state.run).toHaveBeenCalledWith(
        expect.any(String),
        expect.arrayContaining(['-p', expect.stringContaining('/typescript/tsconfig.json')]),
        { stdio: 'inherit' },
    );
    expect(state.copy).toHaveBeenCalledTimes(4);
    for (const name of [
        'DialogFooter.css',
        'NativePagedTable.css',
        'PropertyTable.css',
        'styles.d.ts',
    ])
        expect(state.copy).toHaveBeenCalledWith(
            expect.stringContaining('/src/' + name),
            expect.stringContaining('/dist/' + name),
        );
});
