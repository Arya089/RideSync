import { useAuth } from '../auth/useAuth'

export default function HomePage() {
  const { user } = useAuth()
  return (
    <div className="rounded-lg bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.fullName}</h1>
      <p className="mt-2 text-gray-600">
        You are signed in as a {user?.role.toLowerCase()}. The search and booking screens come next.
      </p>
    </div>
  )
}
