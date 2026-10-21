# Releases

Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run both language checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The Python 0.4.0 Company-free candidate requires servicePhilosophy 0.1.2 and SQLPhilosophy 0.3.4 in the coordinated release set. The preserved canonical pilot used a vendored SQLPhilosophy override. The candidate manifest removes that override; its registry lock is intentionally not finalized against unpublished sibling versions. Regenerate the lock after those releases exist, then rerun frozen checks before publication. TypeScript and Python versions are independent. See [current release preparation](docs/release-candidate-2026-10-21.md).
