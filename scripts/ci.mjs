import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function normalizeCoverage(root, revision) {
  assert.equal(execFileSync('/usr/bin/git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), revision);
  const actualRoot = realpathSync(root);
  for (const filename of ['lcov.info', 'configuration.lcov']) {
    const report = path.join(actualRoot, 'typescript/coverage', filename);
    const original = readFileSync(report, 'utf8').split('\n');
    let sources = 0;
    const normalized = original.map((line) => {
      if (!line.startsWith('SF:')) return line;
      const resolved = realpathSync(path.resolve(actualRoot, 'typescript', line.slice(3)));
      const relative = path.relative(actualRoot, resolved);
      assert.ok(relative && !relative.split(path.sep).includes('..'));
      sources += 1;
      return `SF:${relative.split(path.sep).join('/')}`;
    });
    assert.ok(sources > 0, `${filename} contains no source records`);
    assert.deepEqual(normalized.filter((line) => !line.startsWith('SF:')), original.filter((line) => !line.startsWith('SF:')));
    writeFileSync(report, normalized.join('\n'));
  }
  mkdirSync(path.join(actualRoot, 'coverage'), { recursive: true });
  writeFileSync(path.join(actualRoot, 'coverage/typescript-revision.txt'), `${revision}\n`);
}

export function verifyRelease(tag, version, revision, defaultRevision) {
  assert.equal(tag, `ts-v${version}`, 'Release tag/version mismatch');
  assert.match(revision, /^[0-9a-f]{40}$/, 'Missing checkout revision');
  assert.equal(revision, defaultRevision, 'Release must qualify the current default revision');
}
