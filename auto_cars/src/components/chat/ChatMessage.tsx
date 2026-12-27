import { Button } from '../ui/Button'
import { Link } from 'react-router'
import { AlertTriangle, Bot, ExternalLink, RotateCcw, Sparkles, User } from 'lucide-react'
import type { ChatMessage as ChatMessageModel } from '../../types'

interface ChatMessageProps {
  message: ChatMessageModel
  onRetry?: (prompt: string) => void
  compact?: boolean
}

function renderFormattedText(text: string) {
  const paragraphs = text.split('\n')

  return paragraphs.map((line, lineIdx) => {
    if (!line.trim()) {
      return <div key={lineIdx} className="h-2" />
    }

    const segments = line.split(/(\*\*[^*]+\*\*)/g)
    return (
      <p key={lineIdx} className="leading-relaxed">
        {segments.map((seg, segIdx) => {
          if (seg.startsWith('**') && seg.endsWith('**')) {
            return (
              <strong key={segIdx} className="font-semibold text-slate-900 dark:text-white">
                {seg.slice(2, -2)}
              </strong>
            )
          }
          return <span key={segIdx}>{seg}</span>
        })}
      </p>
    )
  })
}

export function ChatMessage({ message, onRetry, compact = false }: ChatMessageProps) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl ${
          compact ? 'h-7 w-7' : 'h-9 w-9'
        } ${
          isUser
            ? 'bg-orange-500 text-white'
            : 'border border-orange-500/30 bg-orange-500/12 text-orange-500 dark:text-orange-400'
        }`}
      >
        {isUser ? (
          <User className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        ) : (
          <Bot className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
        )}
      </div>

      {/* Bubble & Extras */}
      <div className={`flex max-w-[85%] flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm ${
            isUser
              ? 'rounded-tr-sm bg-orange-500 text-white shadow-sm shadow-orange-500/20'
              : 'rounded-tl-sm border border-slate-200 bg-white text-slate-700 shadow-sm dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200'
          }`}
        >
          {message.content ? (
            <div className="space-y-0.5">{renderFormattedText(message.content)}</div>
          ) : message.isStreaming ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-orange-500" />
              Searching showroom index…
            </span>
          ) : null}

          {message.isStreaming && <span className="streaming-cursor" aria-label="Streaming" />}
        </div>

        {/* Inline Error / 429 Rate Limit Banner */}
        {message.error && (
          <div className="mt-2.5 flex w-full flex-col gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  {message.error.code === 429
                    ? '429 Rate Limit Reached'
                    : `Request Error (${message.error.code})`}
                </p>
                <p className="opacity-90">{message.error.message}</p>
              </div>
            </div>
            {message.error.retryPrompt && onRetry && (
              <div>
                <Button
                  type="button"
                  onClick={() => onRetry(message.error!.retryPrompt!)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 font-semibold text-white transition-colors hover:bg-rose-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry Request
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Clickable RAG Source Citation Chips */}
        {!isUser && message.citations && message.citations.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {message.citations.map((citation) =>
              citation.source === 'knowledge' ? (
                <span
                  key={`knowledge-${citation.carId}-${citation.title}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/8 px-3 py-1 text-xs font-medium text-orange-600 dark:text-orange-400"
                  title={citation.snippet}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                  <span>{citation.title}</span>
                  <span className="hidden text-[10px] text-slate-500 sm:inline dark:text-slate-400">
                    {Math.round(citation.score * 100)}%
                  </span>
                </span>
              ) : (
                <Link
                  key={`${citation.source ?? 'vehicle'}-${citation.carId}-${citation.title}`}
                  to={`/cars/${citation.carId}`}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/8 px-3 py-1 text-xs font-medium text-orange-600 transition-colors hover:border-orange-500/60 hover:bg-orange-500/15 dark:text-orange-400"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                  <span>{citation.title}</span>
                  <span className="hidden text-[10px] text-slate-500 sm:inline dark:text-slate-400">
                    {Math.round(citation.score * 100)}%
                  </span>
                  <ExternalLink className="h-3 w-3 opacity-70 transition-transform group-hover:translate-x-0.5" />
                </Link>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  )
}
