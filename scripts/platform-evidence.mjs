import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, lstatSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { channel } from './release.mjs';

const slots = ['core', 'react', 'python', 'receipt', 'scan'];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const limit = 16 * 1024 * 1024;

function exactNames(names, expected) {
    assert.deepEqual(names.sort(), expected.sort(), 'Unexpected evidence files');
}

export function regularFile(path) {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
        const info = fstatSync(fd);
        assert(info.isFile() && info.size > 0 && info.size <= limit, 'Invalid evidence file');
        return readFileSync(fd);
    } finally {
        closeSync(fd);
    }
}

export function checkDirectory(directory, expected) {
    assert(lstatSync(directory).isDirectory(), 'Expected an evidence directory');
    exactNames(readdirSync(directory), expected);
}

function contextFor(directory, pin) {
    checkDirectory(directory, ['context.json', ...slots.map(slot => slot + '.zip')]);
    const raw = regularFile(join(directory, 'context.json'));
    assert(sha256(raw) === pin, 'Untrusted collection');
    const context = JSON.parse(raw);
    const { revision, tree, runId, runAttempt, conclusion, artifacts } = context;
    assert.match(revision, /^[a-f0-9]{40}$/);
    assert.match(tree, /^[a-f0-9]{40}$/);
    assert(['success', 'failure'].includes(conclusion));
    exactNames(Object.keys(artifacts), [...slots]);
    const ids = slots.map(slot => artifacts[slot].id);
    assert.equal(new Set(ids).size, slots.length);
    for (const id of [runId, runAttempt, ...ids]) assert(typeof id === 'string' && /^[1-9]\d*$/.test(id));
    assert.deepEqual(context, {
        repository: 'SignalSafeSoftware/platform', repositoryID: '1505114249', ownerID: '274973613',
        revision, tree, runId, runAttempt, conclusion, artifacts,
        workflow: '.github/workflows/ci.yml', workflowID: '462029712', event: 'push', ref: 'refs/heads/main',
    });
    return context;
}

// Read selected members only, from a private copy of the authenticated bytes. Never unpack into a checkout.
function members(directory, context, slot, names) {
    const bytes = regularFile(join(directory, slot + '.zip'));
    const artifact = context.artifacts[slot];
    assert.deepEqual(artifact, { id: artifact.id, digest: 'sha256:' + sha256(bytes) }, 'Changed GitHub artifact');
    const cwd = mkdtempSync(join(tmpdir(), 'platform-zip-'));
    try {
        writeFileSync(join(cwd, 'input.zip'), bytes, { flag: 'wx', mode: 0o600 });
        const unzip = (mode, ...args) => execFileSync('/usr/bin/unzip', [mode, 'input.zip', ...args],
            { cwd, env: { LC_ALL: 'C' }, stdio: 'pipe', maxBuffer: limit, timeout: 10000 });
        // Info-ZIP's long listing includes Unix file type and uncompressed length.
        const entries = unzip('-Zl').toString().trimEnd().split('\n').slice(2, -1);
        assert.equal(entries.length, names.length);
        for (const line of entries) {
            const [mode, version, host, size] = line.split(/\s+/, 4);
            assert.match(mode, /^-[rwx-]{9}$/, 'Expected regular ZIP member');
            assert.match(version, /^\d+\.\d+$/);
            assert.equal(host, 'unx');
            assert.match(size, /^\d+$/);
            assert(Number(size) <= limit, 'Oversized ZIP member');
        }
        exactNames(unzip('-Z1').toString().trimEnd().split('\n'), [...names]);
        return Object.fromEntries(names.map(name => [name, unzip('-p', name)]));
    } finally {
        rmSync(cwd, { recursive: true });
    }
}

function buildInputs({ revision, tree, workflow }) {
    const git = (...args) => execFileSync('/usr/bin/git', ['--no-lazy-fetch', '--no-replace-objects', ...args], {
        env: {
            TMPDIR: tmpdir(), GIT_ALLOW_PROTOCOL: '',
            GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
        },
        stdio: 'pipe', maxBuffer: limit, timeout: 10000,
    });
    assert.equal(git('rev-parse', '--verify', revision + '^{tree}').toString().trim(), tree);
    const paths = [workflow, '.github/workflows/python.yml', '.github/actions/setup/action.yml',
        'yarn.lock', 'packages/core/python/uv.lock', 'package.json',
        'packages/core/typescript/package.json', 'packages/react/typescript/package.json', 'packages/core/python/pyproject.toml'];
    const inputs = Object.fromEntries(paths.map(path => [path, git('cat-file', 'blob', revision + ':' + path)]));
    return {
        hashes: Object.fromEntries(paths.map(path => [path, sha256(inputs[path])])),
        yarn: JSON.parse(inputs['package.json']).packageManager,
        inputs,
    };
}

