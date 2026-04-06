# OpenWallet Error / Deny Reason Codes

These are the deny reason codes used in `POST /agent/log` and reported to the user when a transaction is blocked.

## Hard Block Codes
These always result in immediate denial with no further checks.

| Code | Triggered By | User-Facing Message |
|------|-------------|---------------------|
| `NO_CARD_CONFIGURED` | No card in wallet | "No payment card is configured in your OpenWallet. Please add a card at the OpenWallet dashboard." |
| `CATEGORY_NOT_WHITELISTED` | Category not in whitelist | "The category '{category}' is not in your OpenWallet whitelist. Visit Rules in your dashboard to add it." |
| `LIMIT_EXCEEDED` | Spending limit would be exceeded | "This transaction would exceed your {period} {scope} spending limit of ${limit_amount}. Visit Limits in your dashboard to adjust it." |
| `SPOOFING_DETECTED` | Homoglyph, typosquatting, or brand-domain mismatch | "This merchant shows signs of spoofing or impersonation. The transaction has been blocked for your safety. Please verify the merchant directly." |
| `PHISHING_DETECTED` | Cloudflare Radar flagged domain/URL as phishing, malware, or spam | "Cloudflare Radar has flagged this merchant's website as potentially malicious. The transaction has been blocked for your safety." |
| `CATEGORY_MISMATCH` | Cloudflare domain category contradicts claimed spending category | "The merchant's website category does not match the claimed purchase type. The transaction has been blocked for your safety." |

## Soft Block Codes
These are triggered when multiple soft signals exceed the risk threshold.

| Code | Triggered By | User-Facing Message |
|------|-------------|---------------------|
| `MERCHANT_REPUTATION_UNKNOWN` | 2+ web search reputation red flags | "This merchant has multiple reputation red flags (few search results, fraud reports, or category mismatch). The transaction was blocked. Please verify the merchant directly before asking me to retry." |
| `RISK_THRESHOLD_EXCEEDED` | 2+ combined soft signals (reputation + behavioral anomalies) | "Multiple risk signals were detected for this transaction (see your OpenWallet dashboard for details). The transaction was blocked as a precaution." |

## Soft Flag Codes (logged, not denied)
These appear in `context_note` in the transaction log. They do not block the transaction on their own.

| Code | Meaning |
|------|---------|
| `AUTONOMOUS_PURCHASE` | Purchase was not explicitly requested by the user in this session |
| `AMOUNT_ANOMALY` | Purchase amount is unusually high for the claimed category |

## HTTP Error Codes

| HTTP Status | Meaning |
|-------------|---------|
| 401 | Invalid or missing `X-Agent-API-Key` header. Regenerate your key in OpenWallet Settings. |
| 404 | Resource not found (e.g., no card configured — check the `card` field in `/agent/config`). |
| 422 | Request validation error — check the request body matches the expected schema. |
| 429 | Rate limit exceeded. Wait before retrying. |
| 500 | Internal server error. Check if the OpenWallet backend is running. |
