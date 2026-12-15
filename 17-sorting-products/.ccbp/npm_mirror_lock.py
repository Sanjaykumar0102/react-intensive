"""Point bun.lock tarball URLs at an S3 mirror instead of CodeArtifact.

bun.lock pins each package's tarball URL, and Bun downloads exactly that URL.
Swapping the CodeArtifact prefix for the S3 mirror prefix makes a package skip
CodeArtifact. The mirror keeps the registry path: <base>/<name>/-/<file>.tgz
(e.g. <base>/react/-/react-17.0.1.tgz, <base>/@adobe/css-tools/-/css-tools-4.5.0.tgz).

Design (kept deliberately simple):
  * `rewrite` is a pure local text edit: no network, idempotent, and it only
    writes the file when something actually changes. Mirror URLs stay in
    bun.lock, so later installs (and lock updates by bun) keep using the mirror.
    Packages bun adds later arrive with CodeArtifact URLs and are rewritten on
    the next install.
  * `fallback [bun-stderr-log]` handles packages missing from the mirror: it
    switches the failing URLs back to CodeArtifact and remembers them in a
    miss list (/tmp/.npm_mirror_miss.txt), so they are not retried on the mirror again.
    Failing URLs come from the log when one is given; otherwise the mirror URLs in
    bun.lock are checked with HEAD requests (only after a failed install). If the
    failing URLs still cannot be identified, every mirror URL is switched back.

Env:
    NPM_MIRROR_BASE   e.g. https://s3.ap-south-1.amazonaws.com/new-assets.ccbp.in/frontend/loading-data/npm-mirror
                      Unset/empty = feature off (script does nothing).

Run from the project directory:
    npm_mirror_lock.py rewrite
    npm_mirror_lock.py fallback [log]     # exit 0 if the lockfile changed, else 1
"""

from __future__ import annotations

import os
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

LOCK_FILE = Path("bun.lock")
_MIN_ARGC = 2

# Mirror probe (only runs after a failed install, see fallback()).
_PROBE_WORKERS = 8
_PROBE_ATTEMPTS = 2
_PROBE_TIMEOUT = 10
_MISSING_STATUS = {403, 404}  # S3 returns 403 for a missing key when the bucket is not listable

# "<registry-prefix>/npm/<repo>/" + "<name>/-/<file>.tgz"
_REGISTRY_URL_RE = re.compile(r'"(https?://[^"/]+/npm/[^"/]+/)([^"]+\.tgz)"')
_FAILED_GET_RE = re.compile(r"GET (\S+) - \d{3}")


def _miss_file() -> Path:
    # One list per container (not per project dir): a missing mirror object is
    # missing for every project, so submit/publish temp dirs share what the
    # project dir already learned.
    return Path("/tmp/.npm_mirror_miss.txt")  # noqa: S108


def _read_misses() -> set[str]:
    try:
        with _miss_file().open(encoding="utf-8") as handle:
            return {line.strip() for line in handle if line.strip()}
    except OSError:
        return set()


def _registry_prefix() -> str | None:
    """CodeArtifact registry URL that configure_codeartifact_npmrc.py wrote to ~/.npmrc."""
    try:
        with Path("~/.npmrc").expanduser().open(encoding="utf-8") as handle:
            for raw_line in handle:
                line = raw_line.strip()
                if line.startswith("registry="):
                    url = line.split("=", 1)[1].strip()
                    return url if url.endswith("/") else url + "/"
    except OSError:
        pass
    return None


def _write_atomic(path: Path, text: str) -> None:
    tmp_path = Path(f"{path}.mirror.tmp")
    mode = path.stat().st_mode & 0o777
    with tmp_path.open("w", encoding="utf-8") as handle:
        handle.write(text)
    tmp_path.chmod(mode)
    tmp_path.replace(path)


def _base() -> str:
    return os.environ.get("NPM_MIRROR_BASE", "").rstrip("/")


