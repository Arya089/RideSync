import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function navClass({ isActive }: { isActive: boolean }) {
  return isActive
    ? 'font-medium text-orange-600'
    : 'text-gray-600 hover:text-orange-600'
}

export default function Layout() {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-xl font-bold text-orange-600">RideSync</span>
            <nav className="flex gap-4 text-sm">
              <NavLink to="/" end className={navClass}>
                {user?.role === 'DRIVER' ? 'Home' : 'Find a ride'}
              </NavLink>
              {user?.role === 'PASSENGER' && (
                <NavLink to="/bookings" className={navClass}>
                  My bookings
                </NavLink>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-700">
            <span>{user?.fullName}</span>
            <span className="rounded bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
              {user?.role}
            </span>
            <button
              onClick={logout}
              className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-100"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
