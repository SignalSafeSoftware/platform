import { compareNames, patchPath, picomatchScope, profile } from './private-profile.mjs';
// Offline qualification only. Neither signature is a registry credential or a publication grant.
import assert from 'node:assert/strict';
import { createHash, createPublicKey } from 'node:crypto';
import { lstatSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkDirectory, dispatchEvidence, regularFile } from './platform-evidence.mjs';
import { keyId, verify } from './private-signature.mjs';
import { approve, channel } from './release.mjs';

const audience = 'https://github.com/SignalSafeSoftware/platform/private-verification/v1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => sha(JSON.stringify(value));
const day = 86400000;
const required = profile('platform').jobs;

function read(path) {
    const bytes = regularFile(path);
    const value = JSON.parse(bytes);
    assert(bytes.equals(Buffer.from(JSON.stringify(value))), 'Expected exact JSON encoding');
    return value;
}

function trustedKey(encoded, revoked) {
    const key = createPublicKey({ key: Buffer.from(encoded, 'base64'), type: 'spki', format: 'der' });
    assert.equal(key.export({ type: 'spki', format: 'der' }).toString('base64'), encoded);
    assert(!revoked.includes(keyId(key)), 'Revoked signer');
    return key;
}

// The single optional field is checked against the full analysis during qualification.
export function requiredFields(policy) {
    return Object.keys(policy).filter(name => name !== 'picomatchReviewSHA256');
}

function trust(policy, pin, now) {
    assert.equal(digest(policy), pin, 'Untrusted policy');
    assert.deepEqual(new Set(requiredFields(policy)), new Set([
        'audience', 'validFrom', 'validUntil', 'revoked', 'builder', 'reviewer', 'candidate', 'approval', 'ledger',
        'revision', 'runId', 'pull', 'contextSHA256', 'inputsSHA256', 'eligibleSHA256', 'filesSHA256', 'withdrawnSHA256',
    ]), 'Unexpected policy fields');
    assert.equal(policy.audience, audience);
    const { validFrom, validUntil, revoked, builder, reviewer } = policy;
    assert(Number.isSafeInteger(validFrom) && Number.isSafeInteger(validUntil));
    assert(validFrom <= now && now < validUntil && validUntil - validFrom <= 7 * day, 'Inactive policy');
    assert(Array.isArray(revoked));
    for (const id of revoked) assert.match(id, /^[a-f0-9]{64}$/);
    const producer = trustedKey(builder, revoked);
    const auditor = trustedKey(reviewer, revoked);
    assert.notEqual(keyId(producer), keyId(auditor), 'Independent keys required');
    return { producer, auditor };
}

function checkBackport(risk, scan, policy, hashes) {
    const { revision, inputsSHA256, validUntil, repo = 'platform' } = policy;
    assert(validUntil <= Date.parse('2027-01-02T00:00:00Z'), 'Backport review due');
    assert.equal(hashes[patchPath], 'f10928d999fcb91a16f3151aaee3e1afad14278371c3db2e6a071a666368aa49');
    assert.equal(risk.status, 'SAFE', 'Unresolved dependency');
    assert.equal(risk.withdrawn, false);
    assert.equal(risk.type, 'VULNERABILITY');
    assert.equal(risk.quality, 'SECURITY');
    assert.equal(risk.fixLevel, 'NO_FIX');
    assert.equal(risk.severity, 'LOW');
    assert.equal(risk.originalSeverity, 'LOW');
    assert.equal(risk.manualSeverity, null);
    assert.equal(risk.showIncreasedSeverityWarning, false);
    assert.equal(risk.hasReachableLocations, null);
    assert.equal(risk.reachabilityStatus, 'NOT_SUPPORTED_ECOSYSTEM');
    const { release } = risk;
    for (const item of [risk, release]) {
        assert.match(item.key, /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/);
        assert.equal(item.id, item.key);
    }
    assert.equal(release.packageUrl, 'pkg:npm/picomatch@4.0.7');
    assert.equal(release.packageName, 'picomatch');
    assert.equal(release.packageManager, 'NPM');
    assert.equal(release.version, '4.0.7');
    assert.equal(release.known, true);
    assert.equal(release.knownPackage, true);
    assert.equal(release.newlyIntroduced, false);
    assert.equal(release.productionScopeSummary, false);
    assert.equal(release.scopeSummary, 'development');
    assert.deepEqual(release.scopes, ['development']);
    assert.deepEqual(release.dependencyFilePaths.toSorted(compareNames), picomatchScope(repo));
    assert.equal(release.directSummary, ['simulator', 'tree-spec-editors'].includes(repo));
    const { project, analysisId } = scan;
    assert.equal(digest({ project, analysisId, revision, inputsSHA256, validUntil, risk }),
        policy.picomatchReviewSHA256, 'Unreviewed backport');
}

