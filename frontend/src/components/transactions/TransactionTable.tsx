import type { TransactionLog } from '../../types'
import StatusBadge from './StatusBadge'

interface TransactionTableProps {
  transactions: TransactionLog[]
}

function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function TransactionTable({ transactions }: TransactionTableProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16 text-center">
        <svg className="mb-4 h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p className="text-sm font-medium text-slate-500">No transactions found</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Time
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Merchant
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Category
              </th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                Amount
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Outcome
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                Note
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50/50">
                <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-500">
                  {formatTimestamp(tx.timestamp)}
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm font-medium text-slate-900">{tx.merchant_name}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {tx.category}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-slate-900">
                  {formatAmount(tx.amount)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge outcome={tx.outcome} />
                </td>
                <td className="px-4 py-3 text-sm text-slate-500">
                  {tx.outcome === 'denied' && tx.deny_reason ? (
                    <span
                      className="cursor-help underline decoration-dotted"
                      title={tx.deny_reason}
                    >
                      {tx.deny_reason.length > 40
                        ? `${tx.deny_reason.slice(0, 40)}…`
                        : tx.deny_reason}
                    </span>
                  ) : tx.context_note ? (
                    <span className="text-slate-400">{tx.context_note}</span>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
