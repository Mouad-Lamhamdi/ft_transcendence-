import { type FormEvent, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  Menu,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import type { ChatMessage as ChatMessageModel, ChatThread } from '../types'
import { streamChatReply } from '../services/chatService'
import { ChatMessage } from '../components/chat/ChatMessage'

const SUGGESTED_PROMPTS = [
  'Which electric cars are available right now?',
  'Recommend the best car under $100/day',
  'Compare luxury SUV and executive sedan options',
]

function createInitialThreads(): ChatThread[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'thread-ev-search',
      title: 'Electric Showroom Picks',
      updatedAt: now,
      messages: [
        {
          id: 'init-u1',
          role: 'user',
          content: 'Which electric cars are available right now?',
          createdAt: now,
        },
        {
          id: 'init-a1',
          role: 'assistant',
          content:
            'We currently have two flagship electric vehicles ready for immediate pickup:\n\n' +
            '1. **Tesla Model 3 Long Range ($95/day)** — Up to 629 km WLTP range, Autopilot suite, and exceptional everyday value.\n' +
            '2. **Porsche Taycan 4S ($185/day)** — 536 hp dual-motor AWD with 800V ultra-fast charging and our highest driver satisfaction rating (4.9★).\n\n' +
            'Click either citation chip below to inspect specs or calculate trip pricing.',
          createdAt: now,
          citations: [
            {
              carId: 'tesla-model-3-lr',
              title: 'Tesla Model 3 Long Range',
              snippet: '$95/day · 629 km WLTP',
              score: 0.96,
            },
            {
              carId: 'porsche-taycan-4s',
              title: 'Porsche Taycan 4S',
              snippet: '$185/day · 536 hp AWD',
              score: 0.93,
            },
          ],
        },
      ],
    },
    {
      id: 'thread-budget',
      title: 'Budget Weekend Rentals',
      updatedAt: now,
      messages: [
        {
          id: 'init-welcome-2',
          role: 'assistant',
          content:
            'Ask me about affordable cars under **$100/day**, fuel efficiency, or manual vs. automatic availability.',
          createdAt: now,
        },
      ],
    },
  ]
}

