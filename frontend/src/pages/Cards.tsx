import { useState } from 'react'
import { api } from '../api/client'
import { useFetch } from '../hooks/useFetch'
import CardTile from '../components/cards/CardTile'
import AddCardModal from '../components/cards/AddCardModal'
import type { Card } from '../types'

export default function Cards() {
  const [showModal, setShowModal] = useState(false)
  const { data: cards, loading, error, refetch } = useFetch<Card[]>(
    () => api.get<Card[]>('/cards'),
    [],
  )

  async function handleDelete(id: string) {
    try {
      await api.del(`/cards/${id}`)
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete card')
    }
  }

  async function handleSetDefault(id: string) {
    try {
      await api.patch(`/cards/${id}`, { is_default: true })
      refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update card')
    }
  }

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payment Cards</h1>
          <p className="mt-1 text-sm text-slate-500">
            Cards are encrypted with AES-256-GCM and only decrypted when an agent needs to make a purchase.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          + Add Card
        </button>
      </div>

      {/* Cards grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </div>
      ) : cards && cards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              onDelete={() => handleDelete(card.id)}
              onSetDefault={() => handleSetDefault(card.id)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <svg className="mb-4 h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
          <p className="text-sm font-medium text-slate-500">No cards added yet</p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Add your first card
          </button>
        </div>
      )}

      {showModal && (
        <AddCardModal
          onClose={() => setShowModal(false)}
          onSuccess={() => { setShowModal(false); refetch() }}
        />
      )}
    </div>
  )
}
