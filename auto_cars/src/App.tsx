import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router'
import { AppProvider } from './context/AppProvider'
import { useApp } from './context/appContext'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { LandingPage } from './pages/LandingPage'
import { CatalogPage } from './pages/CatalogPage'
import { CarDetailsPage } from './pages/CarDetailsPage'
import { RecommendationsPage } from './pages/RecommendationsPage'
import { AiChatPage } from './pages/AiChatPage'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'
import { GeneralAssistantPage } from './pages/GeneralAssistantPage'
import { AgencyDashboardPage } from './pages/AgencyDashboardPage'
import { AdminPage } from './pages/AdminPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function ShowroomLayout() {
  const { pathname } = useLocation()
  const { profileSyncError } = useApp()
  const isChatRoute = pathname === '/ai-chat'

  return (
    <div className="flex min-h-screen flex-col bg-[#f1f5f9] text-slate-900 transition-colors dark:bg-[#0b1120] dark:text-slate-100">
      <Navbar />
      <main className="flex-1">
        {profileSyncError && (
          <div role="alert" className="mx-auto mt-4 max-w-7xl px-4 text-sm text-red-700 sm:px-6 lg:px-8 dark:text-red-300">
            {profileSyncError}
          </div>
        )}
        <Outlet />
      </main>
      {!isChatRoute && <Footer />}
    </div>
  )
}

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<ShowroomLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/cars" element={<CatalogPage />} />
            <Route path="/cars/:id" element={<CarDetailsPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/recommendations" element={<RecommendationsPage />} />
              <Route path="/ai-chat" element={<AiChatPage />} />
              <Route path="/assistant" element={<GeneralAssistantPage />} />
            </Route>
            <Route element={<ProtectedRoute role="customer" />}>
              <Route path="/dashboard" element={<DashboardPage />} />
            </Route>
            <Route element={<ProtectedRoute role="agency_owner" />}>
              <Route path="/agency" element={<AgencyDashboardPage />} />
            </Route>
            <Route element={<ProtectedRoute role="admin" />}>
              <Route path="/admin" element={<AdminPage key="admin-dashboard" />} />
              <Route path="/admin/users" element={<AdminPage key="admin-users" initialSection="users" />} />
            </Route>

            {/* Mandatory Legal Pages */}
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}

export default App
