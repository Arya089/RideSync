import { Link } from 'react-router-dom'
import { formatDateTime, formatPrice } from '../lib/format'
import type { Ride } from '../types'

export default function RideCard({ ride }: { ride: Ride }) {
  return (
    <Link
      to={'/rides/' + ride.id}
      className="block rounded-lg bg-white p-4 shadow-sm transition hover:shadow"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-lg font-semibold text-gray-900">
            {ride.originName} to {ride.destinationName}
          </p>
          <p className="text-sm text-gray-600">{formatDateTime(ride.departureTime)}</p>
          <p className="mt-1 text-sm text-gray-500">Driver: {ride.driverName}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold text-orange-600">{formatPrice(ride.pricePerSeat)}</p>
          <p className="text-xs text-gray-500">per seat</p>
          <p className="mt-1 text-sm text-gray-700">
            {ride.availableSeats} of {ride.totalSeats} seats left
          </p>
        </div>
      </div>
    </Link>
  )
}
