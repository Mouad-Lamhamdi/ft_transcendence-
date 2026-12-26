import { Button } from '../components/ui/Button'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowLeft,
  CircleAlert,
  Bot,
  MessageSquarePlus,
  Mic,
  MicOff,
  Send,
  Square,
  User,
} from 'lucide-react'
import {
  streamAssistantReply,
  type AssistantTurn,
} from '../services/assistantService'

interface VoiceRecognitionAlternative {
  transcript: string
}

interface VoiceRecognitionResult {
  length: number
  [index: number]: VoiceRecognitionAlternative
}

interface VoiceRecognitionEvent extends Event {
  results: ArrayLike<VoiceRecognitionResult>
}

interface VoiceRecognitionErrorEvent extends Event {
  error: string
}

interface VoiceRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: VoiceRecognitionEvent) => void) | null
  onerror: ((event: VoiceRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

interface VoiceRecognitionConstructor {
  new (): VoiceRecognition
}

declare global {
  interface Window {
    SpeechRecognition?: VoiceRecognitionConstructor
    webkitSpeechRecognition?: VoiceRecognitionConstructor
  }
}

interface Message extends AssistantTurn {
  id: string
  error?: string
}

const SUGGESTED_PROMPTS = [
  'Help me plan a weekend trip',
  'Explain a topic in simple terms',
  'Give me ideas for a new project',
]

function createMessage(role: Message['role'], content: string): Message {
  return { id: `${role}-${Date.now()}-${Math.random()}`, role, content }
}

export function GeneralAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isRequestingMic, setIsRequestingMic] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const recognitionRef = useRef<VoiceRecognition | null>(null)
  const speechBaseRef = useRef('')
  const endRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      recognitionRef.current?.abort()
    }
  }, [])

  const stopListening = () => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setIsListening(false)
  }

  const toggleListening = async () => {
    if (isListening) {
      stopListening()
      return
    }
    if (isRequestingMic) return

    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceError('Voice input is not supported in this browser. Try Chrome or Edge.')
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError(
        'Microphone access is unavailable. Open this page over HTTPS (or localhost) and check your browser settings.',
      )
      return
    }

    setVoiceError(null)
    setIsRequestingMic(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
    } catch (permissionError) {
      const errorName =
        permissionError instanceof Error ? permissionError.name : ''
      if (errorName === 'NotAllowedError' || errorName === 'SecurityError') {
        setVoiceError(
          'Microphone access was denied. Allow microphone access for this site in your browser’s address bar or site settings, then try again.',
        )
      } else if (
        errorName === 'NotFoundError' ||
        errorName === 'DevicesNotFoundError'
      ) {
        setVoiceError(
          'No microphone was found. Connect or enable a microphone, then try again.',
        )
      } else if (
        errorName === 'NotReadableError' ||
        errorName === 'TrackStartError'
      ) {
        setVoiceError(
          'Your microphone is unavailable or being used by another app. Check the device and try again.',
        )
      } else {
        setVoiceError(
          'Could not access your microphone. Check your browser permissions and make sure the device is connected.',
        )
      }
      return
    } finally {
      setIsRequestingMic(false)
    }

    speechBaseRef.current = input.trim()

    const recognition = new Recognition()
    recognition.lang = navigator.language || 'en-US'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = (event) => {
      const transcript = Array.from(
        { length: event.results.length },
        (_, index) => event.results[index][0]?.transcript ?? '',
      ).join('')
      const base = speechBaseRef.current
      setInput(base && transcript ? `${base} ${transcript}` : base || transcript)
    }
    recognition.onerror = (event) => {
      if (event.error === 'aborted') return
      const messages: Record<string, string> = {
        'not-allowed':
          'Microphone access was blocked. Allow it in your browser’s site settings, then reload the page.',
        'service-not-allowed':
          'The browser blocked its speech recognition service. Check your browser settings.',
        'no-speech': 'No speech was detected. Try speaking again.',
        'audio-capture':
          'No microphone was detected. Connect or enable a microphone, then try again.',
        network:
          'The browser’s speech recognition service could not be reached. Check your internet connection or try another browser.',
        'language-not-supported':
          'Speech recognition does not support your browser’s current language.',
      }
      const message =
        messages[event.error] ??
        `Voice input failed (${event.error}). Check your microphone and browser settings, then try again.`
      setVoiceError(message)
      setIsListening(false)
      recognitionRef.current = null
    }
    recognition.onend = () => {
      setIsListening(false)
      recognitionRef.current = null
    }

    try {
      recognition.start()
      recognitionRef.current = recognition
      setIsListening(true)
    } catch (startError) {
      setVoiceError(
        startError instanceof Error
          ? `Could not start voice input: ${startError.message}`
          : 'Could not start voice input. Check your microphone permissions and try again.',
      )
    }
  }

  const stopGenerating = () => {
    abortRef.current?.abort()
    abortRef.current = null
    setIsStreaming(false)
  }

  const startNewChat = () => {
    stopGenerating()
    stopListening()
    setMessages([])
    setError(null)
    setVoiceError(null)
    setInput('')
    inputRef.current?.focus()
  }

  const sendPrompt = async (prompt: string) => {
    const content = prompt.trim()
    if (!content || isStreaming || isListening) return

    const userMessage = createMessage('user', content)
    const assistantMessage = createMessage('assistant', '')
    const conversation: AssistantTurn[] = [...messages, userMessage]
      .filter((message) => message.content.trim())
      .map(({ role, content: messageContent }) => ({
        role,
        content: messageContent,
      }))

    setMessages((previous) => [...previous, userMessage, assistantMessage])
    setInput('')
    setError(null)
    setVoiceError(null)
    setIsStreaming(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamAssistantReply(conversation, {
        signal: controller.signal,
        onToken: (token) => {
          setMessages((previous) =>
            previous.map((message) =>
              message.id === assistantMessage.id
                ? { ...message, content: message.content + token }
                : message,
            ),
          )
        },
      })
    } catch (requestError) {
      if (!controller.signal.aborted) {
        const message =
          requestError instanceof Error
            ? requestError.message
            : 'Could not reach the assistant. Please try again.'
        setError(message)
        setMessages((previous) =>
          previous.map((item) =>
            item.id === assistantMessage.id ? { ...item, error: message } : item,
          ),
        )
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setIsStreaming(false)
      }
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void sendPrompt(input)
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 sm:px-8 dark:border-slate-800">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 transition-colors hover:text-orange-600 dark:text-slate-200 dark:hover:text-orange-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Auto Cars
        </Link>
        <Button
          type="button"
          onClick={startNewChat}
          disabled={isStreaming}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-orange-500/50 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:text-orange-400"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New chat
        </Button>
      </header>

      <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4">
        <div className="flex-1 space-y-6 py-8 sm:py-12">
          {messages.length === 0 ? (
            <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/12 text-orange-500">
                <Bot className="h-6 w-6" />
              </span>
              <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
                What can I help you with?
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Ask a question, explore an idea, or get help with a task.
              </p>
              <div className="mt-7 flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    onClick={() => void sendPrompt(prompt)}
                    disabled={isStreaming}
                    className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 transition-colors hover:border-orange-500/50 hover:text-orange-600 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300 dark:hover:text-orange-400"
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <article
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    message.role === 'user'
                      ? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200'
                      : 'bg-orange-500/15 text-orange-500'
                  }`}
                >
                  {message.role === 'user' ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </span>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'bg-orange-500 text-white'
                      : 'bg-white text-slate-700 shadow-sm dark:bg-[#111827] dark:text-slate-200'
                  }`}
                >
                  {message.content ||
                    (message.error ? 'The response could not be completed.' : null) ||
                    (message.role === 'assistant' && isStreaming ? 'Thinking…' : null)}
                  {message.error && (
                    <p className="mt-2 border-t border-rose-500/20 pt-2 text-xs text-rose-600 dark:text-rose-300">
                      {message.error}
                    </p>
                  )}
                </div>
              </article>
            ))
          )}
          {error && (
            <p role="status" className="text-center text-xs text-slate-500 dark:text-slate-400">
              Check that the assistant backend is running, then try again.
            </p>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="sticky bottom-0 bg-[#f8fafc] pb-5 pt-3 dark:bg-[#0b1120]">
          <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm focus-within:border-orange-500/70 dark:border-slate-700 dark:bg-[#111827]">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void sendPrompt(input)
                }
              }}
              rows={1}
              aria-label="Message the assistant"
              placeholder="Message the assistant"
              readOnly={isListening}
              className="max-h-40 min-h-11 flex-1 resize-y bg-transparent px-3 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
            />
            <Button
              type="button"
              onClick={() => void toggleListening()}
              disabled={isStreaming || isRequestingMic}
              aria-label={
                isRequestingMic
                  ? 'Requesting microphone access'
                  : isListening
                    ? 'Stop voice input'
                    : 'Start voice input'
              }
              aria-pressed={isListening}
              title={
                isRequestingMic
                  ? 'Requesting microphone access'
                  : isListening
                    ? 'Stop voice input'
                    : 'Start voice input'
              }
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                isListening
                  ? 'animate-pulse bg-rose-500 text-white hover:bg-rose-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>
            {isStreaming ? (
              <Button
                type="button"
                onClick={stopGenerating}
                aria-label="Stop generating"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white transition-colors hover:bg-rose-600"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={!input.trim() || isListening}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
          {isRequestingMic && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400"
            >
              Waiting for microphone permission…
            </p>
          )}
          {isListening && !voiceError && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 text-center text-xs text-orange-600 dark:text-orange-400"
            >
              Listening… Speak now; your words will appear above.
            </p>
          )}
          {voiceError && (
            <div
              role="alert"
              aria-live="assertive"
              className="mt-3 flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-left text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Voice input couldn’t start</p>
                <p className="mt-1 leading-relaxed">{voiceError}</p>
              </div>
            </div>
          )}
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Enter to send · Shift+Enter for a new line
          </p>
        </form>
      </section>
    </main>
  )
}
