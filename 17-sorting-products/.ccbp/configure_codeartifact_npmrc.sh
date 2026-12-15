#!/bin/bash

# Configure npm/pnpm to use AWS CodeArtifact for runtime user package installs.
# Skips gracefully when AWS credentials are unavailable (e.g. local docker run).
#
# Usage:
#   configure_codeartifact_npmrc.sh           # --force (default): always refresh token
#   configure_codeartifact_npmrc.sh --force   # always refresh token
#   configure_codeartifact_npmrc.sh --if-stale  # refresh only when token is stale or missing

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
exec python3 "${SCRIPT_DIR}/configure_codeartifact_npmrc.py" "$@"
