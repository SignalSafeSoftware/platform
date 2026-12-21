#!/usr/bin/env bash
set -euo pipefail
# Each language job has already resolved sources relative to its own package.
PYTHONPATH=.codex/skills/sonar-code-audit/scripts python - <<'PY'
import os
from pathlib import Path
import xml.etree.ElementTree as ET
from verify_sonar import (checked_revision, coverage_inventory, coverage_policy,
                          output_file, read_text, source_exists)

root = Path.cwd()
policy = Path('sonar-coverage.json')
revision = os.environ['GITHUB_SHA']
checked_revision(revision)


def source(package, name):
    path = Path(name)
    if not name or path.is_absolute() or '..' in path.parts:
        raise ValueError(f'Invalid package coverage source: {name}')
    if not path.is_relative_to(package):
        path = package / path
    if not source_exists(root, str(path)):
        raise ValueError(f'Missing coverage source: {path}')
    return str(path)


for name in coverage_policy(root, policy).reports:
    if not name.startswith('packages/'):
        continue
    _, owner, language, *_ = Path(name).parts
    package = Path('packages', owner)
    marker = package / 'coverage' / f'{language}-revision.txt'
    if read_text(root, str(marker)).strip() != revision:
        raise ValueError(f'Stale coverage: {marker}')

    text = read_text(root, name)
    if name.endswith('.xml'):
        document = ET.fromstring(text)
        if [node.text for node in document.findall('.//sources/source')] != ['.']:
            raise ValueError('Expected package-normalized Cobertura sources')
        for item in document.findall('.//class'):
            item.set('filename', source(package, item.attrib['filename']))
        updated = ET.tostring(document, encoding='unicode')
    else:
        updated = ''.join(
            'SF:' + source(package, line[3:].rstrip('\n')) + '\n' if line.startswith('SF:') else line
            for line in text.splitlines(keepends=True)
        )
    with output_file(root, name) as (report, _):
        report.write(updated)
        report.truncate()

print(len(coverage_inventory(root, policy)['eligibleFiles']), 'eligible files with complete native coverage')
PY
