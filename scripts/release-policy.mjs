import assert from 'node:assert/strict';

export const successor = {name: 'SignalSafeSoftware/platform', id: 1513306190, selector: ''};
export const repo = '.';

export function archiveSeal(pkg, file) {
    assert.deepEqual(Object.keys(pkg.files), [file]);
    return pkg.files[file];
}

export function checkManifest(packed) {
    assert.equal(packed.scripts.prepare, undefined, 'Unexpected publishing hook');
    // The original npm-only build hook must never execute during rehearsal.
    assert([undefined, 'npm run build'].includes(packed.scripts.prepublishOnly));
    assert.deepEqual(packed.publishConfig, {access: 'public'}, 'Unexpected publish configuration');
}

export function retainEvidence(directory) {
    assert.equal(directory, undefined, 'Unexpected evidence directory');
}
