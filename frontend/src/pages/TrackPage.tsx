import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApi } from '../api/useApi'
import { useTracking } from '../api/useTracking'
import { useAuth } from '../auth/useAuth'
import MapView, { type MapPoint } from '../components/MapView'
import StatusBadge from '../components/StatusBadge'
import type { Ride } from '../types'

const STEPS = 60

export default function TrackPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const isDriver = user?.role === 'DRIVER'
  const { data: ride, error: loadError, loading } = useApi<Ride>(id ? '/api/rides/' + id : null)

  // Passengers connect straight away; drivers connect when they press Start sharing.
  const [session, setSession] = useState(() => (isDriver ? 0 : 1))
  const [driving, setDriving] = useState(false)
  const [driverPos, setDriverPos] = useState<MapPoint | null>(null)
  const { status, position, notice, send } = useTracking(id, session)
  const connected = status === 'connected'

  useEffect(() => {
    if (!isDriver || !driving || !connected || !ride) {
      return undefined
    }
    let step = 0
    const timer = window.setInterval(() => {
      const f = step / STEPS
      const lat = ride.originLat + (ride.destLat - ride.originLat) * f
      const lng = ride.originLng + (ride.destLng - ride.originLng) * f
      send(JSON.stringify({ lat, lng }))
      setDriverPos({ lat, lng })
      step += 1
      if (step > STEPS) {
        window.clearInterval(timer)
        setDriving(false)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isDriver, driving, connected, ride, send])

  function startDriving() {
    setDriverPos(null)
    setDriving(true)
    setSession((s) => s + 1)
  }

  function stop() {
    setDriving(false)
    setSession(0)
  }

  if (loading && !ride) {
    return <p className="text-gray-600">Loading...</p>
  }
  if (loadError || !ride) {
    return <p className="text-red-600">{loadError || 'Ride not found'}</p>
  }

  const shown: MapPoint | null = isDriver ? driverPos : position

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        to={isDriver ? '/my-rides' : '/bookings'}
        className="text-sm text-orange-600 hover:underline"
      >
        Back
      </Link>

      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">
          {ride.originName} to {ride.destinationName}
        </h1>
        <StatusBadge status={ride.status} />
      </div>

      <MapView
        origin={{ lat: ride.originLat, lng: ride.originLng, name: ride.originName }}
        destination={{ lat: ride.destLat, lng: ride.destLng, name: ride.destinationName }}
        position={shown}
      />

      <div className="space-y-2 rounded-lg bg-white p-4 shadow-sm">
        <p className="text-sm text-gray-700">
          Connection: <span className="font-medium">{status}</span>
        </p>
        {notice && <p className="text-sm text-orange-700">{notice}</p>}

        {isDriver ? (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              This demo simulates a drive from the start to the destination, one point per second.
              A phone app would send real GPS positions the same way.
            </p>
            {ride.status !== 'STARTED' && (
              <p className="text-sm text-gray-600">Start the ride from My rides first.</p>
            )}
            {driving ? (
              <button
                onClick={stop}
                className="rounded border border-gray-300 px-4 py-1.5 text-sm hover:bg-gray-100"
              >
                Stop sharing
              </button>
            ) : (
              <button
                onClick={startDriving}
                disabled={ride.status !== 'STARTED'}
                className="rounded bg-orange-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-60"
              >
                Start sharing (simulated drive)
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {status === 'closed' && (
              <p className="text-sm text-red-600">
                Disconnected. You need a confirmed booking on this ride to watch it live.
              </p>
            )}
            {connected && !position && (
              <p className="text-sm text-gray-600">Connected. Waiting for the first driver location...</p>
            )}
            {position && (
              <p className="text-sm text-gray-600">
                Last update: {new Date(position.ts).toLocaleTimeString()}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
