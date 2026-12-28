import { Link } from 'react-router'
import { CarFront, ShieldCheck } from 'lucide-react'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white/80 transition-colors dark:border-slate-800/80 dark:bg-[#0b1120]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/15 text-orange-500">
            <CarFront className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Auto <span className="text-orange-500">Cars</span> Showroom
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              © {CURRENT_YEAR}
            </p>
          </div>
        </div>

        {/* Navigation & Mandatory Legal Links */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link
            to="/cars"
            className="text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
          >
            Catalog
          </Link>
          <Link
            to="/recommendations"
            className="text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
          >
            Recommendations
          </Link>
          <Link
            to="/ai-chat"
            className="text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
          >
            AI Chat
          </Link>
          <span className="hidden h-4 w-px bg-slate-300 sm:inline-block dark:bg-slate-700" />
          <Link
            to="/privacy"
            className="inline-flex items-center gap-1 text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Privacy Policy</span>
          </Link>
          <Link
            to="/terms"
            className="text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
          >
            Terms of Service
          </Link>
          <a
            href="/car-photos/credits.html"
            className="text-slate-600 transition-colors hover:text-orange-500 dark:text-slate-400 dark:hover:text-orange-400"
          >
            Photo credits
          </a>
        </div>
      </div>
    </footer>
  )
}