def rewrite() -> int:
    base = _base()
    if not base or not LOCK_FILE.is_file():
        return 0

    misses = _read_misses()
    text = LOCK_FILE.read_text(encoding="utf-8")

    changed = {"n": 0}

    def _swap(match: re.Match) -> str:
        rest = match.group(2)  # <name>/-/<file>.tgz
        if match.group(0).startswith(f'"{base}/') or rest in misses:
            return match.group(0)  # already on the mirror, or known to be missing there
        changed["n"] += 1
        return f'"{base}/{rest}"'

    new_text = _REGISTRY_URL_RE.sub(_swap, text)
    if changed["n"]:
        _write_atomic(LOCK_FILE, new_text)
        print(f"npm-mirror: {changed['n']} tarball URLs -> mirror")
    return 0


def _probe_missing(base: str, rests: list[str]) -> set[str]:
    """Mirror paths that S3 definitively reports missing (404, or 403 on a private-listing bucket).

    Network errors and other statuses are "unknown", not "missing", so a transient
    blip never blacklists a tarball.
    """

    def _status(rest: str) -> int | None:
        request = urllib.request.Request(f"{base}/{rest}", method="HEAD")  # noqa: S310
        try:
            with urllib.request.urlopen(request, timeout=_PROBE_TIMEOUT) as response:  # noqa: S310
                return response.status
        except urllib.error.HTTPError as exc:
            return exc.code
        except OSError:
            return None  # network error: unknown, not "missing"

    def _check(rest: str) -> str | None:
        for _ in range(_PROBE_ATTEMPTS):
            status = _status(rest)
            if status is not None:
                return rest if status in _MISSING_STATUS else None
        return None

    with ThreadPoolExecutor(max_workers=_PROBE_WORKERS) as pool:
        return {rest for rest in pool.map(_check, rests) if rest}


def fallback(log_path: str | None = None) -> int:
    base = _base()
    prefix = _registry_prefix()
    if not base or not prefix or not LOCK_FILE.is_file():
        return 1

    log = ""
    if log_path:
        try:
            log = Path(log_path).read_text(encoding="utf-8", errors="replace")
        except OSError:
            log = ""

    failed = {url[len(base) + 1:] for url in _FAILED_GET_RE.findall(log)
              if url.startswith(base + "/")}

    text = LOCK_FILE.read_text(encoding="utf-8")

    # Mirror and registry share the same path, so reverting only swaps the prefix.
    pattern = re.compile(r'"' + re.escape(base) + r'/([^"]+\.tgz)"')
    reverted: list[str] = []

    if not failed:
        # No usable log (bun's output is not captured, to keep its live progress):
        # find the missing tarballs by asking the mirror directly.
        print("npm-mirror: checking which tarballs are missing from the mirror...", flush=True)
        failed = _probe_missing(base, sorted(set(pattern.findall(text))))

    def _swap(match: re.Match) -> str:
        rest = match.group(1)
        if failed and rest not in failed:
            return match.group(0)  # a specific failure list exists: leave the others
        reverted.append(rest)
        return f'"{prefix}{rest}"'

    new_text = pattern.sub(_swap, text)
    if not reverted:
        return 1

    _write_atomic(LOCK_FILE, new_text)
    if failed:  # only remember precisely-identified misses
        with _miss_file().open("a", encoding="utf-8") as handle:
            handle.write("\n".join(sorted(failed)) + "\n")
    print(f"npm-mirror: {len(reverted)} tarball URL(s) back to CodeArtifact (not in mirror)")
    return 0


def main(argv: list[str]) -> int:
    usage = "usage: npm_mirror_lock.py rewrite | fallback <bun-stderr-log>"
    if len(argv) < _MIN_ARGC or argv[1] not in {"rewrite", "fallback"}:
        print(usage)
        return _MIN_ARGC
    try:
        if argv[1] == "rewrite":
            return rewrite()
        return fallback(argv[_MIN_ARGC] if len(argv) > _MIN_ARGC else None)
    except Exception as exc:
        print(f"npm-mirror: {argv[1]} skipped ({exc.__class__.__name__}: {exc})")
        return 0 if argv[1] == "rewrite" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
