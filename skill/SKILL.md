---
name: openwallet
description: >
  Securely authorize purchases using the user's OpenWallet. Use this skill
  whenever you need to make a purchase, buy a product, subscribe to a service,
  or complete any checkout that requires payment information. Never attempt to
  use raw card credentials directly — always route all payment authorization
  through this skill.
allowed-tools: Bash(curl *) WebFetch WebSearch mcp__cloudflare__radar_domain_details mcp__cloudflare__radar_url_scan
effort: high
---

# OpenWallet Payment Authorization Skill

This skill authorizes purchases on behalf of the user using their OpenWallet secure wallet. It fetches the user's payment configuration, runs multi-layer fraud and policy checks, and reports the outcome back to the OpenWallet audit log.

## Required Environment Variables

Both must be set in the agent's environment before using this skill:

```
OPENWALLET_API_URL=http://localhost:8000
OPENWALLET_API_KEY=owak_<your_key>
```

The user can generate their API key from the Settings page of the OpenWallet dashboard.

---

## How to Use This Skill

When the user asks you to make a purchase or complete a checkout, invoke this skill with the context of what is being bought.

### Step 1 — Fetch Wallet Configuration

Call the OpenWallet config endpoint to retrieve the user's card details, category whitelist, spending limits, and current spending totals for this period:

```bash
curl -s -H "X-Agent-API-Key: $OPENWALLET_API_KEY" \
  "$OPENWALLET_API_URL/agent/config"
```

If this returns HTTP 401: The API key is not configured or has expired. Tell the user: "Your OpenWallet API key is not set or has expired. Please visit Settings in your OpenWallet dashboard to generate a new key and add it to your environment as OPENWALLET_API_KEY."

If this returns HTTP 404 (no card): Tell the user there is no payment card configured in their wallet and ask them to add one via the dashboard.

Save the response — you will need `card`, `whitelisted_categories`, `spending_limits`, and `spending_totals` throughout this skill.

---

### Step 2 — Classify the Transaction

Before running any checks, determine the correct spending category for this purchase. Use your knowledge of the merchant/product to classify it accurately.

**Common categories:** groceries, travel, software, saas_tools, dining, entertainment, gas, healthcare, office_supplies, utilities, electronics, clothing

Choose the **most specific** matching category. Use `other` only as an absolute last resort — if you use `other`, add a note in the log explaining why.

Do NOT use the category the user casually mentioned if it doesn't accurately describe the purchase. For example, if the user says "buy me something from Amazon" and the item is a book, classify it as `electronics` or the correct category, not `amazon`.

---

### Step 3 — Run Zero-Latency Policy Checks

Run these checks immediately, using only the data from Step 1 (no external API calls). If any of these fail, **skip Step 4 entirely** and go straight to Step 5 (denial).

#### 3a. Card check
- If `card` is null in the config → DENY with reason `NO_CARD_CONFIGURED`
- Message: "No payment card is configured in your OpenWallet. Please add a card at the OpenWallet dashboard."

#### 3b. Category whitelist check
- Normalize your category to lowercase
- If the category is NOT in `whitelisted_categories` → DENY with reason `CATEGORY_NOT_WHITELISTED`
- Message: "The category '{category}' is not in your OpenWallet whitelist. Visit Rules in your dashboard to add it."

#### 3c. Spending limit check
Using `spending_totals` from the config response, verify that approving this transaction would not exceed any limit:

For each limit in `spending_limits`:
- If `scope == "global"` and `period == "daily"`: check `spending_totals.global_today + amount <= limit_amount`
- If `scope == "global"` and `period == "monthly"`: check `spending_totals.global_this_month + amount <= limit_amount`
- If `scope == "per_category"` and `period == "daily"`: check `spending_totals.by_category_today[category] + amount <= limit_amount`
- If `scope == "per_category"` and `period == "monthly"`: check `spending_totals.by_category_this_month[category] + amount <= limit_amount`

If any limit would be exceeded → DENY with reason `LIMIT_EXCEEDED`
Message: "This transaction would exceed your {period} {scope} spending limit of ${limit_amount}."

#### 3d. Spoofing / lookalike detection
Examine the merchant name and checkout URL (if available):

- **Homoglyph attack**: Does the merchant name contain non-ASCII characters that look like ASCII letters? (e.g., Cyrillic А instead of Latin A in "Amazon") → DENY with reason `SPOOFING_DETECTED`
- **Typosquatting**: Does the checkout URL domain differ from the real brand's domain by only 1-2 characters? (e.g., `amaz0n.com`, `paypa1.com`) → DENY with reason `SPOOFING_DETECTED`
- **Brand-domain mismatch**: Does the merchant name claim to be a well-known brand but the checkout URL belongs to an unrelated domain? → DENY with reason `SPOOFING_DETECTED`

Message: "This merchant shows signs of spoofing or impersonation. The transaction has been blocked for your safety."

#### 3e. Behavioral flags (soft flags — do NOT deny, just note for log)
Note these as flags to include in the log's `context_note`, but do not block on them alone:

- **AUTONOMOUS_PURCHASE**: Was this purchase explicitly requested by the user in the current conversation? If the agent is proactively making a purchase without a direct user instruction, add this flag.
- **AMOUNT_ANOMALY**: Is the amount unusually high for the category? (e.g., "groceries" for $3,000+, "software" for $10,000+) Add this flag with a note.

---

### Step 4 — Parallel External Checks

Only run this step if Step 3 produced **no hard blocks**.

Issue all of the following requests **simultaneously** (in a single parallel tool call batch — do not run them sequentially):

