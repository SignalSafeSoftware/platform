# Private Platform artifact evidence

This records which bytes an observer checked for a completed, protected Platform main push. It can record a failed run. A valid observation always carries `publish: false`. It grants no registry access, clears no findings and cannot replace the [private build and registry proofs](../.codex/skills/sonar-code-audit/references/publishing-enforcement.md#private-npm-cutover-requirements). Keep all inputs and outputs private, including the signed statement. They identify private builds.

Use reviewed copies of these tools from the Platform root. Keep the reader separate from the offline observer. Use Node 24, Git at `/usr/bin/git` with `--no-lazy-fetch`, a complete local Git object database for the reviewed revision, and Info-ZIP at `/usr/bin/unzip`. The observer needs no packages, GitHub login, registry token or network. Use fresh paths under a private directory outside Git. Never run code supplied inside the artifacts.

## Collect from GitHub

Use an authorized read-only GitHub CLI session. Set `REVISION`, `RUN` and `ATTEMPT` from a separate review of the protected main push, and `BUNDLE` to a new directory. Collect before the one-day artifact expiry.

```sh
umask 077
node --input-type=module -e '
  import {collect} from "./scripts/collect-platform.mjs";
  console.log(collect(...process.argv.slice(1)));
' "$BUNDLE" "$REVISION" "$RUN" "$ATTEMPT"
```

Record the printed SHA-256 of the context as `CONTEXT_PIN` through an authenticated channel separate from the bundle. Confirm the immutable repository and workflow IDs, commit, tree, run, attempt and five GitHub artifact IDs and digests with the trusted reader. Never learn a trust pin from an unverified bundle. Transfer the entire directory to the offline observer. Retain an independent copy for verification. Discard incomplete collections.

## Observe offline

A one-time local rehearsal generates a disposable Ed25519 key in memory. The command writes only the public key and signed statement to a new directory. Keep the printed public-key fingerprint separately as `KEY_PIN`. A disposable key proves continuity only for a recipient who trusts that fingerprint.

```sh
node scripts/private-provenance.mjs observe "$BUNDLE" "$CONTEXT_PIN" "$OUTPUT"
```

For a separately controlled private observer, use the following commands instead. Pre-pin the authorized Ed25519 public key's DER SubjectPublicKeyInfo SHA-256 from a trusted record. Use a dedicated observation key, check its validity and revocation externally and stop if unknown. Keep the signing service isolated from CI. Use a new request file.

```sh
node scripts/private-provenance.mjs request "$BUNDLE" "$CONTEXT_PIN" "$REQUEST"
```

The observer must independently reconstruct and compare the request, verify the source identity, package subjects and actual run outcome, and authorize only Platform's private rehearsal predicate. Sign the exact binary [DSSE pre-authentication encoding](https://github.com/secure-systems-lab/dsse/blob/master/protocol.md) with Ed25519. Return the public DER file and raw 64-byte signature. Platform never needs the external private key.

```sh
node scripts/private-provenance.mjs attach "$BUNDLE" "$CONTEXT_PIN" "$OUTPUT" "$PUBLIC_DER" "$KEY_PIN" "$SIGNATURE"
```

## Verify independently

Use the trusted context and key pins, the retained inputs and the matching Git objects. A verifier reconstructs the [in-toto statement](https://github.com/in-toto/attestation/blob/main/spec/v1/statement.md) and verifies the detached signature. A mismatch exits nonzero. Never retry by substituting values from the failed evidence.

```sh
node scripts/private-provenance.mjs verify "$BUNDLE" "$CONTEXT_PIN" "$OUTPUT" "$KEY_PIN"
```

The four subjects are the two Yarn tarballs, wheel and source distribution. The statement binds their names, byte counts, digests, package identities, source inputs, producer ZIPs, receipt and Sonar report. It relies on the reviewed workflow for package internals and consumer checks. The observer verifies file identity without executing or reinstalling package code. A signature does not independently establish builder identity, current branch state, signing time, release eligibility or signer revocation. Preserve both pins and the review record in separate trusted storage. Repeat collection and review for every new revision or attempt.

## Qualify a private Yarn dispatch

Use this separate offline check for one exact Yarn candidate. Its only successful outcome is a verified **hold**. No registry writer, environment grant, key enrollment or automatic workflow is included. Python archives remain subjects of the build. A Yarn approval cannot authorize PyPI.

### Trust boundary

Run a trusted copy from a protected checkout with the corresponding Git objects, including the first parent, and a trustworthy UTC clock. The reader uses read-only GitHub access. The verifier needs the tools above plus `/usr/bin/tar`. Keep the verifier and the two managed signing identities outside candidate jobs. Keep all paths on an operator-controlled private filesystem. A policy pin supplied by a candidate, a developer test key or an ephemeral observation key has no authority.

1. Use the existing owner's first-attempt dispatch for one version-changing merge. The reader calls `collectDispatch(bundle, revision, runId)` from `scripts/collect-platform.mjs` with strings. Compare the returned context SHA-256 with an independent review of the private protected head, actor, PR, labels, jobs and six immutable ZIPs. Failed jobs and push observations cannot qualify.
2. The builder must independently establish the exact build and tested bytes before signing. Obtain `claim` from `dispatchEvidence(bundle, contextSHA256, candidate)` in `scripts/platform-evidence.mjs`. Keep the builder identity separate from the reader. The four file subjects, candidate file list, Git input digests, receipt and scan bind the statement to this run. Check the isolated installed-consumer results. Never sign a downloaded statement blindly.
3. A separate trusted policy authority pins a single-use policy through an authenticated channel. Check revocation and rotate the pin on any change. The reviewer must refresh head, PR, label, registry, reservation, disclosure, license and security evidence independently. Obtain the reviewer statement with `reviewStatement(claim, buildEnvelope, policy, observations)` from `scripts/private-release.mjs`. Only sign observations supported by the retained primary reports. Missing access or conflicting evidence stops qualification.
4. For each role send the exact `signingInput(statement)` bytes to its own external Ed25519 signer. Use `assemble(statement, rawSignature, publicKey, expectedKeyId)` from `scripts/private-signature.mjs` for each envelope. Store only `build.json`, `review.json` and `observations.json` in the proof directory. Keep private keys outside these tools.
5. Run the check with the independently supplied policy digest. A nonzero exit requires investigation. Keep the proof directory, policy, input files, review evidence and receipt together in private retention.

```sh
node scripts/verify-private-release.mjs "$BUNDLE" "$PROOFS" "$POLICY" "$POLICY_SHA256" "$LEDGER"
```

Use compact UTF-8 `JSON.stringify` with no trailing newline for envelopes, observations and policy. Preserve key order when reconstructing signed statements. Use lowercase SHA-256 hex over the precise bytes. Use integer Unix milliseconds for all policy and observation times. The [synthetic tests](../tests/private-release.test.mjs) exercise the wire format with temporary keys and invented data. They are never live evidence.

### Required inputs

| Policy fields | Independently reviewed value |
| --- | --- |
| `audience` | `https://github.com/SignalSafeSoftware/platform/private-verification/v1` |
| `builder`, `reviewer`, `revoked` | Distinct base64 DER SPKI keys and latest revoked key SHA-256 list |
| `validFrom`, `validUntil`, `ledger` | At most seven days covering the dispatch, exclusive expiry and canonical absolute path to a persistent operator-owned mode 0700 directory |
| `revision`, `runId`, `pull`, `candidate`, `approval` | Full main SHA, string run ID, integer merged PR number, exact scoped package with version and either `prerelease` or `production` |
| `contextSHA256`, `inputsSHA256`, `filesSHA256` | Raw context, reviewed predicate input digest map and sorted list of candidate tar paths |
| `eligibleSHA256`, `withdrawnSHA256` | Complete eligible source array and separately reviewed Safe withdrawals in report order. Use the digest of `[]` for no withdrawals. Never include a backport as a withdrawal. |
| Optional `picomatchReviewSHA256` | SHA-256 of `JSON.stringify({ project, analysisId, revision, inputsSHA256, validUntil, risk })` in this order. Use the exact Sonar project, analysis ID, policy fields and entire unmodified Safe risk object from that main analysis. Omit the field unless exactly one reviewed backport is present. |

For all five repositories the independent reviewer must verify the [picomatch backport](dependency-patches.md) on the exact dispatch revision before endorsing it. Retain the upstream source, patch comparison, passing installation and regression checks for every affected path, and the signed review with the private evidence. Compare the authenticated input hashes to trusted Git objects, including the patch, Yarn lock, applicable example locks, audit and path guards. Recheck that no supported fix exists. A Safe status alone is insufficient. This field never grants permission to change Sonar status.

Only CVE-2026-138148 on development-only picomatch 4.0.7 with the reviewed patch and exact repository scope qualifies. Expire the review with the policy, no later than 2027-01-02 00:00 UTC. Revoke it immediately if a supported fix appears or any verification changes. A new analysis requires fresh review. Open or accepted findings, warnings, nonzero dependency counts and all other unverified risks still block. Both verification modes remain on hold.

The signed [observation contract](../scripts/private-release.mjs) requires the exact publisher list for Core, React and Python. It models the proposed least-privilege bindings, without changing current grants. Each npm grant must contain only `createStagedPackage`. The signed `npm` observation requires `require2FA: true`, `tokensAllowed: false` and no pending stages before submission. Supply the complete authenticated registry observation time in `grantsAt` and independent recheck time in `observedAt`. The maximum ages are seven days and five minutes respectively. The dispatch must be less than one day old. Supply the matching registry baseline and current channel version. Only an absent prerelease tag may have a null channel version. Preserve all warnings and findings. Any change to approval, grants or availability invalidates the review immediately.

The offline verifier trusts the roles for facts outside the retained evidence. It does not query registries, provision signers, establish registry-native provenance or provide distributed locking. Use a single protected ledger across restarts. A preexisting reservation, previously recorded run or interrupted verification requires manual reconciliation. Never retry by changing the ledger. A future privileged operation would need its own live rechecks, atomic registry reservation, independent authorization and verification of both private build provenance and the separate registry publish attestation. No receipt here authorizes it.

## Single-use private transfer verification

The shared [decision service](../scripts/private-decision.mjs) issues and consumes a signed **hold**. The audience is limited to the private transfer checker. Every signed statement excludes staging and publication. The service contains no registry client or credential exchange. The tests use temporary Ed25519 keys.

Install reviewed verifier code independently of build workspaces. Only a trusted operator can construct `authority`. Keep the anchor, readers, ledger, signing services and clock outside candidate control. Only the archives, captured request and returned proof travel through the issue and redemption interface. Never expose an endpoint that signs caller-supplied bytes. Keep raw requests, failures and signatures in private storage.

| Operator input | Required behavior |
| --- | --- |
| `anchor`, `loadPolicy` | Pin the exact policy digest outside the build. Reread active policy and revocations. Stop on unavailability, replacement or expiry. |
| `readQualified` | Independently reconstruct the current approved dispatch, producer files, consumer evidence, release baseline, scan and build inputs. Platform provides `platformInput`. The other families require their own trusted dispatch collectors before operational use. Never promote a push observation. |
| `observe` | Independently read live approval, protected main, exact complete publisher inventory, tag and version availability, reviews, outstanding risks and pending reservation. Recheck on a fresh challenge at redemption. Fail closed on incomplete reads. |
| `signBuild`, `signReview`, `signDecision` | Return detached 64-byte Ed25519 signatures for the respective private DSSE statements. Distinct trusted services must authorize and independently verify their own inputs. The checker reconstructs and authenticates every envelope against pinned public keys. |

Use the existing policy fields above with audience `https://github.com/SignalSafeSoftware/platform/private-transfer-check/v1`. Replace the two public key fields with `keys.builder`, `keys.reviewer` and `keys.issuer`. Bind `repo` to the repository slug, `required` to the complete sorted job list and `evidenceSHA256` to the complete reconstructed input. The [family profiles](../scripts/private-profile.mjs) check the jobs, producer slots, subjects and source paths. Review any drift against the hosted workflow before changing them.

Use one private single-host ledger with an operator-pinned canonical `path`, `device` and `inode` as strings. It must support exclusive creation and file and directory synchronization. Claims serialize a package across versions. Consume each dispatch, version and decision once. The service claims before asynchronous revalidation and records completion only after rechecking the proof, locks, policy, archive and request. Failure, timeout, lost state or a competing claim leaves the package frozen for independent reconciliation. Do not reset storage, restore stale snapshots or use independent runner disks. Deployment requires protected persistent storage with rollback prevention.

[Transfer verification](../scripts/transfer.mjs) accepts one canonical Yarn 4.19.0 staging POST captured before transport. The signature binds the method and destination alongside the body. Direct uploads fail verification. The frozen result includes the exact body hash, length, artifact digests and reviewed file-list hash. Retain the archive separately. For Python, compare the wheel and source archive as one set. A Yarn decision cannot authorize Python. No check here establishes a registry write, native provenance or post-upload integrity.
