import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sha = data => createHash('sha256').update(data).digest('hex');
const git = ref => execFileSync('git', ['rev-parse', ref], { encoding: 'utf8' }).trim();
export const revision = git('HEAD');
const tree = git('HEAD^{tree}');
export function bundle(t, source = { revision, tree }) {
    const { revision, tree } = source;
    const base = mkdtempSync(join(tmpdir(), 'platform-observe-'));
    t.after(() => rmSync(base, { recursive: true, force: true }));
    const directory = join(base, 'bundle');
    mkdirSync(directory);
    const context = {
        repository: 'SignalSafeSoftware/platform', repositoryID: '1513306190', ownerID: '274973613',
        revision, tree, runId: '12', runAttempt: '1', workflow: '.github/workflows/ci.yml', workflowID: '469885233',
        event: 'push', ref: 'refs/heads/main', conclusion: 'failure', artifacts: {},
    };
    const receipt = { revision, runId: '12', runAttempt: '1', publish: false, packages: [] };
    const scan = {
        project: 'SignalSafeSoftware_platform-successor', scope: { branch: 'main' }, revision,
        revisionEvidence: { isMain: true, commit: { sha: revision } },
        task: { analysisId: 'scan', status: 'SUCCESS' }, analysisId: 'scan', qualityGate: { status: 'OK' },
        failures: ['open finding'], measures: { sca_count_any_issue: '1' }, dependencyRisks: [{ status: 'OPEN' }, { status: 'SAFE' }, { status: 'FIXED' }],
    };
    const artifacts = {};
    for (const slot of ['core', 'react', 'python']) {
        const items = artifacts[slot] = { 'revision.txt': revision + '\n' };
        const python = slot === 'python';
        const { name, version: declared } = python
            ? { name: 'signalsafe-platform-core', version: /^version = "(.+)"$/m.exec(readFileSync('packages/core/python/pyproject.toml', 'utf8'))[1] }
            : JSON.parse(readFileSync('packages/' + slot + '/typescript/package.json'));
        const version = slot === 'core' ? source.version ?? declared : declared;
        const files = {};
        receipt.packages.push({ name, version, status: 'occupied', tag: name.replace('@signalsafe/', '') + '/v' + version, files });
        if (python) {
            items.SHA256SUMS = '';
            for (const suffix of ['-py3-none-any.whl', '.tar.gz']) {
                const filename = 'signalsafe_platform_core-' + version + suffix;
                items[filename] = 'test-' + suffix;
                files[filename] = { sha256: sha(items[filename]) };
                items.SHA256SUMS += files[filename].sha256 + '  ' + filename + '\n';
            }
        } else {
            const filename = 'signalsafe-platform-' + slot + '-' + version + '.tgz';
            items[filename] = source.archives?.[slot] ?? 'test-' + slot;
            const integrity = 'sha512-' + createHash('sha512').update(items[filename]).digest('base64');
            items[filename + '.sri'] = integrity;
            files[filename] = { sha256: sha(items[filename]), integrity };
        }
    }
    function seal() {
        artifacts.receipt = { 'rehearsal.json': JSON.stringify(receipt) };
        artifacts.scan = { 'sonar-verification.json': JSON.stringify(scan, null, 2) + '\n' };
        let index = 0;
        for (const [slot, items] of Object.entries(artifacts)) {
            const cwd = join(base, slot);
            mkdirSync(cwd);
            for (const [name, bytes] of Object.entries(items)) {
                if (bytes === null) symlinkSync('other', join(cwd, name));
                else writeFileSync(join(cwd, name), bytes);
            }
            const file = join(directory, slot + '.zip');
            execFileSync('zip', ['-qy', file, ...Object.keys(items)], { cwd });
            context.artifacts[slot] = { id: String(++index), digest: 'sha256:' + sha(readFileSync(file)) };
        }
        const raw = JSON.stringify(context);
        writeFileSync(join(directory, 'context.json'), raw);
        return sha(raw);
    }
    return { directory, receipt, scan, artifacts, context, seal, output: join(base, 'observation') };
}
