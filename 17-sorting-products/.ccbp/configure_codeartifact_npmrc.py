"""Configure npm/bun to use AWS CodeArtifact for runtime user package installs.

Skips gracefully when AWS credentials are unavailable (e.g. local docker run).
"""

from __future__ import annotations

import argparse
import os
import sys
import time
from pathlib import Path

CODEARTIFACT_DOMAIN = os.environ.get("CODEARTIFACT_DOMAIN", "ccbp-ide-drops")
CODEARTIFACT_REPOSITORY = os.environ.get("CODEARTIFACT_REPOSITORY", "npm-store")
AWS_REGION = os.environ.get("AWS_REGION", "ap-south-1")
CODEARTIFACT_NPMRC_PATH = os.environ.get(
    "CODEARTIFACT_NPMRC_PATH", "/home/nxtwave/.npmrc",
)
CODEARTIFACT_TOKEN_ISSUED_AT_PATH = os.environ.get(
    "CODEARTIFACT_TOKEN_ISSUED_AT_PATH",
    "/home/nxtwave/.ccbp/codeartifact-npmrc-issued-at",
)
CODEARTIFACT_TOKEN_MAX_AGE_SECONDS = int(
    os.environ.get("CODEARTIFACT_TOKEN_MAX_AGE_SECONDS", "39600"),
)
NXTWAVE_UID = int(os.environ.get("NXTWAVE_UID", "1002"))
NXTWAVE_GID = int(os.environ.get("NXTWAVE_GID", "1002"))
BUNFIG_PATH = os.environ.get("BUNFIG_PATH", "/home/nxtwave/.bunfig.toml")


def _is_token_fresh() -> bool:
    issued_at_path = Path(CODEARTIFACT_TOKEN_ISSUED_AT_PATH)
    if not issued_at_path.is_file():
        return False
    try:
        issued_at = int(issued_at_path.read_text().strip())
    except (OSError, ValueError):
        return False
    return (int(time.time()) - issued_at) < CODEARTIFACT_TOKEN_MAX_AGE_SECONDS


def _registry_url(account_id: str) -> str:
    return (
        f"https://{CODEARTIFACT_DOMAIN}-{account_id}.d.codeartifact."
        f"{AWS_REGION}.amazonaws.com/npm/{CODEARTIFACT_REPOSITORY}/"
    )


def _registry_host(account_id: str) -> str:
    return (
        f"{CODEARTIFACT_DOMAIN}-{account_id}.d.codeartifact."
        f"{AWS_REGION}.amazonaws.com/npm/{CODEARTIFACT_REPOSITORY}/"
    )


def _build_npmrc_content(registry: str, registry_host: str, token: str) -> str:
    lines = [
        f"registry={registry}",
        f"//{registry_host}:_authToken={token}",
        f"//{registry_host}:always-auth=true",
        "node-linker=hoisted",
        "shamefully-hoist=true",
        "update-notifier=false",
    ]
    return "\n".join(lines) + "\n"


def _build_bunfig_content() -> str:
    return '[install]\nlinker = "hoisted"\n'


def _set_owner_and_mode(path: Path) -> None:
    try:
        os.chown(path, NXTWAVE_UID, NXTWAVE_GID)
        path.chmod(0o600)
    except OSError:
        pass


def _write_npmrc_atomically(content: str) -> None:
    npmrc_path = Path(CODEARTIFACT_NPMRC_PATH)
    npmrc_path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = npmrc_path.with_suffix(".tmp")
    temp_path.write_text(content, encoding="utf-8")
    temp_path.replace(npmrc_path)
    _set_owner_and_mode(npmrc_path)


def _write_bunfig_atomically() -> None:
    bunfig_path = Path(BUNFIG_PATH)
    bunfig_path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = bunfig_path.with_suffix(".tmp")
    temp_path.write_text(_build_bunfig_content(), encoding="utf-8")
    temp_path.replace(bunfig_path)
    _set_owner_and_mode(bunfig_path)


def _write_token_timestamp() -> None:
    issued_at_path = Path(CODEARTIFACT_TOKEN_ISSUED_AT_PATH)
    issued_at_path.parent.mkdir(parents=True, exist_ok=True)
    issued_at_path.write_text(str(int(time.time())), encoding="utf-8")
    _set_owner_and_mode(issued_at_path)


def main() -> int:
    parser = argparse.ArgumentParser(description="Configure CodeArtifact npm registry")
    parser.add_argument(
        "--if-stale",
        action="store_true",
        help="Refresh only when token is stale or missing",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Always refresh token (default)",
    )
    args = parser.parse_args()

    if args.if_stale and not args.force and _is_token_fresh():
        return 0

    try:
        import boto3
        from botocore.exceptions import BotoCoreError, ClientError, NoCredentialsError
    except ImportError:
        print("boto3 not found; skipping CodeArtifact npm configuration", file=sys.stderr)
        return 0

    try:
        sts = boto3.client("sts", region_name=AWS_REGION)
        identity = sts.get_caller_identity()
        account_id = identity.get("Account")
        if not account_id:
            print(
                "Unable to resolve AWS account ID; skipping CodeArtifact npm configuration",
                file=sys.stderr,
            )
            return 0

        print(
            "Configuring CodeArtifact npm registry "
            f"(domain={CODEARTIFACT_DOMAIN}, repository={CODEARTIFACT_REPOSITORY}, "
            f"region={AWS_REGION})",
        )

        codeartifact = boto3.client("codeartifact", region_name=AWS_REGION)
        response = codeartifact.get_authorization_token(
            domain=CODEARTIFACT_DOMAIN,
            domainOwner=account_id,
        )
        token = response.get("authorizationToken")
        if not token:
            print(
                "CodeArtifact login failed; skipping CodeArtifact npm configuration",
                file=sys.stderr,
            )
            return 0

        registry = _registry_url(account_id)
        registry_host = _registry_host(account_id)
        _write_npmrc_atomically(_build_npmrc_content(registry, registry_host, token))
        _write_bunfig_atomically()
        _write_token_timestamp()

    except NoCredentialsError:
        print(
            "AWS credentials unavailable; skipping CodeArtifact npm configuration",
            file=sys.stderr,
        )
        return 0
    except (ClientError, BotoCoreError) as exc:
        print(
            f"CodeArtifact login failed; skipping CodeArtifact npm configuration: {exc}",
            file=sys.stderr,
        )
        return 0
    else:
        print(f"CodeArtifact npm configuration written to {CODEARTIFACT_NPMRC_PATH}")
        return 0


if __name__ == "__main__":
    sys.exit(main())
