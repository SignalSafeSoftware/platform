import { matcherPin } from '../../../../scripts/check-paths.mjs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import console from 'node:console';

const state = vi.hoisted(() => ({ run: vi.fn(), deregister: vi.fn(), duplicate: false }));
vi.mock('../../../../scripts/release.mjs', () => ({ packForConsumer: () => 'sha512-tested-yarn' }));
vi.mock('node:child_process', () => ({ execFileSync: state.run }));
vi.mock('node:module', () => ({
    registerHooks: () => ({ deregister: state.deregister }),
    createRequire: (location) => ({
        resolve: (name) =>
            name === 'react' &&
            state.duplicate &&
            String(location).includes('node_modules/@signalsafe')
                ? '/duplicate/react.js'
                : `/shared/${name}.js`,
    }),
}));
const originalArgv = process.argv;
const roots = [];
const temporaryPaths = [];
let files;
let installedOverride;
let failCommand;
let importedSource;
let typeSource;

function fixture(name = '@signalsafe/platform-react') {
    const root = mkdtempSync(join(tmpdir(), 'platform-tooling-test-'));
    roots.push(root);
    mkdirSync(join(root, 'typescript'));
    mkdirSync(join(root, 'scripts/fixtures'), { recursive: true });
    const manifest = {
        name,
        version: '1.2.3',
        devDependencies: { typescript: '7.0.2' },
        peerDependencies: { 'react-bootstrap': '>=2.10.10 <3' },
        exports: {
            './form': { types: './dist/Form.d.ts', import: './dist/Form.js' },
            './styles.css': './dist/styles.css',
        },
    };
    writeFileSync(join(root, 'typescript/package.json'), JSON.stringify(manifest));
    for (const file of [
        'react-peer-consumer.tsx',
        'bootstrap-provider-consumer.jsx',
        'check-bootstrap-provider.mjs',
    ]) {
        writeFileSync(join(root, 'scripts/fixtures', file), '/* actual fixture data */');
    }
    return { root, manifest };
}
function command(_executable, args, options) {
    if (
        (failCommand === 'installed-path' && args[1] === 'audit') ||
        (failCommand === 'generated-path' && args[0].endsWith('/vitest.mjs'))
    ) {
        writeFileSync(join(options.cwd, 'invalid\nname'), '');
    }
    if (args[1] === 'pack') {
        const temporary = args[args.indexOf('--pack-destination') + 1];
        temporaryPaths.push(temporary);
        if (failCommand === 'pack') throw new Error('Pack failed');
        writeFileSync(join(temporary, 'candidate.tgz'), 'tested');
        return JSON.stringify([{ filename: 'candidate.tgz', integrity: 'sha512-fixture', files }]);
    }
    if (args[1] === 'install') {
        if (failCommand === 'install') throw new Error('Install failed');
        const consumer = JSON.parse(readFileSync(join(options.cwd, 'package.json'), 'utf8'));
        if (consumer.overrides) {
            writeFileSync(
                join(options.cwd, 'package-lock.json'),
                JSON.stringify({ packages: { 'node_modules/picomatch': matcherPin } }),
            );
        }
        const name = Object.keys(consumer.dependencies).find(
            (key) => key.startsWith('@signalsafe/') && key !== '@signalsafe/platform-core',
        );
        if (process.env.REHEARSAL_DIR) {
            expect(consumer.dependencies[name]).toBe(
                'file:' + join(process.env.REHEARSAL_DIR, 'candidate.tgz'),
            );
        }
        const rootManifest = command.rootManifest;
        const installedRoot = join(options.cwd, 'node_modules', name);
        mkdirSync(join(installedRoot, 'dist'), { recursive: true });
        writeFileSync(
            join(installedRoot, 'package.json'),
            JSON.stringify(installedOverride ?? rootManifest),
        );
        for (const [specifier, entry] of Object.entries(rootManifest.exports)) {
            if (typeof entry === 'string') writeFileSync(join(installedRoot, entry), 'body {}');
            else {
                writeFileSync(
                    join(installedRoot, entry.types),
                    'export declare function Form(): void;',
                );
                writeFileSync(
                    join(installedRoot, entry.import),
                    specifier === './passwords' || specifier === './LayoutTypes'
                        ? typeSource
                        : importedSource,
                );
            }
        }
    } else if (failCommand === 'audit' && args[1] === 'audit') {
        throw new Error('Audit failed');
    } else if (failCommand === 'types' && args[0].endsWith('/tsc')) {
        throw new Error('Type check failed');
    } else if (failCommand === 'tests' && args[0].endsWith('/vitest.mjs')) {
        throw new Error('Consumer test failed');
    }
    return '';
}
beforeEach(() => {
    files = [{ path: 'dist/Form.js' }, { path: 'dist/Form.d.ts' }];
    installedOverride = undefined;
    failCommand = undefined;
    importedSource = 'export function Form() {}';
    typeSource = 'export {};';
    state.duplicate = false;
    state.deregister.mockClear();
    state.run.mockReset().mockImplementation(command);
    vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
    process.argv = originalArgv;
    vi.restoreAllMocks();
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
    for (const temporary of temporaryPaths.splice(0)) {
        expect(existsSync(temporary)).toBe(false);
    }
});

