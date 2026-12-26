import { ShieldCheck } from 'lucide-react'

const SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'When you create an account or reserve a vehicle on Auto Cars, we collect only the details needed to deliver the showroom experience: your name, email address, booking dates, and preferred vehicle categories.',
  },
  {
    title: '2. Authentication & Session Security',
    body: 'Authentication sessions use signed JSON Web Tokens (JWT) sent via standard Bearer Authorization headers. In local preview mode, session state and demo reservations are stored exclusively inside your browser’s localStorage.',
  },
  {
    title: '3. AI Chat & RAG Citations',
    body: 'Prompts submitted to the AI Showroom Chat and Project Helper widget are used solely to retrieve matching vehicle specifications and generate real-time recommendations. Avoid entering sensitive personal or payment details in chat messages.',
  },
  {
    title: '4. Your Rights & Controls',
    body: 'You may inspect, cancel, or sign out of your session at any time from your Dashboard. Clearing site storage immediately removes locally persisted preferences and demo data.',
  },
]

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-10 dark:border-slate-800/90 dark:bg-[#111827]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          Mandatory Legal Notice
        </span>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 2026 · Auto Cars (ft_transcendence)
        </p>

        <div className="mt-8 space-y-7 border-t border-slate-200 pt-8 dark:border-slate-800">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {section.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
