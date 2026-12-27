#!/usr/bin/env bash
# The inputs are exact-run artifacts, never freshly built substitutes.
set -euo pipefail
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  # This guard authorizes local artifact checks only. It grants no release access.
  jq -se 'length == 1 and (.[0] |
    $ENV.GITHUB_REPOSITORY == "SignalSafeSoftware/platform" and .repository.full_name == $ENV.GITHUB_REPOSITORY and
    $ENV.GITHUB_REPOSITORY_ID == "1513306190" and .repository.id == 1513306190 and
    $ENV.GITHUB_REPOSITORY_OWNER_ID == "274973613" and .repository.owner.id == 274973613 and
    .repository.default_branch == "main" and .repository.archived == false and .repository.fork == false and
    ((.repository.private == true and .repository.visibility == "private") or
     (.repository.private == false and .repository.visibility == "public")) and
    ((($ENV.GITHUB_EVENT_NAME == "push" or $ENV.GITHUB_EVENT_NAME == "workflow_dispatch") and
      $ENV.GITHUB_REF == "refs/heads/main" and $ENV.GITHUB_REF_PROTECTED == "true") or
     ($ENV.GITHUB_EVENT_NAME == "pull_request" and $ENV.GITHUB_BASE_REF == "main" and
      .pull_request.base.ref == "main" and .pull_request.base.repo.id == .repository.id and
      (.number | type == "number" and . > 0 and floor == .) and
      $ENV.GITHUB_REF == "refs/pull/\(.number)/merge"))
  )' "$GITHUB_EVENT_PATH" > /dev/null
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
