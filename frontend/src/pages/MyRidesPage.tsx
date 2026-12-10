import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import { useApi } from '../api/useApi'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, formatPrice } from '../lib/format'
import type { Ride } from '../types'

export default function MyRidesPage() {
  const [version, setVersion] = useState(0)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { data, error: loadError, loading } = useApi<Ride[]>('/api/rides/my-rides', version)

  async function act(ride: Ride, kind: 'start' | 'complete') {
    setBusyId(ride.id)
    setMessage('')
    setError('')
    try {
      await api('/api/rides/' + ride.id + '/' + kind, { method: 'POST' })
      setMessage(
        kind === 'start'
          ? 'Ride started. Open the live map to share your location.'
          : 'Ride completed. Confirmed bookings are now marked completed.',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusyId(null)
      setVersion((v) => v + 1)
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My rides</h1>
        <Link
          to="/post"
          className="rounded bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          Post a ride
        </Link>
      </div>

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
          <p className="text-gray-700">You have not posted any rides yet.</p>
        </div>
      )}

      <div className="space-y-3">
        {data?.map((ride) => {
          const busy = busyId === ride.id
          const booked = ride.totalSeats - ride.availableSeats
          return (
            <div key={ride.id} className="rounded-lg bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Link
                    to={'/rides/' + ride.id}
                    className="font-semibold text-gray-900 hover:text-orange-600"
                  >
                    {ride.originName} to {ride.destinationName}
                  </Link>
                  <p className="text-sm text-gray-600">{formatDateTime(ride.departureTime)}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {formatPrice(ride.pricePerSeat)} per seat, {booked} of {ride.totalSeats} seats booked
                  </p>
                </div>
                <StatusBadge status={ride.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {ride.status === 'SCHEDULED' && (
                  <button
                    onClick={() => act(ride, 'start')}
                    disabled={busy}
                    className="rounded bg-orange-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-60"
                  >
                    Start ride
                  </button>
                )}
                {ride.status === 'STARTED' && (
                  <>
                    <Link
                      to={'/track/' + ride.id}
                      className="rounded bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      Open live map
                    </Link>
                    <button
                      onClick={() => act(ride, 'complete')}
                      disabled={busy}
                      className="rounded border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-60"
                    >
                      Complete ride
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
