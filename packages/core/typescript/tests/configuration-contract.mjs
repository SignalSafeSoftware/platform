import assert from 'node:assert/strict';
import { test } from 'node:test';
import config from '../vitest.config.ts';

test('all runtime files retain complete per-file native coverage', () => {
    assert.equal(config.test.coverage.provider, 'v8');
    assert.deepEqual(config.test.coverage.include, ['src/**/*.ts']);
    assert.ok(config.test.coverage.reporter.includes('lcov'));
    assert.deepEqual(config.test.coverage.thresholds, {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
        perFile: true,
    });
});
