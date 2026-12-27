import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowUpRight,
  Bot,
  MessageSquare,
  Send,
  Square,
  X,
} from 'lucide-react'
import type { ChatMessage as ChatMessageModel } from '../../types'
import { streamChatReply } from '../../services/chatService'
import { ChatMessage } from './ChatMessage'
import { useApp } from '../../context/appContext'

const STARTER_PROMPTS = [
  'Best electric cars available?',
  'Cars under $100/day',
  'Luxury sedan for business',
]

export function HelperWidget() {
  const { isAuthenticated } = useApp()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [messages, setMessages] = useState<ChatMessageModel[]>(() => [
    {
      id: 'helper-welcome',
      role: 'assistant',
      content:
        'Hi! I am the **Auto Cars Helper**. Ask me about available EVs, budget options, or specs—every answer cites vehicles from our catalog.',
      createdAt: new Date().toISOString(),
    },
  ])

  const abortRef = useRef<AbortController | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, isOpen])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const stopGenerating = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)),
    )
  }

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim()
    if (!trimmed || isStreaming) return
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: '/' } })
      return
    }

    const userMsg: ChatMessageModel = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    }
    const assistantId = `a-${Date.now() + 1}`
    const assistantMsg: ChatMessageModel = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      isStreaming: true,
    }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setInput('')
    setIsStreaming(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamChatReply(trimmed, {
        signal: controller.signal,
        callbacks: {
          onToken: (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + token } : m,
              ),
            )
          },
          onCitations: (citations) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, citations } : m)),
            )
          },
          onComplete: () => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, isStreaming: false } : m,
              ),
            )
            setIsStreaming(false)
          },
          onError: (code, message) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      isStreaming: false,
                      error: { code, message, retryPrompt: trimmed },
                    }
                  : m,
              ),
            )
            setIsStreaming(false)
          },
        },
      })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setIsStreaming(false)
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void sendPrompt(input)
  }

  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end">
      {isOpen && (
        <section
          aria-label="Project Helper Chat"
          className="mb-3 flex h-[470px] w-[calc(100vw-2.5rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl shadow-black/30 dark:border-slate-700/80 dark:bg-[#0f172a]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Project Helper
                </h2>
                <p className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  RAG Catalog Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Link
                to="/ai-chat"
                title="Open full AI Chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-orange-500 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close helper chat"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                compact
                onRetry={(p) => void sendPrompt(p)}
              />
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void sendPrompt(starter)}
                    className="cursor-pointer rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-orange-500/50 hover:text-orange-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a car or price…"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={stopGenerating}
                aria-label="Stop generating"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-rose-500 text-white transition-colors hover:bg-rose-600"
              >
                <Square className="h-3 w-3 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-orange-500 text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        </section>
      )}

      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-orange-400/40 bg-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-orange-500/30 transition-all hover:scale-[1.03] hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0b1120]"
      >
        {isOpen ? (
          <>
            <X className="h-4 w-4" />
            <span>Close Helper</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-4 w-4" />
            <span>Helper Chat</span>
          </>
        )}
      </button>
    </div>
  )
}