function checkDependencies(scan, policy, hashes) {
    const active = scan.dependencyRisks.filter(risk => risk.status !== 'FIXED');
    const backports = active.filter(risk => risk.vulnerabilityId === 'CVE-2026-138148');
    const reviewed = Object.hasOwn(policy, 'picomatchReviewSHA256');
    assert.equal(backports.length, Number(reviewed), 'Expected one review per backport');
    if (reviewed) checkBackport(backports[0], scan, policy, hashes);
    const withdrawn = active.filter(risk => risk !== backports[0]);
    for (const risk of withdrawn) {
        assert(risk.status === 'SAFE' && risk.withdrawn === true, 'Unresolved dependency');
        assert.match(risk.key, /^[a-f0-9-]{36}$/);
        assert.match(risk.vulnerabilityId, /^CVE-\d{4}-\d+$/);
        assert.match(risk.release.packageUrl, /^pkg:npm\/(?:(?:@|%40)[^@/\s]+\/)?[^@/\s]+@[^@/\s]+$/);
    }
    assert.equal(digest(withdrawn), policy.withdrawnSHA256, 'Unreviewed withdrawal');
}

export function cleanScan(scan, inputs, policy, started, observed, hashes) {
    assert.equal(scan.generatedBy, 'signalsafe-sonar-verifier');
    assert.equal(scan.formatVersion, 1);
    assert.equal(scan.qualityGate.status, 'OK');
    assert.equal(scan.qualityGate.ignoredConditions, false);
    assert(scan.qualityGate.conditions.length > 0 && scan.qualityGate.conditions.every(item => item.status === 'OK'));
    assert.equal(scan.revisionEvidence.name, 'main');
    assert.deepEqual(scan.revisionEvidence.status, { qualityGateStatus: 'OK', bugs: 0, vulnerabilities: 0, codeSmells: 0 });
    assert.equal(scan.task.componentKey, scan.project);
    assert.equal(scan.task.branch, 'main');
    assert.equal(scan.task.id, scan.taskId);
    assert.match(scan.taskId, /^[\w-]+$/);
    assert.match(scan.analysisId, /^[\w-]+$/);
    assert.equal(typeof scan.task.executedAt, 'string');
    assert.equal(typeof scan.queriedAt, 'string');
    assert.equal(typeof scan.revisionEvidence.analysisDate, 'string');
    assert.equal(scan.task.warningCount, 0);
    assert.deepEqual(scan.task.warnings, []);
    const analyzed = Date.parse(scan.revisionEvidence.analysisDate);
    const completed = Date.parse(scan.task.executedAt);
    const queried = Date.parse(scan.queriedAt);
    assert(started <= analyzed && analyzed <= completed && completed <= queried && queried <= observed, 'Stale analysis');
    assert.deepEqual(scan.inventoryEvidence, {
        code: 'paginated active statuses including Accepted',
        hotspots: 'explicit count and review measures',
        dependencies: 'explicit overall/new counts and paginated unfiltered risk statuses including Accepted',
    });
    assert.deepEqual(scan.failures, []);
    assert.deepEqual(scan.issues, []);
    checkDependencies(scan, policy, hashes);
    for (const prefix of ['', 'new_']) {
        for (const metric of ['uncovered_conditions', 'uncovered_lines', 'security_hotspots',
            'security_hotspots_to_review_status', 'sca_count_any_issue']) {
            assert.equal(scan.measures[prefix + metric], '0', 'Nonzero or missing ' + prefix + metric);
        }
        for (const metric of ['lines_to_cover', 'conditions_to_cover']) {
            assert.match(scan.measures[prefix + metric], /^[1-9]\d*$/);
        }
        assert.match(scan.measures[prefix + 'coverage'], /^100(?:\.0+)?$/);
    }
    const { eligibleFiles, reportedFiles, reports } = scan.coverageInventory;
    assert.deepEqual(reports, JSON.parse(inputs['sonar-coverage.json']).reports);
    assert.equal(digest(eligibleFiles), policy.eligibleSHA256, 'Changed coverage scope');
    assert(Array.isArray(eligibleFiles) && eligibleFiles.length > 0 && Array.isArray(reportedFiles));
    assert(eligibleFiles.every(file => reportedFiles.includes(file)), 'Missing eligible source');
}

