import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { statement } from '../scripts/platform-evidence.mjs';

import { bundle, revision, sha } from './platform-fixture.mjs';

const cli = (...args) => execFileSync(process.execPath, ['scripts/private-provenance.mjs', ...args],
    { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, PATH: '' } }).trim();

test('CLI signs all four files offline, preserving the failed run and withholding publication', t => {
    const { directory, output, seal } = bundle(t);
    const pin = seal();
    const id = cli('observe', directory, pin, output);
    assert.match(id, /^[a-f0-9]{64}$/);
    assert.deepEqual(readdirSync(output).sort(), ['observer.der', 'statement.dsse.json']);
    assert.deepEqual(JSON.parse(cli('verify', directory, pin, output, id)), {
        verifiedObservation: true, publish: false, revision, conclusion: 'failure', dependencyFindings: 1, files: 4,
    });
    assert.throws(() => cli('observe', directory, pin, output));
    assert.throws(() => cli('verify', directory, pin, output, '0'.repeat(64)));
    assert.throws(() => cli('verify', directory, pin, output));
    assert.throws(() => cli('publish', directory, pin, output));
    writeFileSync(join(output, 'extra'), 'unexpected');
    assert.throws(() => cli('verify', directory, pin, output, id));
    assert.throws(() => statement(directory, '0'.repeat(64)), /Untrusted/);
    writeFileSync(join(directory, 'core.zip'), 'replacement');
    assert.throws(() => statement(directory, pin), /Changed GitHub artifact/);
});

test('an offline external signer supplies only the public key and detached signature', t => {
    const { directory, output, seal } = bundle(t);
    const pin = seal();
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const keyFile = output + '.der';
    const request = output + '.pae';
    const signature = output + '.sig';
    const key = publicKey.export({ format: 'der', type: 'spki' });
    writeFileSync(keyFile, key);
    cli('request', directory, pin, request);
    assert.throws(() => cli('request', directory, pin, request));
    writeFileSync(signature, sign(null, readFileSync(request), privateKey));
    assert.throws(() => cli('attach', directory, pin, output, keyFile, '0'.repeat(64), signature));
    assert.equal(cli('attach', directory, pin, output, keyFile, sha(key), signature), sha(key));
    assert.equal(JSON.parse(cli('verify', directory, pin, output, sha(key))).publish, false);
    const link = output + '.link';
    symlinkSync(output, link);
    assert.throws(() => cli('verify', directory, pin, link, sha(key)));
});

test('a matching ZIP digest alone cannot establish the source, run, package or scan', t => {
    const cases = [
        b => { b.context.tree = '0'.repeat(40); },
        b => { b.context.repositoryID = '1'; },
        b => { b.receipt.runAttempt = '2'; },
        b => { b.receipt.publish = true; },
        b => { b.receipt.packages[0].name = '@signalsafe/other'; },
        b => { b.artifacts.python['revision.txt'] = 'stale'; },
        b => { b.artifacts.python.SHA256SUMS = 'wrong'; },
        b => { delete b.artifacts.python[Object.keys(b.receipt.packages[2].files)[1]]; },
        b => { b.artifacts.react.extra = 'unexpected'; },
        b => { b.artifacts.core['revision.txt'] = null; },
        b => { b.artifacts.core[Object.keys(b.receipt.packages[0].files)[0]] = 'repacked'; },
        b => { Object.values(b.receipt.packages[1].files)[0].integrity = 'changed'; },
        b => { b.scan.dependencyRisks[0].status = 'UNKNOWN'; },
        b => { b.scan.revision = 'stale'; },
        b => { b.scan.measures.sca_count_any_issue = null; },
        b => { b.scan.measures.sca_count_any_issue = '0'; },
    ];
    for (const change of cases) {
        const b = bundle(t);
        change(b);
        const pin = b.seal();
        assert.throws(() => statement(b.directory, pin), String(change));
    }
});
