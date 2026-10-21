# Releases

Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run the applicable TypeScript checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The candidate replaces the platform-core pilot dev archive declaration with registry version 0.1.0. Its npm lock must be regenerated normally after platform-core first publication, followed by fresh frozen checks before platform-react publication. Local archive consumers prove compatibility before approval; they do not establish registry availability.
