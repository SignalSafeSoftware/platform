import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { dispatchEvidence, inspectYarn } from '../scripts/platform-evidence.mjs';
import { checkTimes, qualify, requireUpgrade, reviewStatement } from '../scripts/private-release.mjs';
import { keyId, sign } from '../scripts/private-signature.mjs';
import { bundle, sha } from './platform-fixture.mjs';

const root = process.cwd();
const cli = (...args) => execFileSync(process.execPath, [join(root, 'scripts/verify-private-release.mjs'), ...args],
    { encoding: 'utf8', stdio: 'pipe', env: { PATH: '' } });
const digest = value => sha(JSON.stringify(value));
const save = (file, value) => writeFileSync(file, JSON.stringify(value));
const scratch = mkdtempSync(join(tmpdir(), 'release-source-'));
const source = {};
const previews = [];
const manifest = 'packages/core/typescript/package.json';
const eligibleFiles = ['scripts/release.mjs'];
const repository = 'SignalSafeSoftware/platform';
const baseline = JSON.parse(readFileSync('docs/release-baseline.json'))['@signalsafe/platform-core'];
const reports = JSON.parse(readFileSync('sonar-coverage.json')).reports;
const builder = generateKeyPairSync('ed25519');
const reviewer = generateKeyPairSync('ed25519');
const publicDER = pair => pair.publicKey.export({ type: 'spki', format: 'der' }).toString('base64');

const files = ['package/LICENSE', 'package/dist/index.js', 'package/package.json'];
function archive(entries) {
    return execFileSync('/usr/bin/tar', ['-czf', '-', ...entries], { env: { COPYFILE_DISABLE: '1' } });
}

// Synthetic Git objects in an isolated temporary repository, with no branches or remote.
before(() => {
    process.chdir(scratch);
    const git = (...args) => execFileSync('/usr/bin/git', ['-c', 'user.name=fixture', '-c', 'user.email=test@example.invalid', ...args],
        { encoding: 'utf8', env: { TMPDIR: tmpdir(), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } }).trim();
    git('init', '--quiet', '--object-format=sha1');
    for (const path of ['.github/workflows/ci.yml', '.github/workflows/python.yml', '.github/actions/setup/action.yml',
        'package.json', 'yarn.lock', 'packages/core/python/uv.lock', manifest, 'packages/core/python/pyproject.toml',
        'packages/react/typescript/package.json', 'scripts/release.mjs', 'docs/release-baseline.json', 'sonar-coverage.json']) {
        mkdirSync(dirname(path), { recursive: true });
        copyFileSync(join(root, path), path);
    }
    git('add', '.');
    const prior = git('commit-tree', git('write-tree'), '-m', 'before');
    mkdirSync('package/dist', { recursive: true });
    writeFileSync(files[0], 'fixture');
    writeFileSync(files[1], 'export {};');
    for (const suffix of ['alpha', 'beta', 'next', 'rc', 'stable']) {
        const stable = suffix === 'stable';
        const version = stable ? '97.0.0' : '97.0.0-' + suffix + '.1';
        const project = { ...JSON.parse(readFileSync(manifest)), version };
        save(manifest, project);
        writeFileSync(files[2], JSON.stringify(project, null, 2));
        for (const path of files) chmodSync(path, 0o644);
        git('add', manifest);
        const tree = git('write-tree');
        const revision = git('commit-tree', tree, '-p', prior, '-m', 'after');
        const candidate = { tree, revision, version, archives: { core: archive(files) },
            label: suffix === 'rc' ? 'next' : suffix };
        if (stable) Object.assign(source, candidate);
        else previews.push(candidate);
    }
});

after(() => {
    process.chdir(root);
    rmSync(scratch, { recursive: true, force: true });
});

const closed = { key: '00000000-0000-0000-0000-000000000001', vulnerabilityId: 'CVE-2026-1000',
    status: 'SAFE', withdrawn: true, release: { packageUrl: 'pkg:npm/example@1.0.0' } };

