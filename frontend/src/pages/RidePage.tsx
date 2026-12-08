import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api/client'
import { useApi } from '../api/useApi'
import { useAuth } from '../auth/useAuth'
import StatusBadge from '../components/StatusBadge'
import { formatDateTime, formatPrice } from '../lib/format'
import type { Booking, Ride } from '../types'

export default function RidePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [version, setVersion] = useState(0)
  const [seats, setSeats] = useState(1)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [booked, setBooked] = useState<Booking | null>(null)

  const { data: ride, error: loadError, loading } = useApi<Ride>(id ? '/api/rides/' + id : null, version)

  async function book() {
    if (!ride) {
      return
    }
    setError('')
    setBusy(true)
    try {
      const created = await api<Booking>('/api/rides/' + ride.id + '/book', {
        method: 'POST',
        body: { seats: Math.min(seats, ride.availableSeats) },
      })
      setBooked(created)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed')
    } finally {
      setBusy(false)
    }
  }

  if (loading && !ride) {
    return <p className="text-gray-600">Loading...</p>
  }
  if (loadError || !ride) {
    return <p className="text-red-600">{loadError || 'Ride not found'}</p>
  }

  const maxSeats = Math.max(1, Math.min(ride.availableSeats, 8))
  const chosen = Math.min(seats, maxSeats)
  const open = ride.status === 'SCHEDULED' && ride.availableSeats > 0

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/" className="text-sm text-orange-600 hover:underline">
        Back to search
      </Link>

      <div className="rounded-lg bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-bold text-gray-900">
            {ride.originName} to {ride.destinationName}
          </h1>
          <StatusBadge status={ride.status} />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-gray-500">Departure</dt>
            <dd className="font-medium text-gray-900">{formatDateTime(ride.departureTime)}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Driver</dt>
            <dd className="font-medium text-gray-900">{ride.driverName}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Price per seat</dt>
            <dd className="font-medium text-gray-900">{formatPrice(ride.pricePerSeat)}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Seats left</dt>
            <dd className="font-medium text-gray-900">
              {ride.availableSeats} of {ride.totalSeats}
            </dd>
          </div>
        </dl>
      </div>

      {booked && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="font-medium text-green-800">
            Booked {booked.seats} seat(s) for {formatPrice(booked.totalPrice)}. Status: {booked.status}
          </p>
          <Link to="/bookings" className="mt-1 inline-block text-sm text-green-800 underline">
            Go to my bookings
          </Link>
        </div>
      )}

      {user?.role === 'PASSENGER' && !booked && (
        <div className="rounded-lg bg-white p-6 shadow-sm">
          {open ? (
            <>
              <label className="text-sm font-medium text-gray-700">
                Seats
                <select
                  value={chosen}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="ml-2 rounded border border-gray-300 px-2 py-1"
                >
                  {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <p className="mt-3 text-lg font-semibold text-gray-900">
                Total: {formatPrice(ride.pricePerSeat * chosen)}
              </p>
              {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
              <button
                onClick={book}
                disabled={busy}
                className="mt-4 rounded bg-orange-600 px-5 py-2 font-medium text-white hover:bg-orange-700 disabled:opacity-60"
              >
                {busy ? 'Booking...' : 'Book now'}
              </button>
            </>
          ) : (
            <p className="text-gray-700">This ride is not open for booking.</p>
          )}
        </div>
      )}

      {user?.role === 'DRIVER' && (
        <p className="text-sm text-gray-600">Drivers cannot book rides.</p>
      )}
    </div>
  )
}
