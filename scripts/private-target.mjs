import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { approve, channel } from './release.mjs';
import { cleanScan } from './private-release.mjs';
import { verifyTransfer } from './transfer.mjs';

// Only independently qualified dispatches may enter the signer. A retained push
// observation can exercise byte comparison but never become a release request.
import { compareNames, families, profile } from './private-profile.mjs';
export const sha = data => createHash('sha256').update(data).digest('hex');
export const digest = data => sha(JSON.stringify(data));
const npm = 'https://registry.npmjs.org';

export function target(repo, pkg) {
    const [repositoryID, workflowID, directories] = families.get(repo);
    const { name, version, registry } = pkg;
    const python = registry === 'https://pypi.org';
    if (python) {
        assert(['platform', 'learning'].includes(repo));
        assert.equal(name, 'signalsafe-' + repo + '-core');
        assert.equal(channel(version), 'latest');
    } else {
        assert.equal(registry, npm);
        assert(Object.keys(directories).some(slug => name === '@signalsafe/' + slug));
        assert.equal(pkg.channel, channel(version));
    }
    assert.equal(typeof version, 'string');
    const stem = python ? name.replaceAll('-', '_') : name.replace('@', '').replace('/', '-');
    const prefix = stem + '-' + version;
    const files = python ? [prefix + '-py3-none-any.whl', prefix + '.tar.gz'] : [prefix + '.tgz'];
    assert.deepEqual(pkg.files.map(file => file.name), files);
    return { repository: 'SignalSafeSoftware/' + repo, repositoryID, workflowID, python };
}

// The independent reader authenticates the producer archive before this boundary.
// For PyPI, compare both exact files together; there is no HTTP upload client.
export function compareFiles(repo, pkg, revision, archives, request) {
    const { python } = target(repo, pkg);
    assert.match(revision, /^[a-f0-9]{40}$/);
    assert.deepEqual(Object.keys(archives).toSorted(compareNames), pkg.files.map(file => file.name).toSorted(compareNames));
    const files = pkg.files.map(({ name, digest, size }) => {
        const bytes = archives[name];
        assert(Buffer.isBuffer(bytes) && bytes.buffer instanceof ArrayBuffer && bytes.length > 0);
        assert.equal(bytes.length, size);
        assert.equal(sha(bytes), digest.sha256);
        return { name, size, digest };
    });
    if (python) {
        assert.equal(request, undefined);
        return { files, decision: 'hold', publish: false, staged: false };
    }
    const [file] = files;
    assert.match(file.digest.sha512, /^[a-f0-9]{128}$/);
    const receipt = verifyTransfer({
        name: pkg.name, version: pkg.version, channel: pkg.channel, revision,
        archive: archives[file.name], sha256: file.digest.sha256,
        integrity: 'sha512-' + Buffer.from(file.digest.sha512, 'hex').toString('base64'),
    }, request);
    return { files, ...receipt };
}

