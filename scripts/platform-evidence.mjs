import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, lstatSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { assertRehearsalReceipt, channel } from './release.mjs';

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

function contextFor(directory, pin, dispatch) {
    const expected = dispatch ? [...slots, 'candidate'] : slots;
    checkDirectory(directory, ['context.json', ...expected.map(slot => slot + '.zip')]);
    const raw = regularFile(join(directory, 'context.json'));
    assert(sha256(raw) === pin, 'Untrusted collection');
    const context = JSON.parse(raw);
    assert(raw.equals(Buffer.from(JSON.stringify(context))), 'Noncanonical context');
    const { revision, tree, runId, runAttempt, conclusion, artifacts } = context;
    assert.match(revision, /^[a-f0-9]{40}$/);
    assert.match(tree, /^[a-f0-9]{40}$/);
    assert(['success', 'failure'].includes(conclusion));
    exactNames(Object.keys(artifacts), [...expected]);
    const ids = expected.map(slot => artifacts[slot].id);
    assert.equal(new Set(ids).size, expected.length);
    for (const id of [runId, runAttempt, ...ids]) assert(typeof id === 'string' && /^[1-9]\d*$/.test(id));
    assert.deepEqual(context, {
        repository: 'SignalSafeSoftware/platform', repositoryID: '1513306190', ownerID: '274973613',
        revision, tree, runId, runAttempt, conclusion, artifacts,
        workflow: '.github/workflows/ci.yml', workflowID: '469885233', event: dispatch ? 'workflow_dispatch' : 'push', ref: 'refs/heads/main',
        ...(dispatch ? { approval: context.approval } : {}),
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

function git(...args) {
    return execFileSync('/usr/bin/git', ['--no-lazy-fetch', '--no-replace-objects', ...args], {
        env: {
            TMPDIR: tmpdir(), GIT_ALLOW_PROTOCOL: '',
            GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
        },
        stdio: 'pipe', maxBuffer: limit, timeout: 10000,
    });
}

function buildInputs({ revision, tree, workflow }, dispatch) {
    assert.equal(git('rev-parse', '--verify', revision + '^{tree}').toString().trim(), tree);
    const paths = [workflow, '.github/workflows/python.yml', '.github/actions/setup/action.yml',
        'yarn.lock', 'packages/core/python/uv.lock', 'package.json',
        'packages/core/typescript/package.json', 'packages/react/typescript/package.json', 'packages/core/python/pyproject.toml'];
    if (dispatch) paths.push('scripts/audit-dependencies.mjs', '.yarn/patches/picomatch-npm-4.0.7-2906b103fe.patch',
        'sonar-coverage.json', 'scripts/check-paths.mjs', 'scripts/release.mjs', 'scripts/release-policy.mjs', 'docs/release-baseline.json');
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

function sonarEvidence(bytes, revision, scan) {
    assert.equal(scan.project, 'SignalSafeSoftware_platform-successor');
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
    return reconstruct(directory, pin, false).claim;
}

function report(bytes) {
    const value = JSON.parse(bytes);
    assert(bytes.equals(Buffer.from(JSON.stringify(value))) ||
        bytes.equals(Buffer.from(JSON.stringify(value, null, 2) + '\n')), 'Noncanonical report');
    return value;
}

// Bound decompression and stream only the manifest to stdout. Never install or unpack candidate code.
export function inspectYarn(bytes, source) {
    const input = gunzipSync(bytes, { maxOutputLength: limit });
    const tar = (...args) => execFileSync('/usr/bin/tar', args, {
        input, env: { LC_ALL: 'C' }, stdio: 'pipe', maxBuffer: limit, timeout: 10000, encoding: 'utf8',
    });
    const files = tar('-tf', '-').trimEnd().split('\n');
    const modes = tar('-tvf', '-').trimEnd().split('\n');
    assert.equal(modes.length, files.length);
    assert(modes.every(line => line.startsWith('-rw-r--r--')), 'Expected regular non-executable files');
    assert.equal(new Set(files).size, files.length, 'Duplicate tar member');
    for (const file of files) {
        assert.match(file, /^package\/(?:LICENSE|README\.md|package\.json|(?:docs|dist)\/[A-Za-z0-9][A-Za-z0-9_./-]*)$/);
        assert(file.split('/').every(part => part && !part.startsWith('.')), 'Unsafe package path');
    }
    assert(files.includes('package/LICENSE') && files.some(file => file.startsWith('package/dist/')));
    const raw = tar('-xOf', '-', 'package/package.json');
    const manifest = JSON.parse(raw);
    assert.equal(raw, JSON.stringify(manifest, null, 2), 'Ambiguous Yarn manifest');
    assert.deepEqual(manifest, JSON.parse(source), 'Published manifest differs from source');
    assert.deepEqual(manifest.publishConfig, { access: 'public' });
    for (const hook of ['preinstall', 'install', 'postinstall']) assert(!Object.hasOwn(manifest.scripts, hook));
    return files.sort();
}

export function dispatchEvidence(directory, pin, candidate) {
    const evidence = reconstruct(directory, pin, true);
    const { packages, context } = evidence.claim.predicate;
    const pkg = packages.find(item => item.name + '@' + item.version === candidate);
    assert(pkg && pkg.slot !== 'python', 'Expected a Yarn candidate');
    const previous = JSON.parse(evidence.inputs['docs/release-baseline.json'])[pkg.name];
    const prior = JSON.parse(git('cat-file', 'blob', context.revision + '^1:packages/' + pkg.slot + '/typescript/package.json'));
    assert.equal(prior.name, pkg.name);
    assert.notEqual(prior.version, pkg.version, 'Expected a version change in the merged revision');
    assert.deepEqual(evidence.receipt.packages.find(item => item.name === pkg.name).previous, previous);
    assert.match(previous.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
    const [file] = pkg.files;
    const bytes = members(directory, context, 'candidate', [file.name])[file.name];
    assert.equal(sha256(bytes), file.digest.sha256, 'Candidate differs from tested bytes');
    const files = inspectYarn(bytes, evidence.inputs['packages/' + pkg.slot + '/typescript/package.json']);
    evidence.claim.predicate.candidate = { name: candidate, files };
    return { ...evidence, pkg, previous, priorVersion: prior.version };
}

function reconstruct(directory, pin, dispatch) {
    const context = contextFor(directory, pin, dispatch);
    const { inputs, hashes, yarn } = buildInputs(context, dispatch);
    const raw = members(directory, context, 'receipt', ['rehearsal.json'])['rehearsal.json'];
    const receipt = report(raw);
    assertRehearsalReceipt(receipt);
    assert(receipt.revision === context.revision &&
        receipt.runId === context.runId && receipt.runAttempt === context.runAttempt, 'Wrong rehearsal receipt');
    assert.equal(receipt.packages.length, 3);
    const packages = receipt.packages.map((pkg, i) => subjects(directory, context, slots[i], pkg, inputs));
    const scan = members(directory, context, 'scan', ['sonar-verification.json'])['sonar-verification.json'];
    const inventory = report(scan);
    const sonar = sonarEvidence(scan, context.revision, inventory);
    const claim = {
        _type: 'https://in-toto.io/Statement/v1',
        subject: packages.flatMap(pkg => pkg.files.map(({ name, digest }) => ({ name, digest }))),
        predicateType: dispatch ? 'https://github.com/SignalSafeSoftware/platform/private-build/v1'
            : 'https://github.com/SignalSafeSoftware/platform/private-rehearsal/v1',
        predicate: { publish: false, contextSHA256: pin, context, inputs: hashes, yarn,
            receiptSHA256: sha256(raw), sonar, packages },
    };
    return { claim, receipt, inventory, inputs };
}
