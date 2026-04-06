import { useState } from 'react'
import { api } from '../api/client'
import { useFetch } from '../hooks/useFetch'
import type { CategoryRule, SpendingLimit } from '../types'

function formatUSD(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

function LimitRow({
  limit,
  onUpdate,
  onDelete,
}: {
  limit: SpendingLimit
  onUpdate: (amount: number) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(String(limit.limit_amount))

  function handleSave() {
    const amount = parseFloat(value)
    if (isNaN(amount) || amount <= 0) { setValue(String(limit.limit_amount)); setEditing(false); return }
    onUpdate(amount)
    setEditing(false)
  }

  const label =
    limit.scope === 'global'
      ? `Global ${limit.period}`
      : `${limit.category} — ${limit.period}`

  return (
    <tr className="hover:bg-slate-50/50">
      <td className="px-4 py-3 text-sm font-medium text-slate-800 capitalize">{label}</td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 capitalize">
          {limit.scope}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 capitalize">
          {limit.period}
        </span>
      </td>
      <td className="px-4 py-3">
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0.01"
              step="0.01"
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false) }}
              className="w-28 rounded border border-indigo-300 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button onClick={handleSave} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">Save</button>
            <button onClick={() => setEditing(false)} className="text-xs text-slate-400 hover:text-slate-600">Cancel</button>
          </div>
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="text-sm font-semibold text-slate-900 underline decoration-dotted hover:text-indigo-600"
            title="Click to edit"
          >
            {formatUSD(limit.limit_amount)}
          </button>
        )}
      </td>
      <td className="px-4 py-3">
        <button
          onClick={onDelete}
          className="text-sm text-slate-400 transition-colors hover:text-rose-500"
        >
          Remove
        </button>
      </td>
    </tr>
  )
}

interface AddLimitForm {
  scope: 'global' | 'per_category'
  category: string
  period: 'daily' | 'monthly'
  limit_amount: string
}

export default function Limits() {
  const [form, setForm] = useState<AddLimitForm>({ scope: 'global', category: '', period: 'daily', limit_amount: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: limits, loading: limitsLoading, error: limitsError, refetch } = useFetch<SpendingLimit[]>(
    () => api.get<SpendingLimit[]>('/limits'),
    [],
  )

  const { data: rules } = useFetch<CategoryRule[]>(
    () => api.get<CategoryRule[]>('/rules'),
    [],
  )

  const activeCategories = (rules ?? []).filter((r) => r.is_active).map((r) => r.category)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    const amount = parseFloat(form.limit_amount)
    if (isNaN(amount) || amount <= 0) { setFormError('Enter a valid positive amount'); return }
    if (form.scope === 'per_category' && !form.category) { setFormError('Select a category'); return }
    try {
      await api.post('/limits', {
        scope: form.scope,
        category: form.scope === 'per_category' ? form.category : undefined,
        period: form.period,
        limit_amount: amount,
      })
      setForm({ scope: 'global', category: '', period: 'daily', limit_amount: '' })
      setShowForm(false)
      refetch()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to add limit')
    }
  }

  async function handleUpdate(id: string, amount: number) {
    try {
      await api.patch(`/limits/${id}`, { limit_amount: amount })
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update limit')
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.del(`/limits/${id}`)
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete limit')
    }
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Spending Limits</h1>
          <p className="mt-1 text-sm text-slate-500">
            The agent enforces these limits using real-time spending totals before authorizing any purchase.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          {showForm ? 'Cancel' : '+ Add Limit'}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <form onSubmit={handleAdd} className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
          <p className="mb-4 text-sm font-semibold text-slate-700">New spending limit</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Scope</label>
              <select
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value as 'global' | 'per_category', category: '' })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="global">Global</option>
                <option value="per_category">Per Category</option>
              </select>
            </div>

            {form.scope === 'per_category' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select…</option>
                  {activeCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Period</label>
              <select
                value={form.period}
                onChange={(e) => setForm({ ...form, period: e.target.value as 'daily' | 'monthly' })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="daily">Daily</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Limit (USD)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.limit_amount}
                onChange={(e) => setForm({ ...form, limit_amount: e.target.value })}
                placeholder="200.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {formError && <p className="mt-3 text-sm text-rose-600">{formError}</p>}

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Add Limit
            </button>
          </div>
        </form>
      )}

      {/* Limits table */}
      {limitsLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : limitsError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">{limitsError}</div>
      ) : limits && limits.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Limit</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Scope</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Period</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {limits.map((limit) => (
                <LimitRow
                  key={limit.id}
                  limit={limit}
                  onUpdate={(amount) => handleUpdate(limit.id, amount)}
                  onDelete={() => handleDelete(limit.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-400">
          No spending limits configured. Click "Add Limit" to set one.
        </div>
      )}
    </div>
  )
}
