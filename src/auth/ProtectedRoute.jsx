import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthContext'

// roles (optional): only these roles may open the pages inside
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="center-text">Loading...</p>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />

  return <Outlet />
}