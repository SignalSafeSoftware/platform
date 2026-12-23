import assert from 'node:assert/strict';
import { qualify } from './private-release.mjs';

try {
    const args = process.argv.slice(2);
    assert.equal(args.length, 5);
    console.log(JSON.stringify(qualify(...args)));
} catch {
    console.error('Private release verification failed. Publishing remains paused.');
    process.exitCode = 1;
}
