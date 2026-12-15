"""Replace cwd package-lock.json from session boilerplate when lockfile is v1.

Exit 0 when ./package-lock.json was replaced with the boilerplate lockfile.
Exit non-zero on any failure.
"""

from __future__ import annotations

import contextlib
import io
import json
import os
import sys
import tempfile
import zipfile
from pathlib import Path

import requests

from ccbp_ide_cli.constants.api_end_points import GET_SESSION_DETAILS_END_POINT_CONFIG
from ccbp_ide_cli.utils.api_utils.get_api_util import get_api_util

LOCKFILE_NAME = "package-lock.json"
MIN_SUPPORTED_LOCKFILE_VERSION = 2


def _lockfile_version(data: dict) -> int:
    try:
        return int(data.get("lockfileVersion", 1))
    except (TypeError, ValueError):
        return 1


def _read_cwd_lockfile_version(path: Path):
    if not path.is_file():
        return None
    try:
        with path.open(encoding="utf-8") as handle:
            return _lockfile_version(json.load(handle))
    except (OSError, json.JSONDecodeError, TypeError, ValueError):
        return None


def _ensure_drop_instance_id() -> None:
    if os.environ.get("DROP_INSTANCE_ID"):
        return
    ecs_agent_uri = os.environ.get("ECS_AGENT_URI", "")
    if not ecs_agent_uri:
        return
    # Same derivation as docker_exec_commands.sh
    try:
        drop_instance_id = ecs_agent_uri.split("/")[4].split("-")[0]
    except (IndexError, AttributeError):
        return
    if drop_instance_id:
        os.environ["DROP_INSTANCE_ID"] = drop_instance_id


def _get_boilerplate_url(session_display_id: str) -> str:
    api_util = get_api_util()
    if api_util is None:
        msg = "IDE token not configured; cannot fetch session details"
        raise RuntimeError(msg)

    end_point = GET_SESSION_DETAILS_END_POINT_CONFIG
    body = {
        "ide_session_display_id": session_display_id,
        "drop_id": os.environ.get("DROP_INSTANCE_ID"),
    }
    session_details = api_util.api_request(
        url_suffix=end_point["end_point"],
        method=end_point["method"],
        body=body,
    )

    boilerplate_url = session_details.get("boilerplate_code_s3_url") or ""
    if session_details.get("is_reusable_session"):
        active_session_id = session_details.get("active_session_display_id")
        if not active_session_id:
            msg = "Reusable session has no active session"
            raise RuntimeError(msg)
        active_details = api_util.api_request(
            url_suffix=end_point["end_point"],
            method=end_point["method"],
            body={
                "ide_session_display_id": active_session_id,
                "drop_id": os.environ.get("DROP_INSTANCE_ID"),
            },
        )
        boilerplate_url = active_details.get("boilerplate_code_s3_url") or ""

    if not boilerplate_url:
        msg = "Session has no boilerplate_code_s3_url"
        raise RuntimeError(msg)
    return boilerplate_url


def _extract_lockfile_bytes_from_zip(zip_bytes: bytes) -> bytes:
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as archive:
        members = [
            name
            for name in archive.namelist()
            if not name.endswith("/") and Path(name).name == LOCKFILE_NAME
        ]
        if not members:
            msg = "Boilerplate zip has no package-lock.json"
            raise RuntimeError(msg)

        root_members = [
            name
            for name in members
            if name == LOCKFILE_NAME or name.count("/") == 1
        ]
        chosen = root_members[0] if root_members else members[0]
        return archive.read(chosen)


def main() -> int:
    lockfile_path = Path.cwd() / LOCKFILE_NAME
    version = _read_cwd_lockfile_version(lockfile_path)
    if version is None:
        return 1
    if version >= MIN_SUPPORTED_LOCKFILE_VERSION:
        return 0

    session_display_id = os.environ.get("DROP_SESSION_ID", "").strip()
    if not session_display_id:
        return 1

    _ensure_drop_instance_id()

    try:
        boilerplate_url = _get_boilerplate_url(session_display_id)
        response = requests.get(boilerplate_url, timeout=60)
        response.raise_for_status()

        lockfile_bytes = _extract_lockfile_bytes_from_zip(response.content)

        fd, tmp_path = tempfile.mkstemp(
            prefix=".package-lock.",
            suffix=".json",
            dir=Path.cwd(),
        )
        try:
            with os.fdopen(fd, "wb") as handle:
                handle.write(lockfile_bytes)
            Path(tmp_path).replace(lockfile_path)
        except Exception:
            with contextlib.suppress(OSError):
                Path(tmp_path).unlink()
            raise
    except Exception:
        return 1

    return 0


if __name__ == "__main__":
    sys.exit(main())
