import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import {
  CarFront,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquare,
  Moon,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { useApp } from '../../context/appContext'

const NAV_ITEMS = [
  { label: 'Catalog', to: '/cars', icon: CarFront },
  { label: 'Recommendations', to: '/recommendations', icon: Sparkles },
  { label: 'AI Chat', to: '/ai-chat', icon: MessageSquare },
] as const

export function Navbar() {
  const { theme, toggleTheme, wsConnected, user, isAuthenticated } = useApp()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const closeMobile = () => setMobileOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-[#0b1120]/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={closeMobile}
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/25">
            <CarFront className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
              Auto <span className="text-orange-500">Cars</span>
            </span>
            <span className="mt-0.5 text-[9px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              FT_TRANSCENDENCE
            </span>
          </span>
        </Link>

        {/* Center Nav Pills (Desktop) */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => {
            const isActive =
              location.pathname === to ||
              (to === '/cars' && location.pathname.startsWith('/cars/'))
            return (
              <NavLink
                key={to}
                to={to}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-orange-500/30 bg-orange-500/12 text-orange-600 dark:text-orange-400'
                    : 'border border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Live WebSocket Status Badge */}
          <div
            title={
              wsConnected
                ? 'Live fleet status stream connected'
                : 'Fleet stream reconnecting'
            }
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              wsConnected
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                wsConnected ? 'animate-pulse bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            <span>{wsConnected ? 'Live' : 'Offline'}</span>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-amber-500 transition-colors hover:bg-slate-200 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-amber-400 dark:hover:bg-slate-700/80"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Sign In / Profile CTA */}
          {isAuthenticated && user ? (
            <Link
              to="/dashboard"
              className="hidden items-center gap-2 rounded-lg border border-orange-500/30 bg-orange-500/15 px-3 py-2 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-500/25 sm:inline-flex dark:text-orange-400"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="max-w-[110px] truncate">{user.fullName.split(' ')[0]}</span>
            </Link>
          ) : (
            <Link
              to="/auth"
              className="hidden items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-orange-500/25 transition-colors hover:bg-orange-600 sm:inline-flex"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 md:hidden dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-[#0f172a]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map(({ label, to, icon: Icon }) => {
              const isActive =
                location.pathname === to ||
                (to === '/cars' && location.pathname.startsWith('/cars/'))
              return (
                <NavLink
                  key={to}
                  to={to}
                  onClick={closeMobile}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border border-orange-500/30 bg-orange-500/12 text-orange-600 dark:text-orange-400'
                      : 'border border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </NavLink>
              )
            })}

            <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                  wsConnected
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    wsConnected ? 'animate-pulse bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span>{wsConnected ? 'Live Stream' : 'Offline'}</span>
              </div>

              {isAuthenticated && user ? (
                <Link
                  to="/dashboard"
                  onClick={closeMobile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500/15 px-3 py-2 text-sm font-semibold text-orange-600 dark:text-orange-400"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
              ) : (
                <Link
                  to="/auth"
                  onClick={closeMobile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