it('resolves npm beside each supported Node installation', async () => {
    const { npmCliPath } = await import('../../scripts/check_npm_artifact.mjs');
    expect(npmCliPath('/runtime/bin/node', 'linux')).toBe(
        '/runtime/lib/node_modules/npm/bin/npm-cli.js',
    );
    expect(npmCliPath('/runtime/node.exe', 'win32')).toBe(
        '/runtime/node_modules/npm/bin/npm-cli.js',
    );
    expect(existsSync(npmCliPath())).toBe(true);
});
it('validates every packed module/style export and performs a strict clean install', async () => {
    const { root, manifest } = fixture();
    command.rootManifest = manifest;
    const { checkNpmArtifact } = await import('../../scripts/check_npm_artifact.mjs');
    await checkNpmArtifact(root, undefined, root);
    expect(readFileSync(join(root, 'candidate.tgz'), 'utf8')).toBe('tested');
    expect(readFileSync(join(root, 'candidate.tgz.sri'), 'utf8')).toBe('sha512-tested-yarn');
    expect(state.deregister).toHaveBeenCalledOnce();
    expect(state.run).toHaveBeenCalledTimes(3);
    expect(state.run.mock.calls[1][1]).toContain('--strict-peer-deps');
});
it.each([
    ['TypeScript source', [{ path: 'src/Form.ts' }], 'wrong-language'],
    ['Python source', [{ path: 'module.py' }], 'wrong-language'],
    ['missing declarations', [{ path: 'dist/Form.js' }], 'Missing declarations'],
    ['company artifact', [{ path: 'CompanyForm.d.ts' }], 'Company presentation'],
])('rejects invalid packed contents: %s', async (_name, entries, message) => {
    const { root, manifest } = fixture();
    command.rootManifest = manifest;
    files = entries;
    const { checkNpmArtifact } = await import('../../scripts/check_npm_artifact.mjs');
    await expect(checkNpmArtifact(root)).rejects.toThrow(message);
});
it.each([undefined, {}, { './companies': './dist/Company.js' }])(
    'rejects absent/empty/retired exports %s',
    async (exports) => {
        const { root, manifest } = fixture();
        manifest.exports = exports;
        writeFileSync(join(root, 'typescript/package.json'), JSON.stringify(manifest));
        command.rootManifest = manifest;
        const { checkNpmArtifact } = await import('../../scripts/check_npm_artifact.mjs');
        await expect(checkNpmArtifact(root)).rejects.toThrow(
            exports && './companies' in exports ? 'Company presentation' : 'Missing exports',
        );
    },
);
it.each(['version', 'exports', 'runtime'])(
    'detects installed artifact mismatch: %s',
    async (mismatch) => {
        const { root, manifest } = fixture();
        command.rootManifest = manifest;
        if (mismatch === 'version') installedOverride = { ...manifest, version: '0.0.0' };
        if (mismatch === 'exports') installedOverride = { ...manifest, exports: {} };
        if (mismatch === 'runtime') importedSource = 'export const value = 1;';
        const { checkNpmArtifact } = await import('../../scripts/check_npm_artifact.mjs');
        await expect(checkNpmArtifact(root)).rejects.toThrow();
        expect(state.deregister).toHaveBeenCalledTimes(mismatch === 'runtime' ? 1 : 0);
    },
);
it.each(['pack', 'install', 'audit'])(
    'cleans temporary artifact consumer when %s fails',
    async (failure) => {
        const { root, manifest } = fixture();
        command.rootManifest = manifest;
        failCommand = failure;
        const { checkNpmArtifact } = await import('../../scripts/check_npm_artifact.mjs');
        await expect(checkNpmArtifact(root)).rejects.toThrow('failed');
    },
);
it.each(['@signalsafe/platform-react', '@signalsafe/learning-react'])(
    'checks React18/19 peer consumers for %s',
    async (name) => {
        const { root, manifest } = fixture(name);
        command.rootManifest = manifest;
        const { checkReactPeers } = await import('../../scripts/check_react_peers.mjs');
        vi.stubEnv('REHEARSAL_DIR', name === '@signalsafe/platform-react' ? root : undefined);
        try {
            checkReactPeers(root, { [name]: 'file:wrong.tgz' });
        } finally {
            vi.unstubAllEnvs();
        }
        expect(state.run).toHaveBeenCalledTimes(13);
        expect(state.run.mock.calls.filter((call) => call[1][1] === 'install')).toHaveLength(2);
        expect(state.run.mock.calls.filter((call) => call[1][1] === 'audit')).toHaveLength(2);
        expect(console.log).toHaveBeenCalledTimes(2);
    },
);
it('requires the advertised Bootstrap range to match the audited peer cohort', async () => {
    const { root, manifest } = fixture();
    manifest.peerDependencies['react-bootstrap'] = '>=2.10 <3';
    writeFileSync(join(root, 'typescript/package.json'), JSON.stringify(manifest));
    const { checkReactPeers } = await import('../../scripts/check_react_peers.mjs');
    expect(() => checkReactPeers(root)).toThrow('Refresh the audited Bootstrap peer cohort');
    expect(state.run).not.toHaveBeenCalled();
});
it.each(['pack', 'install', 'audit', 'types', 'tests', 'duplicate'])(
    'fails closed and cleans React consumers: %s',
    async (failure) => {
        const { root, manifest } = fixture();
        command.rootManifest = manifest;
        failCommand = failure;
        state.duplicate = failure === 'duplicate';
        const { checkReactPeers } = await import('../../scripts/check_react_peers.mjs');
        expect(() => checkReactPeers(root)).toThrow();
    },
);
it('can import both tooling modules without a process entry path', async () => {
    vi.resetModules();
    process.argv = [];
    await import('../../scripts/check_npm_artifact.mjs');
    await import('../../scripts/check_react_peers.mjs');
    expect(state.run).not.toHaveBeenCalled();
});
it.each(['check_npm_artifact.mjs', 'check_react_peers.mjs'])(
    'retains direct CLI ownership for %s',
    async (file) => {
        vi.resetModules();
        command.rootManifest = JSON.parse(
            readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
        );
        process.argv = [process.execPath, resolve('..', 'scripts', file)];
        if (file === 'check_npm_artifact.mjs') await import('../../scripts/check_npm_artifact.mjs');
        else await import('../../scripts/check_react_peers.mjs');
        expect(state.run).toHaveBeenCalled();
    },
);

it.each(['installed-path', 'generated-path'])(
    'rejects %s before the next consumer tool runs',
    async (failure) => {
        const { root, manifest } = fixture();
        command.rootManifest = manifest;
        failCommand = failure;
        const { checkReactPeers } = await import('../../scripts/check_react_peers.mjs');
        expect(() => checkReactPeers(root)).toThrow('Line terminator in build path');
        const blocked =
            failure === 'installed-path' ? '/vitest.mjs' : '/check-bootstrap-provider.mjs';
        expect(state.run.mock.calls.some(([, args]) => args[0].endsWith(blocked))).toBe(false);
    },
);
