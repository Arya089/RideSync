import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { CITIES } from '../data/cities'
import { isoDate } from '../lib/format'

const fieldClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none'

function SearchForm() {
  const navigate = useNavigate()
  const [from, setFrom] = useState('Bangalore')
  const [to, setTo] = useState('Mysore')
  const [date, setDate] = useState(isoDate(1))
  const [seats, setSeats] = useState(1)
  const [radius, setRadius] = useState(10)
  const [error, setError] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    if (from === to) {
      setError('Choose two different cities')
      return
    }
    if (!date) {
      setError('Choose a travel date')
      return
    }
    const params = new URLSearchParams({
      from,
      to,
      date,
      seats: String(seats),
      radius: String(radius),
    })
    navigate('/results?' + params.toString())
  }

  return (
    <form onSubmit={submit} className="rounded-lg bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-gray-900">Find a ride</h1>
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
          Seats needed
          <select
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
            className={fieldClass}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Match within
          <select
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className={fieldClass}
          >
            {[5, 10, 25, 50].map((n) => (
              <option key={n} value={n}>
                {n} km of my start and end
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        className="mt-5 rounded bg-orange-600 px-5 py-2 font-medium text-white hover:bg-orange-700"
      >
        Search rides
      </button>
    </form>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  if (user?.role === 'PASSENGER') {
    return <SearchForm />
  }
  return (
    <div className="rounded-lg bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.fullName}</h1>
      <p className="mt-2 text-gray-600">
        The driver screens (post a ride, start and complete rides) come in a later step.
      </p>
    </div>
  )
}
