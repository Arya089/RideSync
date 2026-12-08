const COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-200 text-gray-700',
  COMPLETED: 'bg-blue-100 text-blue-800',
  SCHEDULED: 'bg-blue-100 text-blue-800',
  STARTED: 'bg-orange-100 text-orange-800',
}

export default function StatusBadge({ status }: { status: string }) {
  const color = COLORS[status] ?? 'bg-gray-100 text-gray-700'
  return <span className={'rounded px-2 py-0.5 text-xs font-medium ' + color}>{status}</span>
}
