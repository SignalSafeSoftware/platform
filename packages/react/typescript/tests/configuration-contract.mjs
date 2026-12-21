import assert from 'node:assert/strict';
import { test } from 'node:test';
import configuration from '../vitest.config.ts';

test('the owning suite preserves strict authored-source coverage and discovery', () => {
    assert.deepEqual(configuration.oxc, { jsx: { runtime: 'automatic', development: false } });
    assert.equal(configuration.test.environment, 'node');
    assert.equal(configuration.test.maxWorkers, 2);
    assert.deepEqual(configuration.test.setupFiles, ['tests/setup.ts']);
    assert.deepEqual(configuration.test.include, [
        'tests/**/*.test.ts',
        'tests/**/*.test.tsx',
        'tests/**/*.test.mjs',
    ]);
    assert.equal(configuration.test.coverage.provider, 'v8');
    assert.equal(configuration.test.coverage.allowExternal, true);
    assert.deepEqual(configuration.test.coverage.include, [
        'src/**/*.ts',
        'src/**/*.tsx',
        '../scripts/*.mjs',
    ]);
    assert.deepEqual(configuration.test.coverage.reporter, ['text', 'json', 'lcov']);
    assert.deepEqual(configuration.test.coverage.thresholds, {
        perFile: true,
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
    });
});