export function qualifyTarget(policy, evidence, transfer) {
    const { repo, candidate, approval, revision, runId, pull, required, contextSHA256, inputsSHA256 } = policy;
    const { context, pkg, inputs, scan, coverage, receipt, previous } = evidence;
    const { repository, repositoryID, workflowID, python } = target(repo, pkg);
    assert(!python, 'Separate Python dispatch required');
    // A byte-perfect replay can still point at a retired publisher.
    const slug = pkg.name.slice('@signalsafe/'.length);
    assert(isDeepStrictEqual(transfer.repository, {
        type: 'git', url: 'git+https://github.com/' + repository + '.git',
        directory: 'packages/' + families.get(repo)[2][slug],
    }), 'Unverified package source');
    assert.equal(digest(context), contextSHA256);
    assert.equal(digest(inputs), inputsSHA256);
    assert.equal(digest(evidence), policy.evidenceSHA256);
    assert.equal(transfer.filesSHA256, policy.filesSHA256);
    assert.equal(candidate, pkg.name + '@' + pkg.version);
    assert.equal(pkg.status, 'unpublished');
    assert.equal(evidence.yarn, 'yarn@4.19.0');
    assert.match(revision, /^[a-f0-9]{40}$/);
    assert.match(context.tree, /^[a-f0-9]{40}$/);
    assert.match(runId, /^[1-9]\d*$/);
    assert.deepEqual(context, {
        repository, repositoryID, ownerID: '274973613', revision, tree: context.tree,
        runId, runAttempt: '1', conclusion: 'success', artifacts: context.artifacts,
        workflow: '.github/workflows/ci.yml', workflowID, event: 'workflow_dispatch',
        ref: 'refs/heads/main', approval: context.approval,
    });
    const { artifacts, approval: intent } = context;
    const expected = profile(repo);
    assert.deepEqual(Object.keys(inputs).toSorted(compareNames), expected.inputs);
    for (const hash of Object.values(inputs)) assert.match(hash, /^[a-f0-9]{64}$/);
    assert.deepEqual(Object.keys(artifacts).toSorted(compareNames), expected.producers);
    assert.deepEqual(receipt.packages.map(item => item.name).toSorted(compareNames), expected.packages.map(item => item.name).toSorted(compareNames));
    const slots = new Map([
        ['platform', slug.replace('platform-', '')], ['learning', 'paired'],
        ['content-editors', slug === 'slide-editor-react' ? 'slide' : 'page'],
    ]);
    assert.equal(pkg.slot, slots.get(repo) ?? slug);
    assert.notEqual(candidate, '@signalsafe/slide-editor-react@0.1.12');
    const ids = Object.values(artifacts).map(item => {
        assert.match(item.digest, /^sha256:[a-f0-9]{64}$/);
        assert.match(item.id, /^[1-9]\d*$/);
        return item.id;
    });
    assert.equal(new Set(ids).size, ids.length);
    assert(Number.isSafeInteger(pull) && pull > 0 && intent.pull.number === pull);
    assert.match(intent.actor, /^[a-zA-Z0-9-]+$/);
    assert(intent.pull.labels.every(label => typeof label.name === 'string'));
    assert.deepEqual(required, expected.jobs);
    assert.deepEqual(intent.jobs, required);
    const tag = approve({
        GITHUB_ACTOR: intent.actor, GITHUB_ACTOR_ID: intent.actorId, GITHUB_TRIGGERING_ACTOR: intent.triggeringActor,
        GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: context.runAttempt, GITHUB_REF: context.ref, GITHUB_SHA: revision,
        GITHUB_REPOSITORY: repository, RELEASE_CANDIDATE: candidate, RELEASE_APPROVAL: approval,
    }, revision, intent.pull, receipt);
    const selected = receipt.packages.filter(item => item.name === pkg.name);
    assert.equal(selected.length, 1);
    const [match] = selected;
    assert.equal(match.version, pkg.version);
    assert.deepEqual(match.previous, previous);
    assert.equal(match.tag, slug + '/v' + pkg.version);
    const [file] = pkg.files;
    const checksum = { sha256: file.digest.sha256, integrity: transfer.integrity };
    if (repo === 'platform' || repo === 'learning') {
        assert.deepEqual(match.files, { [file.name]: checksum });
    } else {
        assert.equal(match.filename, file.name);
        assert.equal(match.integrity, checksum.integrity);
        assert.equal(match.sha256, checksum.sha256);
    }
    assert.match(previous.integrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
    assert.equal(scan.project, 'SignalSafeSoftware_' + repo);
    assert.deepEqual(scan.scope, { branch: 'main' });
    assert.equal(scan.revision, revision);
    assert.equal(scan.revisionEvidence.commit.sha, revision);
    assert.equal(scan.revisionEvidence.isMain, true);
    assert.equal(scan.task.status, 'SUCCESS');
    assert.equal(scan.task.analysisId, scan.analysisId);
    const started = Date.parse(intent.createdAt);
    cleanScan(scan, { 'sonar-coverage.json': JSON.stringify(coverage) }, policy, started, Date.now(), inputs);
    return { started, tag, context, packages: expected.packages };
}
