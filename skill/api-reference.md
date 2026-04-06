# OpenWallet API Reference

Base URL: `$OPENWALLET_API_URL` (e.g., `http://localhost:8000`)

All agent endpoints require the header: `X-Agent-API-Key: $OPENWALLET_API_KEY`

---

## GET /agent/config

Returns the user's full wallet configuration. No request body.

**Response 200:**
```json
{
  "card": {
    "cardholder_name": "Jane Doe",
    "pan": "4111111111111111",
    "expiry": "12/27",
    "cvv": "123",
    "last_four": "1111",
    "card_type": "Visa"
  },
  "whitelisted_categories": ["groceries", "software", "travel"],
  "spending_limits": [
    {
      "id": "...",
      "scope": "global",
      "category": null,
      "period": "daily",
      "limit_amount": 200.00
    },
    {
      "id": "...",
      "scope": "per_category",
      "category": "groceries",
      "period": "monthly",
      "limit_amount": 500.00
    }
  ],
  "spending_totals": {
    "global_today": 47.82,
    "global_this_month": 312.50,
    "by_category_today": {
      "groceries": 47.82
    },
    "by_category_this_month": {
      "groceries": 312.50
    }
  }
}
```

`card` is null if the user has no cards configured.

**Response 401:** Invalid or missing API key.

---

## POST /agent/log

Records a transaction outcome in the user's audit log.

**Request body:**
```json
{
  "merchant_name": "Whole Foods Market",
  "amount": 47.82,
  "category": "groceries",
  "outcome": "approved",
  "deny_reason": null,
  "context_note": "Weekly grocery run as requested by user."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `merchant_name` | string | yes | Merchant name as shown on checkout |
| `amount` | number | yes | Transaction amount in USD |
| `category` | string | yes | Classified spending category |
| `outcome` | string | yes | `"approved"` or `"denied"` |
| `deny_reason` | string | no | Deny reason code (see SKILL.md) |
| `context_note` | string | no | 1-2 sentence rationale + any flags |

**Response 200:**
```json
{
  "transaction_id": "a1b2c3d4-...",
  "ap2_mandate_ref": "e5f6g7h8-..."
}
```

`ap2_mandate_ref` is the AP2-compliant mandate reference for this transaction.

**Response 401:** Invalid or missing API key.

---

## curl Examples

### Fetch config
```bash
curl -s \
  -H "X-Agent-API-Key: $OPENWALLET_API_KEY" \
  "$OPENWALLET_API_URL/agent/config" | jq .
```

### Log an approved transaction
```bash
curl -s -X POST \
  -H "X-Agent-API-Key: $OPENWALLET_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"merchant_name":"Whole Foods","amount":47.82,"category":"groceries","outcome":"approved","context_note":"Weekly groceries."}' \
  "$OPENWALLET_API_URL/agent/log"
```

### Log a denied transaction
```bash
curl -s -X POST \
  -H "X-Agent-API-Key: $OPENWALLET_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"merchant_name":"Unknown Vendor","amount":99.00,"category":"electronics","outcome":"denied","deny_reason":"MERCHANT_REPUTATION_UNKNOWN","context_note":"Merchant returned no search results and had fraud reports."}' \
  "$OPENWALLET_API_URL/agent/log"
```