export function AiChatPage() {
  const [threads, setThreads] = useState<ChatThread[]>(createInitialThreads)
  const [activeThreadId, setActiveThreadId] = useState<string>('thread-ev-search')
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [simulate429, setSimulate429] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const abortRef = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? null

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeThread?.messages.length, isStreaming])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const stopGenerating = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === activeThreadId
          ? {
              ...thread,
              messages: thread.messages.map((m) =>
                m.isStreaming ? { ...m, isStreaming: false } : m,
              ),
            }
          : thread,
      ),
    )
  }

  const createNewThread = () => {
    if (isStreaming) stopGenerating()
    const newId = `thread-${Date.now()}`
    const newThread: ChatThread = {
      id: newId,
      title: 'New Conversation',
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `welcome-${Date.now()}`,
          role: 'assistant',
          content:
            'Hi! I am your **Auto Cars RAG Assistant**. Tell me your budget, trip distance, or preferred vehicle style, and I will cite live matches from the showroom.',
          createdAt: new Date().toISOString(),
        },
      ],
    }
    setThreads((prev) => [newThread, ...prev])
    setActiveThreadId(newId)
    setSidebarOpen(false)
  }

  const deleteThread = (threadId: string) => {
    if (threadId === activeThreadId && isStreaming) {
      stopGenerating()
    }
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId)
      if (remaining.length === 0) {
        const fallback: ChatThread = {
          id: `thread-${Date.now()}`,
          title: 'New Conversation',
          updatedAt: new Date().toISOString(),
          messages: [
            {
              id: `welcome-${Date.now()}`,
              role: 'assistant',
              content:
                'Fresh thread started. Ask anything about our fleet, pricing, or live availability!',
              createdAt: new Date().toISOString(),
            },
          ],
        }
        setActiveThreadId(fallback.id)
        return [fallback]
      }
      if (threadId === activeThreadId) {
        setActiveThreadId(remaining[0].id)
      }
      return remaining
    })
  }

  const sendPrompt = async (promptText: string, forceNormalMode = false) => {
    const trimmed = promptText.trim()
    if (!trimmed || !activeThread || isStreaming) return

    const targetThreadId = activeThread.id
    const now = new Date().toISOString()

    const userMsg: ChatMessageModel = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: now,
    }
    const assistantId = `a-${Date.now() + 1}`
    const assistantMsg: ChatMessageModel = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: now,
      isStreaming: true,
    }

    setThreads((prev) =>
      prev.map((thread) => {
        if (thread.id !== targetThreadId) return thread
        const shouldRename =
          thread.title === 'New Conversation' &&
          !thread.messages.some((m) => m.role === 'user')
        return {
          ...thread,
          title: shouldRename
            ? trimmed.slice(0, 32) + (trimmed.length > 32 ? '…' : '')
            : thread.title,
          updatedAt: now,
          messages: [...thread.messages, userMsg, assistantMsg],
        }
      }),
    )

    setInput('')
    setIsStreaming(true)

    const controller = new AbortController()
    abortRef.current = controller

    const shouldTrigger429 = simulate429 && !forceNormalMode

    try {
      await streamChatReply(trimmed, {
        signal: controller.signal,
        simulateRateLimit: shouldTrigger429,
        callbacks: {
          onToken: (token) => {
            setThreads((prev) =>
              prev.map((thread) =>
                thread.id === targetThreadId
                  ? {
                      ...thread,
                      messages: thread.messages.map((m) =>
                        m.id === assistantId
                          ? { ...m, content: m.content + token }
                          : m,
                      ),
                    }
                  : thread,
              ),
            )
          },
          onCitations: (citations) => {
            setThreads((prev) =>
              prev.map((thread) =>
                thread.id === targetThreadId
                  ? {
                      ...thread,
                      messages: thread.messages.map((m) =>
                        m.id === assistantId ? { ...m, citations } : m,
                      ),
                    }
                  : thread,
              ),
            )
          },
          onComplete: () => {
            setThreads((prev) =>
              prev.map((thread) =>
                thread.id === targetThreadId
                  ? {
                      ...thread,
                      messages: thread.messages.map((m) =>
                        m.id === assistantId ? { ...m, isStreaming: false } : m,
                      ),
                    }
                  : thread,
              ),
            )
            setIsStreaming(false)
          },
          onError: (code, message) => {
            setThreads((prev) =>
              prev.map((thread) =>
                thread.id === targetThreadId
                  ? {
                      ...thread,
                      messages: thread.messages.map((m) =>
                        m.id === assistantId
                          ? {
                              ...m,
                              isStreaming: false,
                              error: { code, message, retryPrompt: trimmed },
                            }
                          : m,
                      ),
                    }
                  : thread,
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

  const handleRetry = (prompt: string) => {
    setSimulate429(false)
    void sendPrompt(prompt, true)
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-7xl overflow-hidden px-0 sm:px-4 sm:py-6 lg:px-8">
      <div className="relative flex w-full overflow-hidden border-slate-200 bg-white sm:rounded-2xl sm:border sm:shadow-xl sm:shadow-slate-900/5 dark:border-slate-800/90 dark:bg-[#0f172a] dark:shadow-black/40">
        {/* Left Thread Sidebar */}
        <aside
          className={`${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } absolute inset-y-0 left-0 z-20 flex w-72 shrink-0 flex-col border-r border-slate-200 bg-slate-50 transition-transform duration-200 lg:static lg:translate-x-0 dark:border-slate-800 dark:bg-[#111827]`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Conversations
            </h2>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close threads sidebar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3">
            <button
              type="button"
              onClick={createNewThread}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-500 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-500/20 transition-colors hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              <span>New Thread</span>
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
            {threads.map((thread) => {
              const isActive = thread.id === activeThread?.id
              return (
                <div
                  key={thread.id}
                  className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                    isActive
                      ? 'border-orange-500/30 bg-orange-500/12 text-orange-600 dark:text-orange-400'
                      : 'border-transparent text-slate-700 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveThreadId(thread.id)
                      setSidebarOpen(false)
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                  >
                    <MessageSquare className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="truncate text-xs font-medium">{thread.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteThread(thread.id)}
                    aria-label={`Delete ${thread.title}`}
                    className="cursor-pointer rounded-md p-1 text-slate-400 opacity-0 transition-opacity hover:bg-rose-500/15 hover:text-rose-500 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        </aside>

        {/* Mobile backdrop */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Dismiss sidebar"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 z-10 bg-black/40 lg:hidden"
          />
        )}

        {/* Main Chat Area */}
        <section className="flex min-w-0 flex-1 flex-col">
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open threads sidebar"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden dark:border-slate-700 dark:text-slate-300"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeThread?.title ?? 'AI Showroom Chat'}
                </h1>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <Sparkles className="h-3 w-3 text-orange-500" />
                  Streaming LLM + RAG Citations
                </p>
              </div>
            </div>

            {/* 429 Rate Limit Demo Toggle */}
            <button
              type="button"
              onClick={() => setSimulate429((prev) => !prev)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                simulate429
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'border-slate-300 bg-slate-100 text-slate-600 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{simulate429 ? '429 Mode: ON' : 'Test 429 Error'}</span>
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/70 p-4 sm:p-6 dark:bg-[#0b1120]/70">
            {activeThread?.messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                onRetry={handleRetry}
              />
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Pills */}
          <div className="flex flex-wrap gap-2 border-t border-slate-200 bg-white px-4 pt-3 sm:px-6 dark:border-slate-800 dark:bg-[#111827]">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isStreaming}
                onClick={() => void sendPrompt(prompt)}
                className="cursor-pointer rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-orange-500/50 hover:text-orange-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#0f172a] dark:text-slate-300 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-3 bg-white p-4 sm:px-6 dark:bg-[#111827]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about availability, pricing, range, or compare models…"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1120] dark:text-white dark:placeholder:text-slate-500"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={stopGenerating}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-rose-500/25 transition-colors hover:bg-rose-600"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">Stop Generating</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-orange-500/25 transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}