function inventory(scan, now) {
    const date = new Date(now - 4000).toISOString();
    Object.assign(scan.revisionEvidence, { analysisDate: date, name: 'main',
        status: { qualityGateStatus: 'OK', bugs: 0, codeSmells: 0, vulnerabilities: 0 } });
    Object.assign(scan.qualityGate, { ignoredConditions: false, conditions: [{ status: 'OK' }] });
    Object.assign(scan.task, { id: 'task', warningCount: 0, warnings: [], componentKey: scan.project, branch: 'main', executedAt: date });
    Object.assign(scan, {
        taskId: 'task', generatedBy: 'signalsafe-sonar-verifier', formatVersion: 1, queriedAt: date,
        issues: [], failures: [], dependencyRisks: [structuredClone(closed), { status: 'FIXED' }], coverageInventory: { eligibleFiles, reportedFiles: eligibleFiles, reports },
        inventoryEvidence: {
            code: 'paginated active statuses including Accepted', hotspots: 'explicit count and review measures',
            dependencies: 'explicit overall/new counts and paginated unfiltered risk statuses including Accepted',
        },
    });
    for (const prefix of ['', 'new_']) {
        for (const [name, value] of Object.entries({ uncovered_conditions: '0', uncovered_lines: '0', coverage: '100.0',
            lines_to_cover: '15', conditions_to_cover: '7', security_hotspots: '0', security_hotspots_to_review_status: '0',
            sca_count_any_issue: '0' })) scan.measures[prefix + name] = value;
    }
}

function fixture(t, mutate = () => {}, release = source) {
    const b = bundle(t, release);
    const approval = release.label === 'stable' ? 'production' : 'prerelease';
    const { directory, receipt, artifacts, context, scan } = b;
    const { revision, runId } = context;
    const now = Date.now();
    const pkg = receipt.packages[0];
    pkg.status = 'unpublished';
    pkg.previous = baseline;
    const candidate = pkg.name + '@' + pkg.version;
    const [file] = Object.keys(pkg.files);
    artifacts.candidate = { [file]: artifacts.core[file] };
    context.event = 'workflow_dispatch';
    context.conclusion = 'success';
    const labels = [{ name: 'release:' + release.label }];
    const repo = { full_name: repository };
    context.approval = {
        actorId: '13615806', actor: 'owner', triggeringActor: 'owner', createdAt: new Date(now - 8000).toISOString(),
        pull: { number: 7, merged: true, merge_commit_sha: revision, base: { ref: 'main', repo }, head: { repo }, labels },
        jobs: ['core on Node 22', 'core on Node 24', 'react on Node 24', 'react on Node 26',
            'Combined coverage and dependency audit', 'Required migration checks', 'Check label and owner approval (publishing paused)',
            ...['checks', 'latest checks'].flatMap(kind => [12, 13, 14, 15].map(n => 'python / ' + kind + ' (3.' + n + ')'))].sort(),
    };
    inventory(scan, now);
    mutate(b);
    const contextSHA256 = b.seal();
    const { claim } = dispatchEvidence(directory, contextSHA256, candidate);
    const proofs = b.output;
    const ledger = proofs + '-ledger';
    mkdirSync(proofs);
    mkdirSync(ledger, { mode: 0o700 });
    const policy = {
        audience: 'https://github.com/SignalSafeSoftware/platform/private-verification/v1',
        builder: publicDER(builder), reviewer: publicDER(reviewer), validFrom: now - 60000, validUntil: now + 600000,
        revoked: [], ledger: realpathSync(ledger), candidate, approval, pull: 7, revision, runId,
        withdrawnSHA256: digest([closed]), filesSHA256: digest(files), inputsSHA256: digest(claim.predicate.inputs), eligibleSHA256: digest(eligibleFiles), contextSHA256,
    };
    const observations = {
        observedAt: now - 1000, grantsAt: now - 5000, main: revision, repository, visibility: 'private', protected: true,
        pull: 7, labels, runId, candidate, approval, baseline, channelVersion: release.label === 'stable' ? baseline.version : null,
        reservation: { state: 'pending', candidate, revision, runId },
        existingVersionsForCandidate: [], existingGitTagsForCandidate: [], findings: [], warnings: [],
        reviews: ['source-policy', 'installed-consumers', 'license', 'disclosure', 'security'],
        source: 'authenticated-registry-management-ui', complete: true,
        publishers: receipt.packages.map(({ name }, i) => ({
            package: name, registry: i === 2 ? 'pypi' : 'npm', owner: 'SignalSafeSoftware', repository: 'platform',
            workflow: 'ci.yml', environment: i === 2 ? 'pypi' : 'npm', permissions: [i === 2 ? 'upload' : 'createPackage'],
        })),
    };
    function signed(change = () => {}) {
        const state = structuredClone({ policy, observations, claim });
        change(state);
        const build = sign(state.claim, builder.privateKey);
        const review = reviewStatement(state.claim, build, state.policy, state.observations);
        save(join(proofs, 'build.json'), build);
        save(join(proofs, 'observations.json'), state.observations);
        save(join(proofs, 'review.json'), sign(review, reviewer.privateKey));
        save(proofs + '.json', state.policy);
        return [directory, proofs, proofs + '.json', digest(state.policy), ledger];
    }
    return { signed, ledger, directory, policy, proofs };
}

