import { Link, useSearchParams } from 'react-router-dom'
import { useApi } from '../api/useApi'
import RideCard from '../components/RideCard'
import { findCity } from '../data/cities'
import type { Ride } from '../types'

export default function ResultsPage() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const to = params.get('to')
  const date = params.get('date')
  const seats = params.get('seats') ?? '1'
  const radius = params.get('radius') ?? '10'

  const origin = findCity(from)
  const dest = findCity(to)

  const path =
    origin && dest && date
      ? '/api/rides/search?' +
        new URLSearchParams({
          originLat: String(origin.lat),
          originLng: String(origin.lng),
          destLat: String(dest.lat),
          destLng: String(dest.lng),
          date,
          seats,
          radiusKm: radius,
        }).toString()
      : null

  const { data, error, loading } = useApi<Ride[]>(path)

  if (path === null) {
    return (
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <p className="text-gray-700">That search is incomplete.</p>
        <Link to="/" className="mt-2 inline-block text-orange-600 hover:underline">
          Back to search
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {from} to {to}
          </h1>
          <p className="text-sm text-gray-600">
            {date}, {seats} seat(s), within {radius} km
          </p>
        </div>
        <Link to="/" className="text-sm text-orange-600 hover:underline">
          Change search
        </Link>
      </div>

      {loading && !data && <p className="text-gray-600">Searching...</p>}
      {error && <p className="text-red-600">{error}</p>}
      {data && data.length === 0 && (
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <p className="text-gray-700">
            No rides found. Try a larger distance, another date or fewer seats.
          </p>
        </div>
      )}
      <div className="space-y-3">
        {data?.map((ride) => (
          <RideCard key={ride.id} ride={ride} />
        ))}
      </div>
    </div>
  )
}
