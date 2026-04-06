export interface User {
  id: string
  email: string
  created_at: string
}

export interface Card {
  id: string
  nickname: string
  last_four: string
  card_type: string
  is_default: boolean
  created_at: string
}

export interface CategoryRule {
  id: string
  category: string
  is_active: boolean
  created_at: string
}

export interface SpendingLimit {
  id: string
  scope: 'global' | 'per_category'
  category?: string
  period: 'daily' | 'monthly'
  limit_amount: number
}

export interface TransactionLog {
  id: string
  merchant_name: string
  amount: number
  category: string
  context_note?: string
  outcome: 'approved' | 'denied'
  deny_reason?: string
  timestamp: string
  ap2_mandate_ref: string
}

export interface TransactionPage {
  items: TransactionLog[]
  total: number
  page: number
  per_page: number
}
