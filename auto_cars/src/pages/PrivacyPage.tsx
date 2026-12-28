import { ShieldCheck } from 'lucide-react'

const SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'When you create an account or reserve a vehicle on Auto Cars, we save your name, your email address, a protected (hashed) version of your password, your bookings and your car reviews in our database.',
  },
  {
    title: '2. Authentication & Session Security',
    body: 'Authentication sessions use signed JSON Web Tokens (JWT) sent via standard Bearer Authorization headers. Your browser’s localStorage keeps this token, your profile and your light or dark theme. Your bookings are not stored in the browser. We also keep a log of important actions, such as sign-ins and bookings, for 90 days.',
  },
  {
    title: '3. AI Chat, Recommendations & Reviews',
    body: 'The AI runs on our own server, and we do not save your chat messages. For each question in the AI Chat, we save which cars matched it, and we use them to recommend cars to you. We also count your AI requests to apply the limits. The AI checks each review before it is published. Voice input uses your browser’s speech service, which may send the audio to the company that makes your browser. Avoid entering sensitive personal or payment details in chat messages.',
  },
  {
    title: '4. Your Rights & Controls',
    body: 'You can see and cancel your bookings from your Dashboard, and sign out at any time. Signing out removes the token and the profile from your browser. To change or delete your account, ask an administrator. An account with bookings, reviews or AI requests cannot be deleted yet, because these records are linked to it.',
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
