import { regularFile } from './platform-evidence.mjs';
// Private service boundary. Install from a separately reviewed, pinned source.
// The caller supplies no keys, signable message, clock, storage path or policy.
import assert from 'node:assert/strict';
import { createPublicKey, randomUUID } from 'node:crypto';
import { closeSync, fsyncSync, lstatSync, openSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { assemble, keyId, signingInput, verify } from './private-signature.mjs';
import { compareFiles, digest, qualifyTarget } from './private-target.mjs';
import { checkBaseline, checkObservations, requiredFields } from './private-release.mjs';

const day = 86400000;
const minute = 60000;
const audience = 'https://github.com/SignalSafeSoftware/platform/private-transfer-check/v1';
const hold = { decision: 'hold', publish: false, staged: false };
const roles = ['builder', 'reviewer', 'issuer'];

function snapshot(value) {
    const data = structuredClone(value);
    // Reject values that change when carried in a signed JSON statement.
    const encoded = JSON.stringify(data);
    assert(isDeepStrictEqual(JSON.parse(encoded), value), 'Expected lossless JSON');
    return data;
}

function trusted(policy, anchor, now) {
    const { validFrom, validUntil, keys, revoked, ledger } = policy;
    assert.equal(digest(policy), anchor, 'Untrusted policy');
    assert.equal(policy.audience, audience);
    assert.deepEqual(new Set(requiredFields(policy)), new Set([
        'audience', 'keys', 'validFrom', 'validUntil', 'revoked', 'ledger', 'candidate', 'approval', 'revision',
        'runId', 'pull', 'repo', 'contextSHA256', 'inputsSHA256', 'filesSHA256', 'evidenceSHA256',
        'eligibleSHA256', 'withdrawnSHA256', 'required',
    ]));
    assert.deepEqual(new Set(Object.keys(keys)), new Set(roles));
    assert(Number.isSafeInteger(validFrom) && Number.isSafeInteger(validUntil));
    assert(validFrom <= now && now < validUntil && validUntil - validFrom <= 7 * day, 'Inactive policy');
    assert(Array.isArray(revoked));
    for (const id of revoked) assert.match(id, /^[a-f0-9]{64}$/);
    const publicKeys = roles.map(role => {
        const key = createPublicKey({ key: Buffer.from(keys[role], 'base64'), type: 'spki', format: 'der' });
        assert.equal(key.export({ type: 'spki', format: 'der' }).toString('base64'), keys[role]);
        assert(!revoked.includes(keyId(key)), 'Revoked signer');
        return key;
    });
    assert.equal(new Set(publicKeys.map(key => keyId(key))).size, roles.length, 'Independent signing keys required');
    const info = lstatSync(ledger.path, { bigint: true });
    assert(info.isDirectory() && info.uid === BigInt(process.getuid()) && (info.mode & 0o077n) === 0n);
    assert.deepEqual(ledger, { path: realpathSync(ledger.path), device: String(info.dev), inode: String(info.ino) });
    return publicKeys;
}

// Single authority, private persistent local filesystem, never a runner cache.
// Each exclusive claim survives failure. No automatic unlock or retry.
function reserve(root, field, key, record) {
    const path = join(root, field + '-' + digest(key));
    writeFileSync(path, JSON.stringify(record), { mode: 0o600, flag: 'wx', flush: true });
    const fd = openSync(root, 'r');
    try { fsyncSync(fd); } finally { closeSync(fd); }
}

function statement(role, transfer, predicate) {
    return {
        _type: 'https://in-toto.io/Statement/v1',
        subject: transfer.files.map(({ name, digest }) => ({ name, digest })),
        predicateType: audience + '/' + role, predicate: { ...hold, ...predicate },
    };
}

// Each role must run in a separate trust domain. The delegate signs only the
// bytes reconstructed here. No signing service receives a registry credential.
async function seal(delegate, key, expected) {
    const signature = await delegate(signingInput(expected));
    return assemble(expected, signature, key, keyId(key));
}

function observation(state, live, now) {
    const { policy, evidence, target } = state;
    const { started, tag } = target;
    const { observedAt, grantsAt } = checkObservations(target, policy, live);
    checkBaseline(evidence, live, tag);
    assert(Number.isSafeInteger(observedAt) && Number.isSafeInteger(grantsAt));
    assert(grantsAt <= observedAt && started >= policy.validFrom && started <= observedAt && observedAt <= now);
    assert(Date.parse(evidence.scan.queriedAt) <= observedAt);
    const deadline = Math.min(policy.validUntil, started + day, observedAt + 5 * minute, grantsAt + 7 * day);
    assert(now < deadline, 'Expired evidence');
    return deadline;
}

function review(state, id, build, live, phase) {
    return statement('reviewer', state.transfer, { id, phase, buildSHA256: digest(build), live });
}

export function authority({ anchor, loadPolicy, readQualified, observe, signBuild, signReview, signDecision }) {
    function inspect(archives, request) {
        const policy = snapshot(loadPolicy());
        const keys = trusted(policy, anchor, Date.now());
        const evidence = snapshot(readQualified());
        const transfer = compareFiles(policy.repo, evidence.pkg, policy.revision, archives, request);
        const target = qualifyTarget(policy, evidence, transfer);
        const build = statement('builder', transfer, {
            policySHA256: anchor, evidenceSHA256: digest(evidence), context: evidence.context,
            registry: evidence.pkg.registry, candidate: policy.candidate, tag: target.tag, transfer,
        });
        return { keys, policy, evidence, target, transfer, build };
    }

    function lock(state, id) {
        const { policy, evidence } = state;
        const { ledger, repo, runId, candidate } = policy;
        const { registry, name } = evidence.pkg;
        const record = { ...hold, id, policySHA256: anchor };
        reserve(ledger.path, 'package', [registry, name], record);
        reserve(ledger.path, 'candidate', [registry, candidate], record);
        reserve(ledger.path, 'dispatch', [repo, runId], record);
        reserve(ledger.path, 'decision', id, record);
    }

    async function issue(archives, request) {
        const state = inspect(archives, request);
        const { policy, build, keys, transfer } = state;
        const id = randomUUID();
        lock(state, id);
        const started = Date.now();
        const live = snapshot(await observe(id, 'issue'));
        assert(live.observedAt >= started);
        const issuedAt = Date.now();
        const expiresAt = observation(state, live, issuedAt);
        const producer = await seal(signBuild, keys[0], build);
        const auditor = await seal(signReview, keys[1], review(state, id, producer, live, 'issue'));
        const decision = statement('issuer', transfer, {
            audience, id, issuedAt, expiresAt, policySHA256: anchor,
            buildSHA256: digest(producer), reviewSHA256: digest(auditor), transfer,
        });
        assert.deepEqual(inspect(archives, request).build, build);
        assert(Date.now() < expiresAt);
        const issuer = await seal(signDecision, keys[2], decision);
        const fresh = inspect(archives, request);
        assert.deepEqual(fresh.build, build);
        const now = Date.now();
        assert(issuedAt <= now && now < expiresAt);
        const proof = { id, issuedAt, expiresAt, live, producer, auditor, issuer };
        reserve(policy.ledger.path, 'issued', id, proof);
        return snapshot(proof);
    }

    async function redeem(input, archives, request) {
        const proof = snapshot(input);
        const { id, issuedAt, expiresAt, live, producer, auditor, issuer } = proof;
        const state = inspect(archives, request);
        const { keys, policy, build, transfer } = state;
        const root = policy.ledger.path;
        const { registry, name } = state.evidence.pkg;
        const { repo, runId, candidate } = policy;
        const record = { ...hold, id, policySHA256: anchor };
        function validateLock(claimed) {
            for (const [field, key, expected] of [
                ['package', [registry, name], record], ['candidate', [registry, candidate], record],
                ['dispatch', [repo, runId], record], ['decision', id, record], ['issued', id, proof],
                ...(claimed ? [['claimed', id, record]] : []),
            ]) {
                const path = join(root, field + '-' + digest(key));
                assert(regularFile(path).equals(Buffer.from(JSON.stringify(expected))), 'Changed reservation');
            }
        }
        validateLock(false);
        assert(Number.isSafeInteger(issuedAt) && issuedAt <= Date.now());
        assert.equal(expiresAt, observation(state, live, issuedAt));
        assert(Date.now() < expiresAt);
        verify(producer, build, keys[0], keyId(keys[0]));
        verify(auditor, review(state, id, producer, live, 'issue'), keys[1], keyId(keys[1]));
        verify(issuer, statement('issuer', transfer, {
            audience, id, issuedAt, expiresAt, policySHA256: anchor,
            buildSHA256: digest(producer), reviewSHA256: digest(auditor), transfer,
        }), keys[2], keyId(keys[2]));
        // Claim before any asynchronous revalidation. An interrupted claim remains frozen.
        reserve(root, 'claimed', id, record);
        const challenge = randomUUID();
        const started = Date.now();
        const current = snapshot(await observe(id, challenge));
        const deadline = observation(state, current, Date.now());
        assert(current.observedAt >= started && current.grantsAt >= live.grantsAt);
        assert.deepEqual(current, { ...live, observedAt: current.observedAt, grantsAt: current.grantsAt });
        const finalReview = await seal(signReview, keys[1], review(state, id, producer, current, challenge));
        assert.deepEqual(inspect(archives, request).build, build);
        validateLock(true);
        const spentAt = Date.now();
        assert(spentAt >= current.observedAt && spentAt < Math.min(deadline, expiresAt));
        reserve(root, 'spent', id, { ...record, spentAt, finalReview, proofSHA256: digest(proof) });
        return { ...hold, id, spentAt, transfer };
    }
    return Object.freeze({ issue, redeem });
}
