import { useEffect, useRef } from 'react'
import {
  circleMarker,
  map as createMap,
  polyline,
  tileLayer,
  type CircleMarker,
  type Map as LeafletMap,
} from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface MapPoint {
  lat: number
  lng: number
}

interface NamedPoint extends MapPoint {
  name: string
}

interface Props {
  origin: NamedPoint
  destination: NamedPoint
  position: MapPoint | null
}

export default function MapView({ origin, destination, position }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRef = useRef<CircleMarker | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) {
      return undefined
    }
    const map = createMap(el).setView([origin.lat, origin.lng], 8)
    tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const route = polyline(
      [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
      ],
      { color: '#ea580c', weight: 3, dashArray: '6 6' },
    ).addTo(map)
    circleMarker([origin.lat, origin.lng], {
      radius: 7,
      color: '#15803d',
      fillColor: '#22c55e',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip(origin.name)
    circleMarker([destination.lat, destination.lng], {
      radius: 7,
      color: '#b91c1c',
      fillColor: '#ef4444',
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip(destination.name)
    map.fitBounds(route.getBounds(), { padding: [30, 30] })

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [origin.lat, origin.lng, origin.name, destination.lat, destination.lng, destination.name])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !position) {
      return
    }
    if (!markerRef.current) {
      markerRef.current = circleMarker([position.lat, position.lng], {
        radius: 10,
        color: '#1d4ed8',
        fillColor: '#3b82f6',
        fillOpacity: 1,
      })
        .addTo(map)
        .bindTooltip('Driver')
    } else {
      markerRef.current.setLatLng([position.lat, position.lng])
    }
  }, [position])

  return <div ref={containerRef} className="h-96 w-full rounded-lg shadow-sm" />
}
