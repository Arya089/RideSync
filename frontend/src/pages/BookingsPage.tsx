import { Link } from 'react-router-dom'
import { useApi } from '../api/useApi'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, formatPrice } from '../lib/format'
import type { Booking } from '../types'

export default function BookingsPage() {
  const { data, error, loading } = useApi<Booking[]>('/api/rides/my-bookings')

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">My bookings</h1>
      {loading && !data && <p className="text-gray-600">Loading...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {data && data.length === 0 && (
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-gray-700">You have no bookings yet.</p>
          <Link to="/" className="mt-2 inline-block text-orange-600 hover:underline">
            Find a ride
          </Link>
        </div>
      )}
      <div className="space-y-3">
        {data?.map((b) => (
          <div key={b.id} className="rounded-lg bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-gray-900">
                  {b.originName} to {b.destinationName}
                </p>
                <p className="text-sm text-gray-600">{formatDateTime(b.departureTime)}</p>
                <p className="mt-1 text-sm text-gray-500">
                  {b.seats} seat(s), {formatPrice(b.totalPrice)}
                </p>
              </div>
              <StatusBadge status={b.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