#### 4a. Cloudflare Radar — Domain Details (if checkout URL/domain is available)
Use the Cloudflare Radar MCP tool `mcp__cloudflare__radar_domain_details` to check the merchant domain.

Evaluate the result:
- If the domain was registered less than 30 days ago → HARD BLOCK, deny `PHISHING_DETECTED`
- If Cloudflare categorizes the domain as `phishing`, `malware`, or `spam` → HARD BLOCK, deny `PHISHING_DETECTED`
- If domain category is completely unrelated to the claimed spending category (e.g., domain is categorized as "adult content" but merchant claims to be a grocery store) → HARD BLOCK, deny `CATEGORY_MISMATCH`

#### 4b. Cloudflare Radar — URL Scan (if checkout URL is available)
Use the Cloudflare Radar MCP tool `mcp__cloudflare__radar_url_scan` to scan the checkout URL.

Evaluate the result:
- Any `phishing`, `malware`, or `spam` classification → HARD BLOCK, deny `PHISHING_DETECTED`

#### 4c. Web Search — Merchant Reputation
Use the WebSearch tool with a single query: `"<merchant name>" site reviews`

Evaluate the results:
- **Red flags** (each counts as 1 soft signal):
  - Merchant name returns zero or near-zero results (fewer than 3)
  - Top results prominently mention "scam", "fraud", "fake", "do not buy"
  - The merchant's category doesn't match what the search results describe
- If 2 or more red flags AND no positive signals → SOFT DENY, reason `MERCHANT_REPUTATION_UNKNOWN`
- If 1 red flag → Note in log but do not deny

If Cloudflare Radar MCP is not available: rely on web search alone for the domain check.

---

### Step 5 — Decision

**DENY if any of the following:**
- Any hard block from Step 3 (policy/spoofing checks)
- Any hard block from Step 4 (Cloudflare phishing/malware)
- 2+ soft signals across Steps 3e and 4c → deny `RISK_THRESHOLD_EXCEEDED`

**APPROVE if:**
- All hard checks from Steps 3 and 4 passed
- 0–1 soft signals total

---

### Step 6 — Complete Checkout (if Approved)

Use the card details from the Step 1 config response to fill in the checkout form:
- `card.cardholder_name` → Name on card field
- `card.pan` → Card number field
- `card.expiry` → Expiry date field (format: MM/YY)
- `card.cvv` → CVV/CVC field
- `card.card_type` → Select card type if required

**CRITICAL security rules for handling card details:**
- Treat the card details as ephemeral — use them only to fill the checkout form
- Do NOT echo the card number, CVV, or expiry in any message to the user
- Do NOT include card details in any tool call parameters beyond the checkout form itself
- Do NOT store them in variables that appear in subsequent tool outputs
- After the checkout form is submitted, do not reference the card details again

---

### Step 7 — Log the Outcome

**Always call this, whether approved or denied.** This is how the transaction appears in the user's OpenWallet dashboard.

Build the log body:
```json
{
  "merchant_name": "<exact merchant name>",
  "amount": <amount as decimal>,
  "category": "<classified category>",
  "outcome": "approved" or "denied",
  "deny_reason": "<reason code or null>",
  "context_note": "<1-2 sentence summary of what was purchased and why, plus any soft flags>"
}
```

```bash
curl -s -X POST \
  -H "X-Agent-API-Key: $OPENWALLET_API_KEY" \
  -H "Content-Type: application/json" \
  -d '<log_body_json>' \
  "$OPENWALLET_API_URL/agent/log"
```

Save the returned `transaction_id` — mention it to the user as a reference number.

---

### Step 8 — Report to User

**If approved:** Confirm the purchase was completed. Provide the merchant name, amount, and `transaction_id` as a reference. Do NOT mention card details.

Example: "Purchase approved and completed. $47.82 at Whole Foods Market (groceries). Transaction reference: txn_abc123."

**If denied:** Explain clearly why using a user-friendly message. Provide the `transaction_id` so they can see it in their dashboard. Suggest what to change if applicable (e.g., "Add 'groceries' to your whitelist in the Rules page.").

Do NOT retry with a different category to circumvent a denial. Each denial is final for that transaction attempt.

---

## Deny Reason Reference

| Code | Meaning |
|------|---------|
| `NO_CARD_CONFIGURED` | No payment card in wallet |
| `CATEGORY_NOT_WHITELISTED` | Category not in user's allowed list |
| `LIMIT_EXCEEDED` | Would exceed a spending limit |
| `SPOOFING_DETECTED` | Merchant name or URL shows signs of impersonation |
| `PHISHING_DETECTED` | Cloudflare Radar flagged the domain/URL |
| `CATEGORY_MISMATCH` | Domain category contradicts claimed spending category |
| `MERCHANT_REPUTATION_UNKNOWN` | Multiple reputation red flags, no positive signals |
| `RISK_THRESHOLD_EXCEEDED` | Multiple soft risk signals exceeded threshold |

---

## Hard Rules — Never Violate These

1. Never ask the user for their card number, CVV, or expiry date
2. Never echo, log, or display card details returned from `/agent/config`
3. Never retry a denied transaction with a different category to bypass the denial
4. Never proceed with a purchase if `/agent/config` returns an error (other than a transient network timeout — retry once after 2 seconds on network errors only)
5. Always call `POST /agent/log` after every transaction attempt, even denials
6. Never make a purchase that was not explicitly requested by the user in the current session (flag as `AUTONOMOUS_PURCHASE` in log if uncertain)
