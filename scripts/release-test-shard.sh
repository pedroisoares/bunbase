#!/usr/bin/env bash
# Run one shard of the release test suite from the root of a release checkout.
#
# Usage: release-test-shard.sh <agents|plugins|others> <include-templates: true|false>
#
# The plugin suites are the slowest part by a wide margin, so they get runners of their own and everything else shares the third one. app-plugin-agents alone took 19 of the plugin shard's 20 minutes, and next to the other plugins on one runner its database-backed tests ran into their 30-second timeouts, so it has a shard to itself, as in Quality. Together the shards cover what `bun run test` covers. The template suites run only when include-templates is true: otherwise the create-app smoke test runs them against the packed packages, which is the stronger check.
set -euo pipefail

USAGE='usage: release-test-shard.sh <agents|plugins|others> <include-templates>'
SHARD="${1:?$USAGE}"
INCLUDE_TEMPLATES="${2:?$USAGE}"

# --no-sort starts each package as soon as a slot is free instead of waiting for its workspace dependencies.
RECURSIVE=(scripts/run-workspaces.mjs test --no-sort)

AGENTS='@nocobase/app-plugin-agents'

case "$SHARD" in
  agents)
    bun "${RECURSIVE[@]}" --filter "$AGENTS"
    ;;
  plugins)
    bun "${RECURSIVE[@]}" --filter './packages/plugins/**' --filter "!$AGENTS"
    ;;
  others)
    FILTERS=(--filter '!./packages/plugins/**')
    if [ "$INCLUDE_TEMPLATES" != "true" ]; then
      FILTERS+=(--filter '!./packages/templates/**')
    fi
    bun run scripts:test
    bun "${RECURSIVE[@]}" "${FILTERS[@]}"
    bun run db:test
    ;;
  *)
    echo "::error::Unknown test shard: $SHARD" >&2
    exit 1
    ;;
esac
