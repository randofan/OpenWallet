interface StatusBadgeProps {
  outcome: 'approved' | 'denied'
}

export default function StatusBadge({ outcome }: StatusBadgeProps) {
  if (outcome === 'approved') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        Approved
      </span>
    )
  }

  return (
    <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
      Denied
    </span>
  )
}
