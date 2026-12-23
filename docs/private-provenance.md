# Private Platform artifact evidence

This records which bytes an observer checked for a completed, protected Platform main push. It can record a failed run. A valid observation always carries `publish: false`. It grants no registry access, clears no findings and cannot replace native build or registry provenance. Keep all inputs and outputs private, including the signed statement. They identify private builds.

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
