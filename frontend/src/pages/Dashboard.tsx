import { useState } from 'react'
import { api } from '../api/client'
import { useFetch } from '../hooks/useFetch'
import TransactionTable from '../components/transactions/TransactionTable'
import type { TransactionPage } from '../types'

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  )
}

function formatUSD(n: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
}

export default function Dashboard() {
  const [page, setPage] = useState(1)
  const [outcomeFilter, setOutcomeFilter] = useState('')

  const { data, loading, error, refetch } = useFetch<TransactionPage>(
    () => {
      const params = new URLSearchParams({ page: String(page), per_page: '50' })
      if (outcomeFilter) params.set('outcome', outcomeFilter)
      return api.get<TransactionPage>(`/transactions?${params}`)
    },
    [page, outcomeFilter],
  )

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = data ? Math.ceil(data.total / data.per_page) : 1

  const approvedCount = items.filter((t) => t.outcome === 'approved').length
  const deniedCount = items.filter((t) => t.outcome === 'denied').length
  const totalSpend = items
    .filter((t) => t.outcome === 'approved')
    .reduce((sum, t) => sum + t.amount, 0)

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Transaction log for all AI-agent payment attempts
        </p>
      </div>

      {/* Stats row */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Transactions" value={String(total)} sub="this view" />
        <StatCard
          label="Approved"
          value={String(approvedCount)}
          sub={`${total ? Math.round((approvedCount / items.length) * 100) : 0}% approval rate`}
        />
        <StatCard label="Denied" value={String(deniedCount)} />
        <StatCard label="Total Spend" value={formatUSD(totalSpend)} sub="approved only" />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          value={outcomeFilter}
          onChange={(e) => { setOutcomeFilter(e.target.value); setPage(1) }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All outcomes</option>
          <option value="approved">Approved</option>
          <option value="denied">Denied</option>
        </select>

        <button
          onClick={() => refetch()}
          className="ml-auto rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </div>
      ) : (
        <TransactionTable transactions={items} />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium transition hover:bg-slate-100 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium transition hover:bg-slate-100 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
