import { FileText } from 'lucide-react'

const CLAUSES = [
  {
    title: '1. Scope of Service',
    body: 'Auto Cars is a web-based car rental showroom developed for the ft_transcendence curriculum. Vehicle availability, pricing, and reservation workflows are provided for platform demonstration and API integration.',
  },
  {
    title: '2. Bookings & Cancellations',
    body: 'Estimated rental totals include the daily vehicle rate, optional comprehensive coverage, and a showroom service fee. Active reservations may be cancelled directly from the authenticated Dashboard.',
  },
  {
    title: '3. AI Recommendations & Chat Disclaimer',
    body: 'Responses from the AI Chat and Recommendations pages are generated from indexed fleet metadata. Always confirm final specifications, pickup location, and live availability on the vehicle detail page before reserving.',
  },
  {
    title: '4. Fair Use & Rate Limits',
    body: 'To keep the streaming LLM and WebSocket endpoints responsive for all users, excessive automated requests may receive an HTTP 429 rate-limit response. Please wait briefly before retrying.',
  },
]

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 dark:border-slate-800/90 dark:bg-[#111827]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
          <FileText className="h-3.5 w-3.5" />
          Mandatory Legal Notice
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 2026 · Auto Cars (ft_transcendence)
        </p>

        <div className="mt-8 space-y-7 border-t border-slate-200 pt-8 dark:border-slate-800">
          {CLAUSES.map((clause) => (
            <section key={clause.title}>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {clause.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {clause.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