function intent(claim, receipt, policy) {
    const { context, inputs, yarn } = claim.predicate;
    const { approval, revision, runId, ref, repository, runAttempt } = context;
    assert.equal(context.conclusion, 'success');
    assert.equal(context.runAttempt, '1');
    assert.equal(yarn, 'yarn@4.19.0');
    assert.equal(digest(claim.predicate.candidate.files), policy.filesSHA256, 'Unreviewed package file list');
    assert.equal(digest(inputs), policy.inputsSHA256, 'Changed build inputs');
    assert.equal(revision, policy.revision);
    assert.equal(runId, policy.runId);
    assert.equal(approval.pull.number, policy.pull);
    assert(Number.isSafeInteger(policy.pull) && policy.pull > 0);
    assert.match(approval.actor, /^[a-zA-Z0-9-]+$/);
    assert.equal(typeof approval.createdAt, 'string');
    assert(approval.pull.labels.every(label => typeof label.name === 'string'));
    assert.deepEqual(approval.jobs, required, 'Incomplete required checks');
    return approve({
        GITHUB_ACTOR: approval.actor, GITHUB_ACTOR_ID: approval.actorId, GITHUB_TRIGGERING_ACTOR: approval.triggeringActor,
        GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: runAttempt, GITHUB_REF: ref, GITHUB_SHA: revision,
        GITHUB_REPOSITORY: repository, RELEASE_CANDIDATE: policy.candidate, RELEASE_APPROVAL: policy.approval,
    }, revision, approval.pull, receipt);
}

// The authority signs its own fresh observations. Recompute the exact allowed shape separately.
export function reviewStatement(claim, build, policy, observations) {
    return {
        _type: claim._type, subject: claim.subject, predicateType: audience,
        predicate: { publish: false, policySHA256: digest(policy), buildSHA256: digest(build), observations },
    };
}

export function checkObservations({ context, packages }, policy, observations) {
    const { repository, workflow, revision, runId, approval: intent } = context;
    const { candidate, approval, pull } = policy;
    const { observedAt, grantsAt } = observations;
    assert.deepEqual(observations, {
        baseline: observations.baseline, channelVersion: observations.channelVersion,
        observedAt, grantsAt, main: revision, repository, visibility: 'private', protected: true,
        pull, labels: intent.pull.labels, runId, candidate, approval,
        reservation: { state: 'pending', candidate, revision, runId },
        existingVersionsForCandidate: [], existingGitTagsForCandidate: [], findings: [], warnings: [],
        npm: { require2FA: true, tokensAllowed: false, pendingStages: [] },
        reviews: ['source-policy', 'installed-consumers', 'license', 'disclosure', 'security'],
        source: 'authenticated-registry-management-ui', complete: true,
        publishers: packages.map(({ name, slot }) => ({
            package: name, registry: slot === 'python' ? 'pypi' : 'npm',
            owner: 'SignalSafeSoftware', repository: repository.split('/')[1], workflow: workflow.split('/').at(-1),
            environment: slot === 'python' ? 'pypi' : 'npm',
            permissions: [slot === 'python' ? 'upload' : 'createStagedPackage'],
        })),
    }, 'Unapproved release evidence');
    return { observedAt, grantsAt };
}

// The accepted grammar is restricted to the four existing release channels.
function versionRank(version) {
    assert.equal(typeof version, 'string');
    channel(version);
    const [base, suffix = 'stable.0'] = version.split('-');
    const [kind, serial] = suffix.split('.');
    return [...base.split('.').map(BigInt), ['alpha', 'beta', 'next', 'rc', 'stable'].indexOf(kind), BigInt(serial)];
}

