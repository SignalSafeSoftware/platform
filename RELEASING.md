# Releases

Publish npm from typescript/ using a matching ts-v<version> tag; core Python packages publish from python/ using py-v<version>. Registry versions are independent. No publication is authorized by extraction work.
Run the applicable TypeScript checks and installed artifact tests before release. Publish the TypeScript platform-core package before platform-react, which declares it as a peer. Learning-react has no core dependency or core publication ordering requirement. Python distributions release independently from npm. Replace local pilot artifacts with registry versions only after the requested packages and dependencies are published.

The published 0.3.0 development manifest and normal npm lock use registry `@signalsafe/platform-core@0.1.1`; its public peer range remains `^0.1.0`. The pilot archive and first-publication sequence belong to historical preparation. Future releases still require normal frozen checks and independently verified registry archives.