test('even a fully signed successful dispatch ends on hold and cannot be reused', t => {
    const { signed, ledger } = fixture(t);
    const args = signed();
    const result = JSON.parse(cli(...args));
    assert.equal(result.verifiedPrivateEvidence, true);
    assert.equal(result.publish, false);
    assert.equal(result.staged, false);
    assert.equal(result.decision, 'hold');
    assert.equal(result.tag, 'latest');
    assert.equal(result.file.digest.sha256, sha(source.archives.core));
    assert.deepEqual(JSON.parse(readFileSync(join(ledger, 'platform-12.json'))), result);
    assert.throws(() => cli(...args), /Publishing remains paused/);
    assert.throws(() => cli(...args, 'publish'));
    assert.throws(() => qualify(...args), { code: 'EEXIST' });
});

test('both roles must authenticate the same claim under one externally pinned policy', t => {
    const { signed, proofs, ledger } = fixture(t);
    const args = signed();
    assert.throws(() => qualify(...args.with(3, '0'.repeat(64))), /Untrusted policy/);
    copyFileSync(join(proofs, 'build.json'), join(proofs, 'review.json'));
    assert.throws(() => qualify(...args), /signature envelope/);
    const observation = readFileSync(join(proofs, 'observations.json'));
    signed();
    writeFileSync(join(proofs, 'observations.json'), Buffer.concat([observation, Buffer.from('\n')]));
    assert.throws(() => qualify(...args), /exact JSON/);
    chmodSync(ledger, 0o755);
    assert.throws(() => qualify(...signed()), /Unsafe private ledger/);
    chmodSync(ledger, 0o700);
    writeFileSync(join(ledger, 'candidate-' + sha('@signalsafe/platform-core@97.0.0') + '.json'), 'reserved');
    assert.throws(() => qualify(...signed()), { code: 'EEXIST' });
    assert(!existsSync(join(ledger, 'platform-12.json')));
});

test('even signed evidence must satisfy local policy, protected main and exact inventory', t => {
    const { signed } = fixture(t);
    for (const change of [
        x => { x.policy.reviewer = x.policy.builder; }, x => { x.policy.revoked.push(keyId(builder.publicKey)); },
        x => { x.policy.validUntil = Date.now(); }, x => { x.policy.publish = true; },
        x => { x.policy.revision = '0'.repeat(40); }, x => { x.policy.approval = 'prerelease'; },
        x => { x.policy.inputsSHA256 = ''; }, x => { x.policy.eligibleSHA256 = ''; },
        x => { x.policy.filesSHA256 = ''; }, x => { x.policy.ledger = '/tmp'; }, x => { x.claim.predicate.publish = true; },
        x => { x.observations.protected = false; }, x => { x.observations.reservation.state = 'abandoned'; },
        x => { x.observations.channelVersion = null; }, x => { x.observations.channelVersion = '97.0.1'; }, x => { x.observations.complete = false; },
        x => { x.observations.grantsAt = Date.now() + 5000; }, x => { x.observations.observedAt = Date.now() + 5000; },
        x => { x.observations.grantsAt = Date.now() - 604800001; }, x => { x.observations.publishers.pop(); },
        x => { x.observations.publishers[0].permissions.push('manageDistTags'); },
        x => { x.observations.existingVersionsForCandidate.push('97.0.0'); },
        x => { x.observations.labels = []; }, x => { x.observations.warnings.push('warning'); },
    ]) assert.throws(() => qualify(...signed(change)), assert.AssertionError, String(change));
});

test('a reviewed withdrawal requires an unambiguous versioned npm package URL', t => {
    for (const url of ['pkg:npm/@org/name@1.0.0', 'pkg:npm/%40org/name@1.0.0', 'pkg:npm/name@1.0.0@other']) {
        const risk = { ...closed, release: { packageUrl: url } };
        const { signed } = fixture(t, b => { b.scan.dependencyRisks[0] = risk; });
        const args = signed(({ policy }) => { policy.withdrawnSHA256 = digest([risk]); });
        if (url.endsWith('@other')) assert.throws(() => qualify(...args), assert.AssertionError);
        else assert.equal(qualify(...args).publish, false);
    }
});

