import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';

const readme = '# Example\n©\n';
const hash = (data, alg = 'sha256', format = 'hex') => createHash(alg).update(data).digest(format);
const serialize = value => Buffer.from(JSON.stringify(value));

export function entry(path, data) {
    const payload = Buffer.from(data);
    const header = Buffer.alloc(512);
    header.write(path);
    for (const [offset, number] of [[100, 0o644], [108, 0], [116, 0], [329, 0], [337, 0]]) {
        header.write(number.toString(8).padStart(6, '0') + ' ', offset);
    }
    header.write(payload.length.toString(8).padStart(11, '0') + ' ', 124);
    header.write('03316406010 ', 136);
    header.fill(32, 148, 156);
    header.write('0', 156);
    header.write('ustar', 257);
    header.write('00', 263);
    header.write(header.reduce((a, b) => a + b).toString(8).padStart(6, '0') + ' \0', 148);
    return Buffer.concat([header, payload, Buffer.alloc((512 - payload.length % 512) % 512)]);
}

export const pack = (...entries) => gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]));

export function fixture(version = '1.0.0', channel = 'latest', overrides = {}, revision = 'a'.repeat(40), name = '@signalsafe/platform-core') {
    const url = 'https://registry.npmjs.org/-/stage/package/' + name.replaceAll('/', '%2f');
    const pkg = {name, version, publishConfig: {access: 'public'}, ...overrides};
    const archive = pack(entry('package/LICENSE', 'fixture'), entry('package/dist/index.js', 'export {};'), entry('package/package.json', JSON.stringify(pkg, null, 2)), entry('package/README.md', readme));
    const integrity = 'sha512-' + hash(archive, 'sha512', 'base64');
    const approved = {name, version, revision, channel, sha256: hash(archive), integrity, archive};
    const file = name + '-' + version + '.tgz';
    const attachment = {content_type: 'application/octet-stream', data: archive.toString('base64'), length: archive.length};
    const dist = {shasum: hash(archive, 'sha1'), integrity, tarball: 'https://registry.npmjs.org/' + name + '/-/' + file};
    const published = {...pkg, _id: name + '@' + version, gitHead: revision, dist};
    const data = {
        _id: name, _attachments: {[file]: attachment}, name, access: 'public', 'dist-tags': {[channel]: version},
        versions: {[version]: published}, readme,
    };
    const request = {method: 'POST', url, body: serialize(data)};
    return {approved, request, data, file, published, attachment};
}
