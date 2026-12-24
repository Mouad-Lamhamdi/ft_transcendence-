import { Navigate, Outlet, useLocation } from 'react-router'
import { useApp } from '../../context/appContext'
import type { UserRole } from '../../types'

export function ProtectedRoute({ role }: { role?: UserRole }) {
  const { isAuthenticated, user } = useApp()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />
  }

  if (role && user?.role !== role) {
    return <Navigate to={user?.role === 'agency_owner' ? '/agency' : '/dashboard'} replace />
  }

  return <Outlet />
}