test('a passing gate cannot rescue failed checks, incomplete coverage or unresolved risks', t => {
    for (const change of [
        b => { b.context.conclusion = 'failure'; }, b => { b.context.approval.jobs.pop(); },
        b => { b.context.approval.jobs[1] = b.context.approval.jobs[0]; },
        b => { b.context.approval.actorId = '0'; }, b => { b.receipt.packages[0].status = 'occupied'; },
        b => { b.scan.revisionEvidence.status.bugs = 1; }, b => { b.scan.qualityGate.ignoredConditions = true; },
        b => { b.scan.measures.new_uncovered_conditions = '1'; }, b => { b.scan.coverageInventory.reportedFiles = []; },
        b => { b.scan.dependencyRisks[0].withdrawn = false; }, b => { b.scan.dependencyRisks[0].vulnerabilityId = 'CVE-2026-2000'; },
        b => { b.scan.task.warningCount = 1; }, b => { b.scan.issues.push({ status: 'ACCEPTED' }); },
        b => { b.scan.dependencyRisks.push({ status: 'OPEN' }); b.scan.measures.sca_count_any_issue = '1'; },
    ]) {
        const { signed } = fixture(t, change);
        assert.throws(() => qualify(...signed()), assert.AssertionError, String(change));
    }
    assert.throws(() => fixture(t, b => { b.artifacts.candidate[Object.keys(b.artifacts.candidate)[0]] = 'other'; }), /Candidate differs/);
    const { directory, policy } = fixture(t);
    const react = JSON.parse(readFileSync('packages/react/typescript/package.json'));
    assert.throws(() => dispatchEvidence(directory, policy.contextSHA256, react.name + '@' + react.version), /version change/);
    assert.throws(() => dispatchEvidence(directory, policy.contextSHA256, 'unknown'), /Yarn candidate/);
    assert.throws(() => dispatchEvidence(directory, policy.contextSHA256, 'signalsafe-platform-core@0.6.0'), /Yarn candidate/);
});

test('version floor is strict across stable and prerelease channels', () => {
    const sequence = ['1.0.0', '1.0.1-alpha.1', '1.0.1-alpha.10', '1.0.1-beta.2', '1.0.1-next.0', '1.0.1-rc.1', '1.0.1'];
    for (const [index, version] of sequence.entries()) {
        assert.throws(() => requireUpgrade(version, version));
        if (index) {
            requireUpgrade(version, sequence[index - 1]);
            assert.throws(() => requireUpgrade(sequence[index - 1], version));
        }
    }
});

test('grant age, dispatch and decision boundaries reject future, stale or expired evidence', () => {
    const now = Date.now();
    const policy = { validFrom: now - 90000000, validUntil: now + 1 };
    const check = (decisionAge, grantsAge, runAge = 600000) =>
        checkTimes(policy, now - runAge, now - decisionAge, now - grantsAge, now);
    check(300000, 604800000);
    check(0, 604799999);
    assert.throws(() => check(0, 604800001), /publisher inventory/);
    assert.throws(() => check(0, -1), /publisher inventory/);
    assert.throws(() => check(-1, 0), /decision/);
    assert.throws(() => check(300001, 400000), /decision/);
    assert.throws(() => check(500, 600, 86400000), /dispatch/);
});

test('Yarn inspection independently rejects duplicate names, links, unreviewed and mismatched content', () => {
    const expected = readFileSync(manifest);
    // Distinct files prevent GNU tar from encoding the second occurrence as a hard link.
    mkdirSync('alternate/package', { recursive: true });
    copyFileSync(files[0], join('alternate', files[0]));
    const duplicate = archive([...files, '-C', 'alternate', files[0]]);
    assert.throws(() => inspectYarn(duplicate, expected), /Duplicate tar member/);
    const link = 'package/dist/link.js';
    symlinkSync('index.js', link);
    const linked = archive([...files, link]);
    assert.throws(() => inspectYarn(linked, expected), /Expected regular non-executable files/);
    assert.throws(() => inspectYarn(archive([...files, 'package.json']), expected));
    assert.throws(() => inspectYarn(source.archives.core, '{}'), /manifest differs/);
});

test('each prerelease label verifies under its own approval and remains paused', t => {
    for (const preview of previews) {
        const { signed } = fixture(t, undefined, preview);
        assert.throws(() => qualify(...signed(({ policy, observations }) => {
            policy.approval = observations.approval = 'production';
        })), assert.AssertionError);
        const result = qualify(...signed());
        assert.equal(result.tag, preview.label);
        assert.equal(result.publish, false);
    }
});
