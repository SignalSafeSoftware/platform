# Temporary build dependency patch

The platform maintainers should review [picomatch 4.0.7](https://github.com/advisories/GHSA-xf29-59h2-f9gj) by 2027-01-02 or when a supported fix ships, whichever comes first. Keep CVE-2026-138148 visible and the existing path restrictions enabled.

The Yarn root backports the two globstar changes in [upstream #202](https://github.com/micromatch/picomatch/pull/202) at `1470a59e4e6c3bc3c1d04f98c9ab032837107baa` to both parser paths. Only the diff context changed. The registry archive has integrity `sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==`. The [patch](../.yarn/patches/picomatch-npm-4.0.7-2906b103fe.patch) has SHA-256 `f10928d999fcb91a16f3151aaee3e1afad14278371c3db2e6a071a666368aa49`.

CI checks the Yarn descriptors, resolutions, archive checksums and installed matcher code. Keep the original package identity in every audit. The reviewed change covers the installed library. Continue rejecting line terminators in build paths because tools can embed their own matcher code.

A Sonar Safe review applies only to the verified development paths at the recorded revision. Reopen it if the evidence changes or expires. A matching version alone cannot prove that the patch is installed. Artifact qualification requires a fresh independent review for the exact analysis and source inputs. The publication hold remains in force.

Compare clean installs for both entry points with fast paths on and off. Verify globstars match line breaks while dotfiles, depth and extension filters keep working. Inspect every resolved copy. Remove the two resolutions, diff and temporary audit handling together after verifying the official fix. Regenerate the lock, recheck audit identities and rerun repository checks, including release profile verification. If the backport fails, keep releases blocked.

## Independent npm checks

The React peer matrix installs build tools outside Yarn. The temporary manifest uses the [upstream merge of #202](https://github.com/micromatch/picomatch/commit/838c9d791cbd0e7c92e858f71ae38f6597416c09), including its bracket negation and POSIX punctuation fixes. The [shared guard](../scripts/check-paths.mjs) pins the source and SHA-512, rejects missing or extra copies before `npm ci` and preserves the 4.0.7 audit identity. Remove this override with the Yarn patch on the same review schedule after verifying the official fix.

The [upstream license](picomatch-LICENSE.txt) accompanies the source patch.
