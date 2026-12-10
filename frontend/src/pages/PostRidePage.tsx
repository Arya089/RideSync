import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { CITIES, findCity } from '../data/cities'
import { isoDate } from '../lib/format'
import type { Ride } from '../types'

const fieldClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none'

export default function PostRidePage() {
  const navigate = useNavigate()
  const [from, setFrom] = useState('Bangalore')
  const [to, setTo] = useState('Mysore')
  const [date, setDate] = useState(isoDate(1))
  const [time, setTime] = useState('08:00')
  const [seats, setSeats] = useState(3)
  const [price, setPrice] = useState(200)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const origin = findCity(from)
    const dest = findCity(to)
    if (!origin || !dest || from === to) {
      setError('Choose two different cities')
      return
    }
    if (!date || !time) {
      setError('Choose a date and a time')
      return
    }
    if (new Date(date + 'T' + time + ':00').getTime() <= Date.now()) {
      setError('The departure time must be in the future')
      return
    }
    if (!(price > 0)) {
      setError('Enter a price above zero')
      return
    }
    setBusy(true)
    try {
      await api<Ride>('/api/rides/post', {
        method: 'POST',
        body: {
          originName: origin.name,
          originLat: origin.lat,
          originLng: origin.lng,
          destinationName: dest.name,
          destLat: dest.lat,
          destLng: dest.lng,
          departureTime: date + 'T' + time + ':00',
          totalSeats: seats,
          pricePerSeat: price,
        },
      })
      navigate('/my-rides')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post the ride')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl rounded-lg bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-gray-900">Post a ride</h1>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-gray-700">
          From
          <select value={from} onChange={(e) => setFrom(e.target.value)} className={fieldClass}>
            {CITIES.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          To
          <select value={to} onChange={(e) => setTo(e.target.value)} className={fieldClass}>
            {CITIES.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Date
          <input
            type="date"
            min={isoDate(0)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Time
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={fieldClass}
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Seats offered
          <select
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            className={fieldClass}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Price per seat (INR)
          <input
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className={fieldClass}
          />
        </label>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-5 rounded bg-orange-600 px-5 py-2 font-medium text-white hover:bg-orange-700 disabled:opacity-60"
      >
        {busy ? 'Posting...' : 'Post ride'}
      </button>
    </form>
  )
}
