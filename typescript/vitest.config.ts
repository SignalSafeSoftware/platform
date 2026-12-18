import { defineConfig } from 'vitest/config';
export default defineConfig({
    oxc: { jsx: { runtime: 'automatic', development: false } },
    test: {
        environment: 'node',
        maxWorkers: 2,
        setupFiles: ['tests/setup.ts'],
        include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx', 'tests/**/*.test.mjs'],
        coverage: {
            provider: 'v8',
            exclude: ['src/**/*.d.ts'],
            allowExternal: true,
            include: ['src/**/*.ts', 'src/**/*.tsx', '../scripts/*.mjs'],
            reporter: ['text', 'json', 'lcov'],
            thresholds: {
                perFile: true,
                statements: 100,
                branches: 100,
                functions: 100,
                lines: 100,
            },
        },
    },
});
