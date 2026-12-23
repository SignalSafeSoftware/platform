import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { statement } from '../scripts/platform-evidence.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const git = ref => execFileSync('git', ['rev-parse', ref], { encoding: 'utf8' }).trim();
const revision = git('HEAD');
const tree = git('HEAD^{tree}');
const cli = (...args) => execFileSync(process.execPath, ['scripts/private-provenance.mjs', ...args],
    { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, PATH: '' } }).trim();

function bundle(t) {
    const base = mkdtempSync(join(tmpdir(), 'platform-observe-'));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const directory = join(base, 'bundle');
    mkdirSync(directory);
    const context = {
        repository: 'SignalSafeSoftware/platform', repositoryID: '1505114249', ownerID: '274973613',
        revision, tree, runId: '12', runAttempt: '1', workflow: '.github/workflows/ci.yml', workflowID: '462029712',
        event: 'push', ref: 'refs/heads/main', conclusion: 'failure', artifacts: {},
    };
    const receipt = { revision, runId: '12', runAttempt: '1', publish: false, packages: [] };
    const scan = {
        project: 'SignalSafeSoftware_platform', scope: { branch: 'main' }, revision,
        revisionEvidence: { isMain: true, commit: { sha: revision } },
        task: { analysisId: 'scan', status: 'SUCCESS' }, analysisId: 'scan', qualityGate: { status: 'OK' },
        failures: ['open finding'], measures: { sca_count_any_issue: '1' }, dependencyRisks: [{ status: 'OPEN' }, { status: 'SAFE' }, { status: 'FIXED' }],
    };
    const artifacts = {};
    for (const slot of ['core', 'react', 'python']) {
        const items = artifacts[slot] = { 'revision.txt': revision + '\n' };
        const python = slot === 'python';
        const { name, version } = python
            ? { name: 'signalsafe-platform-core', version: /^version = "(.+)"$/m.exec(readFileSync('packages/core/python/pyproject.toml', 'utf8'))[1] }
            : JSON.parse(readFileSync('packages/' + slot + '/typescript/package.json'));
        const files = {};
        receipt.packages.push({ name, version, status: 'occupied', tag: name.replace('@signalsafe/', '') + '/v' + version, files });
        if (python) {
            items.SHA256SUMS = '';
            for (const suffix of ['-py3-none-any.whl', '.tar.gz']) {
                const filename = 'signalsafe_platform_core-' + version + suffix;
                items[filename] = 'test-' + suffix;
                files[filename] = { sha256: sha(items[filename]) };
                items.SHA256SUMS += files[filename].sha256 + '  ' + filename + '\n';
            }
        } else {
            const filename = 'signalsafe-platform-' + slot + '-' + version + '.tgz';
            items[filename] = 'test-' + slot;
            const integrity = 'sha512-' + createHash('sha512').update(items[filename]).digest('base64');
            items[filename + '.sri'] = integrity;
            files[filename] = { sha256: sha(items[filename]), integrity };
        }
    }
    function seal() {
        artifacts.receipt = { 'rehearsal.json': JSON.stringify(receipt) };
        artifacts.scan = { 'sonar-verification.json': JSON.stringify(scan) };
        let index = 0;
        for (const [slot, items] of Object.entries(artifacts)) {
            const cwd = join(base, slot);
            mkdirSync(cwd);
            for (const [name, bytes] of Object.entries(items)) {
                if (bytes === null) symlinkSync('other', join(cwd, name));
                else writeFileSync(join(cwd, name), bytes);
            }
            const file = join(directory, slot + '.zip');
            execFileSync('zip', ['-qy', file, ...Object.keys(items)], { cwd });
            context.artifacts[slot] = { id: String(++index), digest: 'sha256:' + sha(readFileSync(file)) };
        }
        const raw = JSON.stringify(context);
        writeFileSync(join(directory, 'context.json'), raw);
        return sha(raw);
    }
    return { directory, receipt, scan, artifacts, context, seal, output: join(base, 'observation') };
}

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
