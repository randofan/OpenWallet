import type { Card } from '../../types'

interface CardTileProps {
  card: Card
  onDelete: () => void
  onSetDefault: () => void
}

function cardTypeAbbrev(cardType: string): string {
  const t = cardType.toLowerCase()
  if (t.includes('visa')) return 'VISA'
  if (t.includes('master')) return 'MC'
  if (t.includes('amex') || t.includes('american')) return 'AMEX'
  if (t.includes('discover')) return 'DISC'
  return cardType.slice(0, 4).toUpperCase()
}

function cardTypeColor(cardType: string): string {
  const t = cardType.toLowerCase()
  if (t.includes('visa')) return 'bg-blue-600'
  if (t.includes('master')) return 'bg-orange-600'
  if (t.includes('amex') || t.includes('american')) return 'bg-teal-600'
  if (t.includes('discover')) return 'bg-amber-600'
  return 'bg-indigo-600'
}

export default function CardTile({ card, onDelete, onSetDefault }: CardTileProps) {
  function handleDelete() {
    if (window.confirm(`Delete card ending in ${card.last_four}? This action cannot be undone.`)) {
      onDelete()
    }
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      {/* Card type badge + default badge */}
      <div className="flex items-start justify-between">
        <span
          className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold tracking-wider text-white ${cardTypeColor(card.card_type)}`}
        >
          {cardTypeAbbrev(card.card_type)}
        </span>
        {card.is_default && (
          <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            Default
          </span>
        )}
      </div>

      {/* Card number */}
      <p className="mt-4 font-mono text-lg font-semibold tracking-widest text-slate-800">
        **** **** **** {card.last_four}
      </p>

      {/* Nickname */}
      <p className="mt-1 text-sm text-slate-500">{card.nickname}</p>

      {/* Actions */}
      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
        {!card.is_default && (
          <button
            onClick={onSetDefault}
            className="flex-1 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50"
          >
            Set Default
          </button>
        )}
        <button
          onClick={handleDelete}
          className="flex-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
        >
          Delete
        </button>
      </div>
    </div>
  )
}