export function requireUpgrade(version, prior) {
    const next = versionRank(version);
    const old = versionRank(prior);
    const difference = next.findIndex((part, index) => part !== old[index]);
    assert(difference >= 0 && next[difference] > old[difference], 'Expected an increasing release version');
}

export function checkTimes(policy, started, observedAt, grantsAt, now) {
    assert(Number.isSafeInteger(observedAt) && Number.isSafeInteger(grantsAt));
    assert(started >= policy.validFrom && started <= observedAt && now - started < day, 'Stale dispatch');
    assert(now < policy.validUntil && observedAt <= now && now - observedAt <= 300000, 'Stale decision');
    assert(grantsAt <= observedAt && now - grantsAt <= 7 * day, 'Stale publisher inventory');
}

export function checkBaseline(evidence, observations, tag) {
    const { pkg } = evidence;
    assert.deepEqual(observations.baseline, evidence.previous);
    requireUpgrade(pkg.version, evidence.priorVersion);
    requireUpgrade(pkg.version, evidence.previous.version);
    assert.equal(channel(evidence.previous.version), 'latest', 'Expected a stable baseline');
    if (tag === 'latest') assert.equal(observations.channelVersion, evidence.previous.version, 'Registry baseline changed');
    if (observations.channelVersion !== null) {
        assert.equal(channel(observations.channelVersion), tag);
        requireUpgrade(pkg.version, observations.channelVersion);
    }
}

function authenticate(evidence, proofs, policy, keys) {
    const { claim, receipt, inventory, inputs, pkg } = evidence;
    const build = read(join(proofs, 'build.json'));
    verify(build, claim, keys.producer, keyId(keys.producer));
    const observations = read(join(proofs, 'observations.json'));
    const expected = reviewStatement(claim, build, policy, observations);
    verify(read(join(proofs, 'review.json')), expected, keys.auditor, keyId(keys.auditor));
    const { observedAt, grantsAt } = checkObservations(claim.predicate, policy, observations);
    const tag = intent(claim, receipt, policy);
    checkBaseline(evidence, observations, tag);
    const started = Date.parse(claim.predicate.context.approval.createdAt);
    cleanScan(inventory, inputs, policy, started, observedAt, claim.predicate.inputs);
    const now = Date.now();
    checkTimes(policy, started, observedAt, grantsAt, now);
    return {
        verifiedPrivateEvidence: true, publish: false, staged: false, decision: 'hold',
        candidate: policy.candidate, tag, revision: policy.revision, runId: policy.runId,
        file: pkg.files[0], reviewSHA256: digest(expected), verifiedAt: now,
    };
}

export function qualify(directory, proofs, policyPath, pin, ledger) {
    const policy = read(policyPath);
    const keys = trust(policy, pin, Date.now());
    checkDirectory(proofs, ['build.json', 'review.json', 'observations.json']);
    const evidence = dispatchEvidence(directory, policy.contextSHA256, policy.candidate);
    const result = authenticate(evidence, proofs, policy, keys);
    const info = lstatSync(ledger);
    assert(info.isDirectory() && info.uid === process.getuid() && (info.mode & 0o077) === 0, 'Unsafe private ledger');
    assert.equal(realpathSync(ledger), policy.ledger);
    const run = join(ledger, 'platform-' + result.runId + '.json');
    const reservation = join(ledger, 'candidate-' + sha(result.candidate) + '.json');
    // An interrupted attempt leaves a hold for reconciliation, never a success receipt.
    const exclusive = { flag: 'wx', mode: 0o600, flush: true };
    writeFileSync(reservation, JSON.stringify({ runId: result.runId, decision: 'hold' }), exclusive);
    writeFileSync(run, JSON.stringify(result), exclusive);
    return result;
}

// Read only from the independently collected dispatch bundle and pinned git
// objects. Keep every Platform-specific constraint when feeding the shared gate.
export function platformInput(directory, policy) {
    const { claim, inputs, inventory, receipt, pkg, priorVersion, previous } =
        dispatchEvidence(directory, policy.contextSHA256, policy.candidate);
    intent(claim, receipt, policy);
    const { context, yarn } = claim.predicate;
    return { context, yarn, inputs: claim.predicate.inputs, scan: inventory,
        coverage: JSON.parse(inputs['sonar-coverage.json']), receipt, pkg, priorVersion, previous };
}
