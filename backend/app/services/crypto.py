from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
import os
import base64
import binascii


def _derive_key(master_key_hex: str, field_info: bytes) -> bytes:
    """Derive a 32-byte subkey for a specific field using HKDF-SHA256."""
    master_key = binascii.unhexlify(master_key_hex)
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=None,
        info=field_info,
    )
    return hkdf.derive(master_key)


def encrypt_field(master_key_hex: str, field_name: str, plaintext: str) -> str:
    """Encrypt plaintext and return base64(nonce || ciphertext || tag)."""
    key = _derive_key(master_key_hex, f"openwallet:{field_name}".encode())
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)
    ct = aesgcm.encrypt(nonce, plaintext.encode(), None)
    return base64.b64encode(nonce + ct).decode()


def decrypt_field(master_key_hex: str, field_name: str, ciphertext_b64: str) -> str:
    """Decrypt base64(nonce || ciphertext || tag) and return plaintext."""
    key = _derive_key(master_key_hex, f"openwallet:{field_name}".encode())
    aesgcm = AESGCM(key)
    data = base64.b64decode(ciphertext_b64)
    nonce, ct = data[:12], data[12:]
    return aesgcm.decrypt(nonce, ct, None).decode()
