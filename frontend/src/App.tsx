import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/useAuth'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import BookingsPage from './pages/BookingsPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MyRidesPage from './pages/MyRidesPage'
import PostRidePage from './pages/PostRidePage'
import RegisterPage from './pages/RegisterPage'
import ResultsPage from './pages/ResultsPage'
import RidePage from './pages/RidePage'
import TrackPage from './pages/TrackPage'

function Home() {
  const { user } = useAuth()
  return user?.role === 'DRIVER' ? <Navigate to="/my-rides" replace /> : <HomePage />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route index element={<Home />} />
        <Route path="results" element={<ResultsPage />} />
        <Route path="rides/:id" element={<RidePage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="post" element={<PostRidePage />} />
        <Route path="my-rides" element={<MyRidesPage />} />
        <Route path="track/:id" element={<TrackPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
