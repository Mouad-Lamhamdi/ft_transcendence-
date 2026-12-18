import { Navigate, Outlet, useLocation } from 'react-router'
import { useApp } from '../../context/appContext'

export function ProtectedRoute() {
  const { isAuthenticated } = useApp()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
