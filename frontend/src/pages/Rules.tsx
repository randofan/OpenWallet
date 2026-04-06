import { useState } from 'react'
import { api } from '../api/client'
import { useFetch } from '../hooks/useFetch'
import type { CategoryRule } from '../types'

const SUGGESTED_CATEGORIES = [
  'groceries', 'dining', 'travel', 'software', 'saas_tools',
  'entertainment', 'gas', 'healthcare', 'office_supplies',
  'utilities', 'electronics', 'clothing',
]

function CategoryPill({
  rule,
  onToggle,
  onDelete,
}: {
  rule: CategoryRule
  onToggle: () => void
  onDelete: () => void
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        rule.is_active
          ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
          : 'border-slate-200 bg-slate-100 text-slate-400'
      }`}
    >
      <span>{rule.category}</span>

      {/* Toggle */}
      <button
        onClick={onToggle}
        title={rule.is_active ? 'Disable category' : 'Enable category'}
        className={`rounded-full transition-colors ${
          rule.is_active ? 'text-indigo-400 hover:text-indigo-600' : 'text-slate-300 hover:text-slate-500'
        }`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          {rule.is_active ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          )}
        </svg>
      </button>

      {/* Delete */}
      <button
        onClick={onDelete}
        title="Remove category"
        className="text-slate-300 transition-colors hover:text-rose-500"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

export default function Rules() {
  const [newCategory, setNewCategory] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)

  const { data: rules, loading, error, refetch } = useFetch<CategoryRule[]>(
    () => api.get<CategoryRule[]>('/rules'),
    [],
  )

  const existingCategories = new Set((rules ?? []).map((r) => r.category))
  const filteredSuggestions = SUGGESTED_CATEGORIES.filter(
    (s) => s.includes(newCategory.toLowerCase()) && !existingCategories.has(s),
  )

  async function handleAdd(category: string) {
    const cat = category.trim().toLowerCase()
    if (!cat) return
    setAddError(null)
    try {
      await api.post('/rules', { category: cat })
      setNewCategory('')
      refetch()
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Failed to add category')
    }
  }

  async function handleToggle(rule: CategoryRule) {
    try {
      await api.patch(`/rules/${rule.id}`, { is_active: !rule.is_active })
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update rule')
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.del(`/rules/${id}`)
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete rule')
    }
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Spending Categories</h1>
        <p className="mt-1 text-sm text-slate-500">
          The AI agent may only make purchases in the categories you enable here. Categories are matched
          by the agent's own classification, not by website.
        </p>
      </div>

      {/* Add category */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Add a category</p>
        <div className="relative flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => { setNewCategory(e.target.value); setShowSuggestions(true) }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(newCategory) } }}
              placeholder="e.g. groceries, travel, software…"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />

            {/* Autocomplete */}
            {showSuggestions && filteredSuggestions.length > 0 && (
              <ul className="absolute left-0 top-full z-10 mt-1 w-full rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                {filteredSuggestions.map((s) => (
                  <li key={s}>
                    <button
                      className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                      onMouseDown={() => handleAdd(s)}
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            onClick={() => handleAdd(newCategory)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Add
          </button>
        </div>
        {addError && (
          <p className="mt-2 text-sm text-rose-600">{addError}</p>
        )}
      </div>

      {/* Existing rules */}
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</div>
      ) : rules && rules.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="mb-4 text-sm font-semibold text-slate-700">
            Whitelisted categories ({rules.filter((r) => r.is_active).length} active)
          </p>
          <div className="flex flex-wrap gap-2">
            {rules.map((rule) => (
              <CategoryPill
                key={rule.id}
                rule={rule}
                onToggle={() => handleToggle(rule)}
                onDelete={() => handleDelete(rule.id)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-400">
          No categories added yet. Add one above.
        </div>
      )}
    </div>
  )
}
