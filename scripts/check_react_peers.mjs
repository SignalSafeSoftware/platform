import assert from 'node:assert/strict';
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { npmCliPath } from './check_npm_artifact.mjs';

export function checkReactPeers(root = fileURLToPath(new URL('../', import.meta.url))) {
    const npmCli = npmCliPath();
    const manifest = JSON.parse(readFileSync(join(root, 'typescript/package.json'), 'utf8'));
    const temporary = mkdtempSync(join(tmpdir(), manifest.name.split('/')[1] + '-react-peers-'));
    const peers = [
        { react: '18.3.1', types: '18.3.3', domTypes: '18.3.7' },
        { react: '19.3.1', types: '19.3.0', domTypes: '19.3.0' },
    ];
    try {
        const [packed] = JSON.parse(
            execFileSync(
                process.execPath,
                [
                    npmCli,
                    'pack',
                    '--json',
                    '--ignore-scripts',
                    '--pack-destination',
                    temporary,
                    '--workspace',
                    manifest.name,
                ],
                {
                    cwd: root,
                    encoding: 'utf8',
                    env: { ...process.env, npm_config_cache: join(temporary, 'pack-cache') },
                },
            ),
        );
        for (const peer of peers) {
            const consumer = join(temporary, 'react-' + peer.react);
            mkdirSync(consumer);
            const dependencies = {
                [manifest.name]: 'file:' + join(temporary, packed.filename),
                react: peer.react,
                'react-dom': peer.react,
                'react-bootstrap': '2.10.10',
                ...(manifest.name === '@signalsafe/platform-react'
                    ? { '@signalsafe/platform-core': '0.1.1' }
                    : { '@mdxeditor/editor': '4.2.5' }),
            };
            writeFileSync(
                join(consumer, 'package.json'),
                JSON.stringify({
                    private: true,
                    type: 'module',
                    dependencies,
                    devDependencies: {
                        '@types/react': peer.types,
                        '@types/react-dom': peer.domTypes,
                        '@types/node': '24.13.3',
                        typescript: manifest.devDependencies.typescript,
                        '@testing-library/react': '16.3.3',
                        jsdom: '30.1.3',
                        vitest: '5.0.5',
                        vite: '8.3.8',
                    },
                }),
            );
            execFileSync(
                process.execPath,
                [
                    npmCli,
                    'install',
                    '--ignore-scripts',
                    '--strict-peer-deps',
                    '--no-audit',
                    '--no-fund',
                ],
                {
                    cwd: consumer,
                    stdio: 'pipe',
                    env: { ...process.env, npm_config_cache: join(temporary, 'consumer-cache') },
                },
            );
            const localRequire = createRequire(join(consumer, 'package.json'));
            const installedRequire = createRequire(
                join(consumer, 'node_modules', manifest.name, 'package.json'),
            );
            assert.equal(
                installedRequire.resolve('react'),
                localRequire.resolve('react'),
                'Duplicate React runtime',
            );
            assert.equal(
                createRequire(localRequire.resolve('react-bootstrap')).resolve('react'),
                localRequire.resolve('react'),
            );
            writeFileSync(
                join(consumer, 'consumer.test.tsx'),
                readFileSync(join(root, 'scripts/fixtures/react-peer-consumer.tsx')),
            );
            writeFileSync(
                join(consumer, 'tsconfig.json'),
                JSON.stringify({
                    compilerOptions: {
                        target: 'ES2022',
                        module: 'NodeNext',
                        moduleResolution: 'NodeNext',
                        strict: true,
                        noUncheckedIndexedAccess: true,
                        exactOptionalPropertyTypes: true,
                        skipLibCheck: false,
                        jsx: 'react-jsx',
                        noEmit: true,
                        types: ['node', 'react', 'react-dom'],
                        lib: ['ES2022', 'DOM', 'DOM.Iterable', 'ESNext.Disposable'],
                    },
                    include: ['consumer.test.tsx'],
                }),
            );
            writeFileSync(
                join(consumer, 'vitest.config.mjs'),
                `export default {
            test: { environment: 'jsdom', include: ['consumer.test.tsx'],
                server: { deps: { inline: ['${manifest.name}', '@mdxeditor/editor'] } } },
        };`,
            );
            execFileSync(
                process.execPath,
                [join(consumer, 'node_modules/typescript/bin/tsc'), '--noEmit'],
                { cwd: consumer, stdio: 'pipe' },
            );
            execFileSync(
                process.execPath,
                [
                    join(consumer, 'node_modules/vitest/vitest.mjs'),
                    'run',
                    '--configLoader',
                    'runner',
                    '--no-cache',
                ],
                { cwd: consumer, stdio: 'pipe' },
            );
            writeFileSync(
                join(consumer, 'bootstrap-provider-consumer.jsx'),
                readFileSync(join(root, 'scripts/fixtures/bootstrap-provider-consumer.jsx')),
            );
            writeFileSync(
                join(consumer, 'check-bootstrap-provider.mjs'),
                readFileSync(join(root, 'scripts/fixtures/check-bootstrap-provider.mjs')),
            );
            execFileSync(process.execPath, [join(consumer, 'check-bootstrap-provider.mjs')], {
                cwd: consumer,
                stdio: 'inherit',
            });
            console.log(
                `${manifest.name}: normal packed React ${peer.react} strict UI and client-bundle provider context passed`,
            );
        }
    } finally {
        rmSync(temporary, { recursive: true, force: true });
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    checkReactPeers();
}
