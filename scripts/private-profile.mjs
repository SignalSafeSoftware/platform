// Keep release expectations independent of candidate-controlled workflow metadata.
export const families = new Map([
    ['platform', ['1505114249', '462029712', 'platform-core', 'platform-react']],
    ['learning', ['1505168093', '462075111', 'learning-core', 'learning-react']],
    ['content-editors', ['1504760319', '461705912', 'content-editor-react', 'slide-editor-react']],
    ['simulator', ['1503420420', '460518279', 'simulator-core', 'simulator-react', 'simulator-device',
        'simulator-editor-react', 'simulator-theme-bootstrap']],
    ['tree-spec-editors', ['1503420474', '460518358', 'tree-spec-editor-core', 'tree-spec-editor-react',
        'tree-spec-editor', 'tree-spec-editor-theme-bootstrap']],
]);
function scope(repo) {
    const packages = families.get(repo).slice(2).map(name => ({ name: '@signalsafe/' + name, slot: 'npm' }));
    if (['platform', 'learning'].includes(repo)) packages.push({ name: 'signalsafe-' + repo + '-core', slot: 'python' });
    return packages;
}

// Match the collector's UTF-16 code unit order, independent of runner locale.
// A locale-aware sort would change sealed file lists and case-sensitive job names.
export function compareNames(left, right) {
    if (left === right) return 0;
    return left < right ? -1 : 1;
}

function addPythonFamily(repo, jobs, inputs, producers) {
    producers.push('python', ...(repo === 'learning' ? ['paired'] : ['core', 'react']));
    inputs.push('.github/workflows/python.yml', '.github/actions/setup/action.yml',
        'packages/core/python/uv.lock', 'packages/core/python/pyproject.toml',
        'packages/core/typescript/package.json', 'packages/react/typescript/package.json');
    jobs.push('react on Node 24', 'react on Node 26', 'core on Node 24',
        repo === 'platform' ? 'core on Node 22' : 'core on Node 26');
    for (const minor of [12, 13, 14, 15]) {
        jobs.push('python / checks (3.' + minor + ')', 'python / latest checks (3.' + minor + ')');
    }
    if (repo === 'learning') {
        inputs.push('.github/workflows/react-tests.yml', '.github/actions/check-react/action.yml',
            '.github/actions/restore-build/action.yml');
        jobs.push('Build React package and showcase on Node 24');
        for (const shard of [1, 2, 3, 4]) jobs.push('Browser shard ' + shard + ' of 4');
        for (const node of [24, 26]) {
            const prefix = 'react-tests-' + node + ' / Node ' + node + ' · ';
            jobs.push(prefix + 'complete React coverage');
            for (const shard of [1, 2, 3]) jobs.push(prefix + 'React shard ' + shard + ' of 3');
        }
    }
}

function addContentEditors(jobs, inputs, producers) {
    producers.push('archives');
    inputs.push('packages/page/react/package.json', 'packages/slide/react/package.json', 'upstreams.json');
    jobs.push('Page Editor on React 18', 'Page Editor on React 19', 'Page Editor package and gallery',
        'Slide Editor with retained and workspace Page Editor');
    for (const shard of [1, 2, 3, 4, 5, 6, 7, 8]) jobs.push('Page Editor browser tests (' + shard + '/8)');
}

function addPackageMatrix(repo, slugs, jobs, inputs, producers) {
    producers.push(...slugs);
    jobs.push('plan', 'consumers');
    const roots = ['core', 'editor/react', 'theme/bootstrap',
        ...(repo === 'simulator' ? ['ui/react', 'device/react'] : ['canvas/react'])];
    inputs.push(...roots.map(root => 'packages/' + root + '/package.json'));
    for (const slug of slugs) {
        jobs.push(slug + ' (Node 24)');
        if (slug !== 'simulator-editor-react') jobs.push(slug + ' (Node 22)');
        if (repo === 'simulator' && slug !== 'simulator-editor-react') {
            for (const node of ['19.0.0', 19, 20, 21, 22, 23, 24]) jobs.push('Packed ' + slug + ' (Node ' + node + ')');
        }
    }
}

// Independent expectations. A workflow change requires a new profile review.
export function profile(repo) {
    const slugs = families.get(repo).slice(2);
    const jobs = ['Required migration checks', 'Check label and owner approval (publishing paused)'];
    const inputs = ['.github/workflows/ci.yml', 'yarn.lock', 'package.json', 'sonar-coverage.json',
        'scripts/release.mjs', 'docs/release-baseline.json'];
    const producers = ['receipt', 'scan', 'candidate'];
    const paired = ['learning', 'platform'].includes(repo);
    if (paired || repo === 'content-editors') jobs.push('Combined coverage and dependency audit');
    if (paired) {
        addPythonFamily(repo, jobs, inputs, producers);
    } else {
        inputs.push('.github/actions/setup-packages/action.yml');
        if (repo === 'content-editors') addContentEditors(jobs, inputs, producers);
        else addPackageMatrix(repo, slugs, jobs, inputs, producers);
    }
    return {
        jobs: jobs.toSorted(compareNames), inputs: inputs.toSorted(compareNames),
        producers: producers.toSorted(compareNames), packages: scope(repo),
    };
}
