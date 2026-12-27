import { authority } from '../scripts/private-decision.mjs';
import { compareNames, patchPath, profile } from '../scripts/private-profile.mjs';
import { verifyTransfer } from '../scripts/transfer.mjs';
import { compareFiles, qualifyTarget, target } from '../scripts/private-target.mjs';
import { fixture as wire } from './transfer-fixture.mjs';

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, sign as rawSign } from 'node:crypto';
import { lstatSync, readdirSync, renameSync, chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { dispatchEvidence, inspectYarn } from '../scripts/platform-evidence.mjs';
import { checkTimes, platformInput, qualify, requireUpgrade, reviewStatement } from '../scripts/private-release.mjs';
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
const sourceLocation = (repo, directory) => ({
    type: 'git', url: 'git+https://github.com/SignalSafeSoftware/' + repo + '.git',
    directory: 'packages/' + directory,
});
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
    for (const path of profile('platform').inputs) {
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
        const project = { ...JSON.parse(readFileSync(manifest)), version, repository: sourceLocation('platform', 'core/typescript') };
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
            'Combined coverage and dependency audit', 'Protected main analysis and inventory', 'Required migration checks', 'Check label and owner approval (publishing paused)',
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
        npm: { require2FA: true, tokensAllowed: false, pendingStages: [] },
        reviews: ['source-policy', 'installed-consumers', 'license', 'disclosure', 'security'],
        source: 'authenticated-registry-management-ui', complete: true,
        publishers: receipt.packages.map(({ name }, i) => ({
            package: name, registry: i === 2 ? 'pypi' : 'npm', owner: 'SignalSafeSoftware', repository: 'platform',
            workflow: 'ci.yml', environment: i === 2 ? 'pypi' : 'npm', permissions: [i === 2 ? 'upload' : 'createStagedPackage'],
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
    return { signed, ledger, directory, policy, proofs, observations, scan };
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

const issuer = generateKeyPairSync('ed25519');
const delegate = pair => bytes => rawSign(null, bytes, pair.privateKey);

function setup(t, release = source) {
    const project = JSON.parse(readFileSync(manifest));
    const { approved, request } = wire(release.version, release === source ? 'latest' : release.label,
        { ...project, version: release.version }, release.revision);
    const { directory, policy, observations } = fixture(t, () => {}, { ...release, archives: { core: approved.archive } });
    policy.filesSHA256 = digest([...files, 'package/README.md'].sort());
    const evidence = platformInput(directory, policy);
    delete policy.builder;
    delete policy.reviewer;
    const path = policy.ledger;
    const info = lstatSync(path, { bigint: true });
    Object.assign(policy, {
        audience: 'https://github.com/SignalSafeSoftware/platform/private-transfer-check/v1',
        ledger: { path, device: String(info.dev), inode: String(info.ino) },
        keys: { builder: publicDER(builder), reviewer: publicDER(reviewer), issuer: publicDER(issuer) },
        required: evidence.context.approval.jobs, repo: 'platform', evidenceSHA256: digest(evidence),
    });
    const config = {
        anchor: digest(policy), loadPolicy: () => policy, readQualified: () => evidence,
        observe: () => ({ ...observations, observedAt: Date.now() }),
        signBuild: delegate(builder), signReview: delegate(reviewer), signDecision: delegate(issuer),
    };
    const archives = { [evidence.pkg.files[0].name]: approved.archive };
    return { evidence, observations, policy, config, args: [archives, request], path };
}

test('byte verification alone cannot qualify stale or ambiguous repository metadata', t => {
    const { policy, evidence } = setup(t);
    const current = sourceLocation('platform', 'core/typescript');
    for (const location of [undefined, { ...current, url: current.url.replace('platform.git', 'platform-core.git') },
        { ...current, directory: 'packages/react/typescript' }, { ...current, extra: true }]) {
        const { approved, request } = wire(source.version, 'latest', { repository: location }, source.revision);
        const transfer = verifyTransfer(approved, request);
        assert.throws(() => qualifyTarget(policy, evidence, transfer), /Unverified package source/);
    }
});

test('independent signatures bind a qualified dispatch to one held transfer after restart', async t => {
    const { config, args, path } = setup(t);
    const proof = await authority(config).issue(...args);
    assert(proof.expiresAt - proof.issuedAt <= 300000);
    await assert.rejects(authority(config).issue(...args), /EEXIST/);
    const results = await Promise.allSettled([authority(config).redeem(proof, ...args), authority(config).redeem(proof, ...args)]);
    assert.deepEqual(results.map(item => item.status).sort(), ['fulfilled', 'rejected']);
    const result = results.find(item => item.status === 'fulfilled').value;
    assert.equal(result.decision, 'hold');
    assert.equal(result.publish, false);
    assert.equal(result.staged, false);
    assert.equal(result.transfer.bodySHA256, sha(args[1].body));
    assert.equal(readdirSync(path).filter(entry => entry.startsWith('spent-')).length, 1);
    await assert.rejects(authority(config).redeem(proof, ...args), /EEXIST/);
});

test('a separate prerelease must match its channel and remain valid at redemption', async t => {
    const { config, args, observations } = setup(t, previews[0]);
    const service = authority(config);
    const proof = await service.issue(...args);
    await assert.rejects(service.redeem({ ...proof, expiresAt: proof.expiresAt + 1 }, ...args));
    await assert.rejects(service.redeem(proof, args[0], { ...args[1], url: args[1].url + '/' }));
    observations.findings.push('reopened');
    await assert.rejects(service.redeem(proof, ...args));
    observations.findings.length = 0;
    await assert.rejects(service.redeem(proof, ...args), /EEXIST/);
});

test('reject key confusion, missing pins, stale grants, changed policies and bad external signatures', async t => {
    const { config, args, policy, observations, evidence } = setup(t);
    for (const change of [
        p => { p.keys.reviewer = p.keys.builder; },
        p => { p.revoked = [keyId(issuer.publicKey)]; },
        p => { p.revoked = ['bad']; },
        p => { p.ledger.inode = '0'; },
        p => { p.validUntil = Date.now() - 1; },
        p => { p.audience = 'publish'; },
        p => { p.ignoreFindings = true; },
        p => { p.filesSHA256 = digest([]); },
        p => { p.approval = 'prerelease'; },
    ]) {
        const copy = structuredClone(policy);
        change(copy);
        await assert.rejects(authority({ ...config, loadPolicy: () => copy, anchor: digest(copy) }).issue(...args));
    }
    const service = authority(config);
    await assert.rejects(authority({ ...config, loadPolicy: () => ({ ...policy, lost: undefined }) }).issue(...args),
        /Expected lossless JSON/);
    evidence.scan.failures.push('open risk');
    await assert.rejects(service.issue(...args));
    policy.evidenceSHA256 = digest(evidence);
    await assert.rejects(authority({ ...config, anchor: digest(policy) }).issue(...args));
    evidence.scan.failures.pop();
    policy.evidenceSHA256 = digest(evidence);
    config.anchor = digest(policy);
    observations.grantsAt -= 8 * 86400000;
    await assert.rejects(authority(config).issue(...args), /Expired evidence/);
    const next = setup(t);
    await assert.rejects(authority({ ...next.config, signDecision: delegate(reviewer) }).issue(...next.args), /Invalid signature/);
    await assert.rejects(authority(next.config).issue(...next.args), /EEXIST/);
});

test('a removed lock, failed live read or modified request cannot finish a consumption', async t => {
    for (const mode of ['lease', 'claim', 'outage', 'bytes', 'expiry']) {
        const { config, args, path, policy } = setup(t);
        const proof = await authority(config).issue(...args);
        const observe = config.observe;
        config.observe = () => {
            if (mode === 'lease' || mode === 'claim') {
                const file = readdirSync(path).find(name => name.startsWith(mode === 'claim' ? 'claimed-' : 'package-'));
                renameSync(join(path, file), join(path, 'missing'));
            }
            if (mode === 'bytes') args[1].body[0] ^= 1;
            if (mode === 'expiry') policy.validUntil = 0;
            if (mode === 'outage') throw new Error('service unavailable');
            return observe();
        };
        await assert.rejects(authority(config).redeem(proof, ...args));
        assert(!readdirSync(path).some(file => file.startsWith('spent-')));
    }
});

test('both Python artifacts are mandatory and confer no Yarn signing authority', () => {
    const name = 'signalsafe-learning-core';
    const stem = 'signalsafe_learning_core-1.0.0';
    const archives = { [stem + '-py3-none-any.whl']: Buffer.from('w'), [stem + '.tar.gz']: Buffer.from('s') };
    const pkg = { name, version: '1.0.0', registry: 'https://pypi.org',
        files: Object.entries(archives).map(([name, bytes]) => ({ name, size: bytes.length, digest: { sha256: sha(bytes) } })) };
    const check = request => compareFiles('learning', pkg, source.revision, archives, request);
    assert.equal(check().files.length, 2);
    assert.throws(() => check({ method: 'PUT' }));
    archives[stem + '.tar.gz'][0] ^= 1;
    assert.throws(() => check());
    delete archives[stem + '.tar.gz'];
    assert.throws(() => check());
});

test('reject partial checks, ambiguous selection, wrong producer and invalid labels even with new pins', async t => {
    const original = setup(t);
    for (const mutate of [
        ({ pkg }) => { pkg.slot = 'receipt'; },
        ({ receipt }) => { receipt.packages.push({ ...receipt.packages[0], version: '1.2.3' }); },
        ({ context }) => { context.approval.pull.labels.push({ name: null }); },
        ({ context }) => { context.approval.jobs = ['Required migration checks']; },
        ({ context }) => { context.event = 'push'; },
        ({ context }) => { delete context.artifacts.python; },
        ({ receipt }) => { receipt.packages.pop(); },
        ({ context }) => { context.approval.actorId = '1'; },
        ({ scan }) => { scan.dependencyRisks.push({ status: 'ACCEPTED' }); },
    ]) {
        const data = structuredClone(original.evidence);
        mutate(data);
        const policy = { ...original.policy, contextSHA256: digest(data.context),
            required: data.context.approval.jobs, evidenceSHA256: digest(data) };
        const service = authority({ ...original.config, readQualified: () => data, loadPolicy: () => policy, anchor: digest(policy) });
        await assert.rejects(service.issue(...original.args));
    }
    assert.deepEqual(readdirSync(original.path), []);
    const preview = setup(t, previews[1]);
    preview.observations.channelVersion = '1.0.0-alpha.1';
    await assert.rejects(authority(preview.config).issue(...preview.args));
});

const backportWindow = () => Date.parse('2026-12-27T00:00:00Z');
function backport(repo) {
    const locks = {
        platform: ['core/typescript', 'react/typescript'],
        learning: ['core/typescript', 'react/typescript'],
        'content-editors': ['slide/react', 'page/react'],
        simulator: ['core', 'device/react', 'editor/react', 'theme/bootstrap', 'ui/react'],
        'tree-spec-editors': ['canvas/react', 'core', 'editor/react'],
    };
    const paths = locks[repo].map(root => 'packages/' + root + '/yarn.lock');
    if (repo === 'simulator') paths.push('yarn.lock', 'packages/device/react/docs/examples/local-apps/package-lock.json',
        'packages/editor/react/docs/examples/editor/package-lock.json');
    if (repo === 'tree-spec-editors') paths.push('packages/editor/react/showcase/package-lock.json');
    const id = '00000000-0000-0000-0000-000000000002';
    const key = '00000000-0000-0000-0000-000000000003';
    return {
        id, key: id, status: 'SAFE', withdrawn: false, vulnerabilityId: 'CVE-2026-138148', type: 'VULNERABILITY',
        quality: 'SECURITY', severity: 'LOW', originalSeverity: 'LOW', manualSeverity: null, fixLevel: 'NO_FIX',
        showIncreasedSeverityWarning: false, hasReachableLocations: null, reachabilityStatus: 'NOT_SUPPORTED_ECOSYSTEM',
        release: {
            id: key, key, packageUrl: 'pkg:npm/picomatch@4.0.7', packageName: 'picomatch', packageManager: 'NPM',
            known: true, knownPackage: true, newlyIntroduced: false,
            version: '4.0.7', scopeSummary: 'development', productionScopeSummary: false, scopes: ['development'],
            dependencyFilePaths: paths, directSummary: paths.some(path => path.endsWith('/package-lock.json')),
        },
    };
}

function endorse(policy, { project, analysisId }, risk) {
    const { revision, inputsSHA256, validUntil } = policy;
    policy.picomatchReviewSHA256 = digest({ project, analysisId, revision, inputsSHA256, validUntil, risk });
}

test('only an independent backport endorsement can accompany a verified withdrawal', t => {
    t.mock.method(Date, 'now', backportWindow);
    const risk = backport('platform');
    const { signed, scan } = fixture(t, b => b.scan.dependencyRisks.push(risk));
    assert.throws(() => qualify(...signed()), /one review/);
    assert.throws(() => qualify(...signed(({ policy }) => {
        policy.withdrawnSHA256 = digest([closed, risk]);
    })), /one review/);
    assert.equal(qualify(...signed(({ policy }) => endorse(policy, scan, risk))).decision, 'hold');
});

test('even fresh pins cannot authorize changed patch bytes, scope, status or an expired backport', async t => {
    t.mock.method(Date, 'now', backportWindow);
    const { evidence, config, policy, args } = setup(t);
    const risk = backport('platform');
    evidence.scan.dependencyRisks.push(risk);
    const signed = () => {
        policy.evidenceSHA256 = digest(evidence);
        return authority({ ...config, anchor: digest(policy) }).issue(...args);
    };
    for (const mutate of [
        r => { r.status = 'OPEN'; }, r => { r.status = 'ACCEPTED'; }, r => { r.withdrawn = true; },
        r => { r.fixLevel = 'PATCH'; }, r => { r.vulnerabilityId = 'CVE-2026-1001'; },
        r => { r.release.known = false; }, r => { r.release.newlyIntroduced = true; },
        r => { r.release.version = '4.0.8'; }, r => { r.release.productionScopeSummary = true; },
        r => { r.release.dependencyFilePaths.pop(); }, r => { r.id = r.release.id; },
        r => { r.hasReachableLocations = true; }, r => { r.manualSeverity = 'LOW'; },
    ]) {
        const changed = structuredClone(risk);
        mutate(changed);
        evidence.scan.dependencyRisks[2] = changed;
        endorse(policy, evidence.scan, changed);
        await assert.rejects(signed(), assert.AssertionError, String(mutate));
    }
    evidence.scan.dependencyRisks[2] = risk;
    endorse(policy, evidence.scan, risk);
    evidence.scan.dependencyRisks.push(risk);
    await assert.rejects(signed(), /one review/);
    evidence.scan.dependencyRisks.pop();
    const original = policy.validUntil;
    policy.validUntil = Date.parse('2027-01-02T00:00:00.001Z');
    endorse(policy, evidence.scan, risk);
    await assert.rejects(signed(), /review due/);
    policy.validUntil = original;
    await assert.rejects(signed(), /Unreviewed backport/);
    endorse(policy, evidence.scan, risk);
    risk.commentCount = 1;
    await assert.rejects(signed(), /Unreviewed backport/);
    evidence.inputs[patchPath] = sha('changed');
    policy.inputsSHA256 = digest(evidence.inputs);
    endorse(policy, evidence.scan, risk);
    await assert.rejects(signed(), assert.AssertionError);
    delete evidence.inputs[patchPath];
    policy.inputsSHA256 = digest(evidence.inputs);
    endorse(policy, evidence.scan, risk);
    await assert.rejects(signed(), assert.AssertionError);
});

test('all five family profiles bind their own package, producer, receipt and workflow', async t => {
    t.mock.method(Date, 'now', backportWindow);
    for (const [repo, slug, slot, directory] of [
        ['learning', 'learning-core', 'paired', 'core/typescript'], ['content-editors', 'content-editor-react', 'page', 'page/react'],
        ['content-editors', 'slide-editor-react', 'slide', 'slide/react'], ['simulator', 'simulator-device', 'simulator-device', 'device/react'],
        ['tree-spec-editors', 'tree-spec-editor', 'tree-spec-editor', 'editor/react'],
    ]) {
        const { evidence, config, policy, observations } = setup(t);
        const { pkg, context, receipt, scan } = evidence;
        const name = '@signalsafe/' + slug;
        const filename = 'signalsafe-' + slug + '-' + pkg.version + '.tgz';
        const { approved, request } = wire(pkg.version, 'latest', { repository: sourceLocation(repo, directory) }, context.revision, name);
        const { archive, integrity, sha256 } = approved;
        const sha512 = Buffer.from(integrity.slice(7), 'base64').toString('hex');
        Object.assign(pkg, { name, slot, files: [{ name: filename, size: archive.length, digest: { sha256, sha512 } }] });
        const { repository, repositoryID, workflowID } = target(repo, pkg);
        Object.assign(context, { repository, repositoryID, workflowID });
        const expected = profile(repo);
        assert.ok(expected.jobs.includes('Protected main analysis and inventory'));
        assert.equal(expected.jobs.includes('Verify the pinned Page Editor source'), repo === 'learning');
        context.approval.jobs = policy.required = expected.jobs;
        context.artifacts = Object.fromEntries(expected.producers.map((producer, index) =>
            [producer, { id: String(index + 1), digest: 'sha256:' + sha(producer) }]));
        evidence.inputs = Object.fromEntries(expected.inputs.map(path => [path, sha(path)]));
        const risk = backport(repo);
        scan.dependencyRisks.push(risk);
        for (const path of risk.release.dependencyFilePaths.filter(path => path === 'yarn.lock' || path.endsWith('package-lock.json'))) {
            assert(Object.hasOwn(evidence.inputs, path));
        }
        evidence.inputs[patchPath] = sha(readFileSync(patchPath));
        policy.inputsSHA256 = digest(evidence.inputs);
        const pull = context.approval.pull;
        pull.head.repo.full_name = pull.base.repo.full_name = repository;
        const candidate = name + '@' + pkg.version;
        Object.assign(observations, { repository, candidate });
        observations.reservation.candidate = candidate;
        const scope = {
            learning: ['learning-core', 'learning-react'],
            'content-editors': ['content-editor-react', 'slide-editor-react'],
            simulator: ['simulator-core', 'simulator-react', 'simulator-device', 'simulator-editor-react', 'simulator-theme-bootstrap'],
            'tree-spec-editors': ['tree-spec-editor-core', 'tree-spec-editor-react', 'tree-spec-editor', 'tree-spec-editor-theme-bootstrap'],
        };
        const python = observations.publishers[2];
        observations.publishers = scope[repo].map(item =>
            ({ ...observations.publishers[0], repository: repo, package: '@signalsafe/' + item }));
        if (repo === 'learning') observations.publishers.push({ ...python, repository: repo, package: 'signalsafe-learning-core' });
        scan.project = scan.task.componentKey = 'SignalSafeSoftware_' + repo;
        const item = receipt.packages[0];
        receipt.packages = [item, ...expected.packages.filter(entry => entry.name !== name)
            .map(entry => ({ name: entry.name, status: 'occupied' }))];
        delete item.files;
        Object.assign(item, { name, tag: slug + '/v' + pkg.version }, repo === 'learning' ?
            { files: { [filename]: { sha256, integrity } } } : { filename, sha256, integrity });
        Object.assign(policy, { repo, candidate, contextSHA256: digest(context), evidenceSHA256: digest(evidence) });
        endorse(policy, scan, risk);
        const service = authority({ ...config, anchor: digest(policy) });
        const args = [{ [filename]: archive }, request];
        const proof = await service.issue(...args);
        assert.equal((await service.redeem(proof, ...args)).decision, 'hold');
    }
});

test('missing reservation, partial inventory or extra sibling grants stop before any signer', async t => {
    for (const mutate of [
        live => { delete live.reservation; },
        live => { live.publishers.pop(); },
        live => { live.publishers[1].permissions.push('createPackage'); },
        live => { live.publishers[0].permissions = ['createPackage']; },
        live => { live.publishers[0].permissions = []; },
        live => { live.publishers[0].permissions.push('createStagedPackage'); },
        live => { live.publishers[0].environment = null; },
        live => { live.publishers[0].package = '@signalsafe/other'; },
        live => { live.npm.require2FA = false; },
        live => { live.npm.tokensAllowed = true; },
        live => { live.npm.pendingStages.push('unexpected'); },
        live => { delete live.npm; },
        live => { live.publishers[2].environment = 'npm'; },
    ]) {
        const { config, args, observations } = setup(t);
        mutate(observations);
        let invoked = false;
        const signBuild = () => { invoked = true; };
        await assert.rejects(authority({ ...config, signBuild }).issue(...args), /Unapproved release evidence/);
        assert.equal(invoked, false);
    }
});

test('a new direct publish grant invalidates an issued staging hold', async t => {
    const { config, args, observations } = setup(t);
    const service = authority(config);
    const proof = await service.issue(...args);
    observations.publishers[0].permissions.push('createPackage');
    await assert.rejects(service.redeem(proof, ...args), /Unapproved release evidence/);
});

test('deadline and stored signature integrity survive a verifier restart', async t => {
    const { config, args, path } = setup(t);
    const proof = await authority(config).issue(...args);
    const clock = t.mock.method(Date, 'now', () => proof.expiresAt);
    await assert.rejects(authority(config).redeem(proof, ...args));
    clock.mock.restore();
    // Even replacing the local decision record cannot forge the issuer signature.
    proof.issuer.signatures[0].sig = Buffer.alloc(64).toString('base64');
    save(join(path, 'issued-' + digest(proof.id)), proof);
    await assert.rejects(authority(config).redeem(proof, ...args), /Invalid signature/);
});

test('preserve signed job and path ordering including case, punctuation and duplicates', () => {
    const names = ['core', 'React', 'package/a', 'package/Z', 'React', '.github'];
    assert.deepEqual(names.toSorted(compareNames), ['.github', 'React', 'React', 'core', 'package/Z', 'package/a']);
});
