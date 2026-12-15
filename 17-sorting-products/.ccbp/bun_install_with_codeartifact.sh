#!/bin/bash

# Run bun install with proactive CodeArtifact token refresh and a single retry on failure.
# Usage: bun_install_with_codeartifact.sh [bun install args...]

export HOME="${HOME:-/home/nxtwave}"
export BUN_INSTALL_CACHE_DIR="${BUN_INSTALL_CACHE_DIR:-/home/nxtwave/.cache/bun}"

# --- Prewarm coordination ---------------------------------------------------
# A background "prewarm" install may be running from container boot. A real
# (user/submit) install must take precedence: terminate the prewarm and take
# over. The prewarm records its own process group and yields the moment a real
# install starts, so only one install touches the project at a time.
PREWARM_LOCK="/tmp/.prewarm_install.lock"
PREWARM_PID="/tmp/.prewarm_install.pid"

if [ -n "${CCBP_PREWARM:-}" ]; then
  # This invocation IS the prewarm: hold the lock and record our process group.
  if command -v flock >/dev/null 2>&1; then
    exec 9>"$PREWARM_LOCK"
    flock -n 9 || exit 0
  fi
  ps -o pgid= -p $$ 2>/dev/null | tr -d ' ' > "$PREWARM_PID" 2>/dev/null || true
else
  # Real install: kill any running prewarm, then take the lock.
  if [ -f "$PREWARM_PID" ]; then
    _prewarm_pgid="$(cat "$PREWARM_PID" 2>/dev/null)"
    if [ -n "$_prewarm_pgid" ] && kill -0 "-$_prewarm_pgid" 2>/dev/null; then
      kill -TERM "-$_prewarm_pgid" 2>/dev/null || true
    fi
    rm -f "$PREWARM_PID" 2>/dev/null || true
  fi
  if command -v flock >/dev/null 2>&1; then
    exec 9>"$PREWARM_LOCK"
    flock -w 30 9 || true
  fi
fi
# ----------------------------------------------------------------------------

if [ -f /home/nxtwave/.ccbp/codeartifact-config.pid ]; then
  wait "$(cat /home/nxtwave/.ccbp/codeartifact-config.pid)" 2>/dev/null || true
fi

if [ -x /home/nxtwave/.ccbp/configure_codeartifact_npmrc.sh ]; then
  /home/nxtwave/.ccbp/configure_codeartifact_npmrc.sh --if-stale || true
fi

# Map pnpm-style silent flag; inject hoisted linker for every install.
_bun_args=()
_silent=0
_inject_hoisted=0
for _arg in "$@"; do
  if [ "$_arg" = "-s" ] || [ "$_arg" = "--silent" ]; then
    _silent=1
    continue
  fi
  if [ "$_arg" = "install" ] || [ "$_arg" = "i" ]; then
    _inject_hoisted=1
  fi
  _bun_args+=("$_arg")
done

if [ "$_inject_hoisted" -eq 1 ]; then
  _has_linker=0
  for _arg in "${_bun_args[@]}"; do
    if [ "$_arg" = "--linker" ]; then
      _has_linker=1
      break
    fi
  done
  if [ "$_has_linker" -eq 0 ]; then
    # Hoisted linker is configured in ~/.bunfig.toml (see configure_codeartifact_npmrc.py).
    _bun_final=(install)
    _skip_next=0
    for _arg in "${_bun_args[@]}"; do
      if [ "$_skip_next" -eq 1 ]; then
        _skip_next=0
        continue
      fi
      if [ "$_arg" = "install" ] || [ "$_arg" = "i" ]; then
        continue
      fi
      _bun_final+=("$_arg")
    done
    _bun_args=("${_bun_final[@]}")
  fi
fi

if [ "$_silent" -eq 1 ]; then
  export BUN_INSTALL_VERBOSE=0
fi

_ensure_supported_lockfile() {
  if [ ! -f package-lock.json ]; then
    return 0
  fi

  _lockfile_version="$(
    python3 -c '
import json
try:
    print(int(json.load(open("package-lock.json")).get("lockfileVersion", 1)))
except Exception:
    print(1)
' 2>/dev/null || echo 1
  )"

  case "$_lockfile_version" in
    ''|*[!0-9]*) _lockfile_version=1 ;;
  esac

  if [ "$_lockfile_version" -ge 2 ]; then
    return 0
  fi

  _helper="/home/nxtwave/.ccbp/replace_v1_lockfile_from_boilerplate.py"
  if [ ! -f "$_helper" ]; then
    return 1
  fi
  python3 "$_helper" >/dev/null 2>&1
}

_ensure_supported_lockfile || exit 1

# --- S3 tarball mirror (optional) -------------------------------------------
# When NPM_MIRROR_BASE is set, bun.lock tarball URLs are pointed at the S3 mirror
# so those packages skip CodeArtifact. This is a local text edit (no network), a
# no-op when nothing changes, and the mirror URLs stay in bun.lock so later
# installs keep using them. Packages missing from the mirror fall back to
# CodeArtifact (see _mirror_fallback below).
_MIRROR_PY="/home/nxtwave/.ccbp/npm_mirror_lock.py"
_MIRROR_ACTIVE=0

if [ "$_inject_hoisted" -eq 1 ] && [ -n "${NPM_MIRROR_BASE:-}" ] \
    && [ -f "$_MIRROR_PY" ] && [ -f bun.lock ]; then
  _MIRROR_ACTIVE=1
  python3 "$_MIRROR_PY" rewrite || true
fi

# Succeeds (exit 0) only if it switched some mirror URLs back to CodeArtifact.
# Bun's output is not captured (so its live progress stays on the terminal); the
# script finds the missing tarballs by checking the mirror URLs in bun.lock.
_mirror_fallback() {
  [ "$_MIRROR_ACTIVE" -eq 1 ] && python3 "$_MIRROR_PY" fallback
}
# ----------------------------------------------------------------------------

# Bun >= 1.4 chmods bin targets with lchmod, which skips symlinked targets and
# leaves them at 0644, so running them fails with "Permission denied".
# Upstream fix: https://github.com/oven-sh/bun/pull/38777
_restore_bin_exec_bits() {
  [ -d node_modules ] || return 0
  find node_modules -maxdepth 4 -type d -name .bin -print0 2>/dev/null \
    | while IFS= read -r -d '' _bin_dir; do
        # chmod follows symlinks, so this lands on the real bin target.
        chmod a+x "$_bin_dir"/* 2>/dev/null || true
      done
}

_run_bun() {
  # No redirection: stdout/stderr stay attached to the terminal so bun shows its
  # live progress, exactly as without the mirror.
  bun "${_bun_args[@]}" || return 1
  # S3 mirror URLs lose Bun's default script trust (sqlite3, bcrypt, ...); run them.
  if [ "$_MIRROR_ACTIVE" -eq 1 ]; then bun pm trust --all >/dev/null 2>&1 || true; fi
  _restore_bin_exec_bits
}

if _run_bun; then
  exit 0
fi

# Packages missing from the mirror must not fail the install: switch just those
# URLs back to CodeArtifact (remembered, so they are not retried on the mirror).
if _mirror_fallback; then
  echo "Retrying install with CodeArtifact for packages missing from the mirror..."
  if _run_bun; then
    exit 0
  fi
fi

if grep -q 'codeartifact' "${HOME}/.npmrc" 2>/dev/null; then
  echo "Refreshing CodeArtifact token and retrying install..."
  /home/nxtwave/.ccbp/configure_codeartifact_npmrc.sh --force || true
  _run_bun
  exit $?
fi

exit 1
