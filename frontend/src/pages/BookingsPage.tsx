import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useApi } from '../api/useApi'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, formatPrice } from '../lib/format'
import type { Booking } from '../types'

export default function BookingsPage() {
  const [version, setVersion] = useState(0)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { data, error: loadError, loading } = useApi<Booking[]>('/api/rides/my-bookings', version)

  async function act(booking: Booking, kind: 'pay' | 'cancel') {
    if (kind === 'cancel') {
      const warning =
        booking.status === 'CONFIRMED'
          ? 'Cancel this paid booking? Refunds are not automated in this demo.'
          : 'Cancel this booking?'
      if (!window.confirm(warning)) {
        return
      }
    }
    setBusyId(booking.id)
    setMessage('')
    setError('')
    try {
      if (kind === 'pay') {
        await api('/api/payments/mock-pay', { method: 'POST', body: { bookingId: booking.id } })
        setMessage('Payment successful. Your booking is confirmed.')
      } else {
        await api('/api/bookings/' + booking.id + '/cancel', { method: 'POST' })
        setMessage('Booking cancelled and the seats were released.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusyId(null)
      setVersion((v) => v + 1)
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-gray-900">My bookings</h1>
      <p className="mb-4 text-sm text-gray-500">
        Payments here are a demo: no real money moves. Unpaid bookings expire after 15 minutes.
      </p>

      {message && (
        <p className="mb-3 rounded border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {message}
        </p>
      )}
      {error && (
        <p className="mb-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading && !data && <p className="text-gray-600">Loading...</p>}
      {loadError && <p className="text-red-600">{loadError}</p>}
      {data && data.length === 0 && (
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-gray-700">You have no bookings yet.</p>
          <Link to="/" className="mt-2 inline-block text-orange-600 hover:underline">
            Find a ride
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {data?.map((b) => {
          const active = b.status === 'PENDING' || b.status === 'CONFIRMED'
          const busy = busyId === b.id
          return (
            <div key={b.id} className="rounded-lg bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Link
                    to={'/rides/' + b.rideId}
                    className="font-semibold text-gray-900 hover:text-orange-600"
                  >
                    {b.originName} to {b.destinationName}
                  </Link>
                  <p className="text-sm text-gray-600">{formatDateTime(b.departureTime)}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {b.seats} seat(s), {formatPrice(b.totalPrice)}
                  </p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              {b.status === 'CONFIRMED' && (
                <Link
                  to={'/track/' + b.rideId}
                  className="mt-3 inline-block text-sm text-orange-600 hover:underline"
                >
                  Track this ride live
                </Link>
              )}
              {active && (
                <div className="mt-3 flex gap-2">
                  {b.status === 'PENDING' && (
                    <button
                      onClick={() => act(b, 'pay')}
                      disabled={busy}
                      className="rounded bg-orange-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-60"
                    >
                      {busy ? 'Working...' : 'Pay ' + formatPrice(b.totalPrice) + ' (demo)'}
                    </button>
                  )}
                  <button
                    onClick={() => act(b, 'cancel')}
                    disabled={busy}
                    className="rounded border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
