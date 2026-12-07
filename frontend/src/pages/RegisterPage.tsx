import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import type { Role } from '../types'

const inputClass =
  'mt-1 w-full rounded border border-gray-300 px-3 py-2 focus:border-orange-500 focus:outline-none'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('PASSENGER')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setBusy(true)
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password, role })
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <form onSubmit={submit} className="w-full max-w-sm rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-bold text-orange-600">RideSync</h1>
        <p className="mb-4 text-sm text-gray-600">Create your account</p>

        <label className="block text-sm font-medium text-gray-700">
          Full name
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="mt-3 block text-sm font-medium text-gray-700">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="mt-3 block text-sm font-medium text-gray-700">
          Phone (optional)
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </label>

        <label className="mt-3 block text-sm font-medium text-gray-700">
          Password (8 or more characters)
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>

        <fieldset className="mt-3">
          <legend className="text-sm font-medium text-gray-700">I want to</legend>
          <div className="mt-1 flex gap-4 text-sm text-gray-700">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="role"
                checked={role === 'PASSENGER'}
                onChange={() => setRole('PASSENGER')}
              />
              Find rides
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="role"
                checked={role === 'DRIVER'}
                onChange={() => setRole('DRIVER')}
              />
              Offer rides
            </label>
          </div>
        </fieldset>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-4 w-full rounded bg-orange-600 py-2 font-medium text-white hover:bg-orange-700 disabled:opacity-60"
        >
          {busy ? 'Creating account...' : 'Create account'}
        </button>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already registered?{' '}
          <Link to="/login" className="text-orange-600 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  )
}