function distribution(slot, pkg, inputs) {
    const { name, version, status, tag } = pkg;
    assert(['occupied', 'unpublished'].includes(status));
    assert.equal(tag, name.replace('@signalsafe/', '') + '/v' + version);
    if (slot === 'python') {
        assert.equal(name, 'signalsafe-platform-core');
        assert.match(version, /^\d+\.\d+\.\d+$/);
        const project = inputs['packages/core/python/pyproject.toml'].toString().split('[project]\n')[1];
        assert(project.startsWith('name = "' + name + '"\nversion = "' + version + '"\n'));
        const stem = 'signalsafe_platform_core-' + version;
        return { registry: 'https://pypi.org', files: [stem + '-py3-none-any.whl', stem + '.tar.gz'], sidecar: 'SHA256SUMS' };
    }
    const source = JSON.parse(inputs['packages/' + slot + '/typescript/package.json']);
    assert.equal(name, '@signalsafe/platform-' + slot);
    assert.equal(source.name, name);
    assert.equal(source.version, version);
    const filename = 'signalsafe-platform-' + slot + '-' + version + '.tgz';
    return { registry: 'https://registry.npmjs.org', channel: channel(version), files: [filename], sidecar: filename + '.sri' };
}

function subjects(directory, context, slot, pkg, inputs) {
    const { files, sidecar, ...target } = distribution(slot, pkg, inputs);
    exactNames(Object.keys(pkg.files), [...files]);
    const contents = members(directory, context, slot, [...files, sidecar, 'revision.txt']);
    assert(contents['revision.txt'].equals(Buffer.from(context.revision + '\n')), 'Wrong producer revision');
    const npm = slot !== 'python';
    const result = files.map(name => {
        const bytes = contents[name];
        const digest = { sha256: sha256(bytes) };
        assert(bytes.length && pkg.files[name].sha256 === digest.sha256, 'Artifact checksum mismatch');
        if (npm) {
            const hash = createHash('sha512').update(bytes).digest();
            digest.sha512 = hash.toString('hex');
            const sri = 'sha512-' + hash.toString('base64');
            assert(pkg.files[name].integrity === sri && contents[sidecar].toString() === sri, 'Yarn integrity mismatch');
        }
        return { name, digest, size: bytes.length };
    });
    if (!npm) {
        const sums = result.map(file => file.digest.sha256 + '  ' + file.name + '\n').join('');
        assert(contents[sidecar].toString() === sums, 'Python integrity mismatch');
    }
    return { slot, name: pkg.name, version: pkg.version, status: pkg.status, ...target, files: result };
}

function sonarEvidence(bytes, revision) {
    const scan = JSON.parse(bytes);
    assert.equal(scan.project, 'SignalSafeSoftware_platform');
    assert.deepEqual(scan.scope, { branch: 'main' });
    assert(scan.revision === revision && scan.revisionEvidence.isMain === true && scan.revisionEvidence.commit.sha === revision);
    assert(scan.analysisId && scan.task.analysisId === scan.analysisId && scan.task.status === 'SUCCESS');
    assert(Array.isArray(scan.failures) && typeof scan.qualityGate.status === 'string');
    const findings = scan.dependencyRisks.filter(({ status }) => {
        assert(['OPEN', 'CONFIRMED', 'ACCEPTED', 'SAFE', 'FIXED'].includes(status), 'Unknown dependency status');
        return status !== 'SAFE' && status !== 'FIXED';
    }).length;
    assert.equal(scan.measures.sca_count_any_issue, String(findings), 'Incomplete dependency inventory');
    return { sha256: sha256(bytes), analysis: scan.analysisId, gate: scan.qualityGate.status,
        dependencyFindings: findings, inventoryFailures: scan.failures.length };
}

export function statement(directory, pin) {
    const context = contextFor(directory, pin);
    const { inputs, hashes, yarn } = buildInputs(context);
    const raw = members(directory, context, 'receipt', ['rehearsal.json'])['rehearsal.json'];
    const receipt = JSON.parse(raw);
    assert(receipt.publish === false && receipt.revision === context.revision &&
        receipt.runId === context.runId && receipt.runAttempt === context.runAttempt, 'Wrong rehearsal receipt');
    assert.equal(receipt.packages.length, 3);
    const packages = receipt.packages.map((pkg, i) => subjects(directory, context, slots[i], pkg, inputs));
    const scan = members(directory, context, 'scan', ['sonar-verification.json'])['sonar-verification.json'];
    const sonar = sonarEvidence(scan, context.revision);
    return {
        _type: 'https://in-toto.io/Statement/v1',
        subject: packages.flatMap(pkg => pkg.files.map(({ name, digest }) => ({ name, digest }))),
        predicateType: 'https://github.com/SignalSafeSoftware/platform/private-rehearsal/v1',
        predicate: { publish: false, contextSHA256: pin, context, inputs: hashes, yarn,
            receiptSHA256: sha256(raw), sonar, packages },
    };
}
