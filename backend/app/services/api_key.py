import secrets
import hashlib
import base64


def generate_agent_key() -> tuple[str, str, str]:
    """Generate a new agent API key.

    Returns:
        (raw_key, key_hash, key_prefix)
        raw_key   — the full key shown to the user exactly once
        key_hash  — SHA-256 hex digest stored in the database
        key_prefix — first 8 characters used for display/identification
    """
    raw = "owak_" + base64.urlsafe_b64encode(secrets.token_bytes(30)).decode().rstrip("=")
    key_hash = hashlib.sha256(raw.encode()).hexdigest()
    prefix = raw[:8]  # "owak_XXX"
    return raw, key_hash, prefix


def hash_key(raw_key: str) -> str:
    """Return the SHA-256 hex digest of a raw key."""
    return hashlib.sha256(raw_key.encode()).hexdigest()
