#!/usr/bin/env bash
# The inputs are exact-run artifacts, never freshly built substitutes.
set -euo pipefail
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  jq -e '.repository.private == true and .repository.fork == false and .repository.full_name == "SignalSafeSoftware/platform"' "$GITHUB_EVENT_PATH" > /dev/null
fi
mkdir -p coverage
git tag --list > coverage/tags.txt
for owner in core react; do
  curl --proto '=https' -fsS --retry 3 "https://registry.npmjs.org/@signalsafe%2fplatform-$owner" -o "coverage/$owner.json"
done
curl --proto '=https' -fsS --retry 3 https://pypi.org/pypi/signalsafe-platform-core/json -o coverage/python.json
python -m coverage run --rcfile=/dev/null --branch --include=scripts/rehearse.py -m unittest discover -s tests -p test_rehearsal.py
python -m coverage report --rcfile=/dev/null --fail-under=100
python -m coverage xml --rcfile=/dev/null -o coverage/rehearsal.xml
