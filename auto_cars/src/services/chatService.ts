import type { RagCitation, StreamCallbacks } from '../types'
import { API_BASE_URL, delay, TOKEN_STORAGE_KEY, USE_LIVE_API } from './api'
import { FLEET_CARS } from './carService'

interface RagReplyPlan {
  text: string
  citations: RagCitation[]
}

function buildRagPlan(prompt: string): RagReplyPlan {
  const q = prompt.toLowerCase()

  if (q.includes('electric') || q.includes('ev') || q.includes('taycan') || q.includes('tesla')) {
    return {
      text:
        'We currently have two flagship electric vehicles ready for immediate pickup:\n\n' +
        '1. **Tesla Model 3 Long Range ($95/day)** — Up to 629 km WLTP range, Autopilot suite, and exceptional everyday value.\n' +
        '2. **Porsche Taycan 4S ($185/day)** — 536 hp dual-motor AWD with 800V ultra-fast charging and our highest driver satisfaction rating (4.9★).\n\n' +
        'Both can be booked directly from their detail pages using the sticky price calculator.',
      citations: [
        {
          carId: 'tesla-model-3-lr',
          title: 'Tesla Model 3 Long Range',
          snippet: '$95/day · 629 km WLTP · Available',
          score: 0.96,
        },
        {
          carId: 'porsche-taycan-4s',
          title: 'Porsche Taycan 4S',
          snippet: '$185/day · 536 hp AWD · Available',
          score: 0.93,
        },
      ],
    }
  }

  if (q.includes('budget') || q.includes('cheap') || q.includes('under 100') || q.includes('affordable') || q.includes('price')) {
    return {
      text:
        'For the best value under **$100/day**, I pulled our three most cost-effective available options from the fleet index:\n\n' +
        '• **Audi A3 Sportback ($68/day)** — Ultra-efficient diesel automatic (4.4 L/100 km), perfect for city errands.\n' +
        '• **Volkswagen Golf GTI ($78/day)** — Crisp 6-speed manual hot hatch if you want spirited driving on a budget.\n' +
        '• **Tesla Model 3 Long Range ($95/day)** — Zero tailpipe emissions and lowest energy cost per kilometer.\n\n' +
        'Click any source badge below to inspect full specs and estimate total trip cost.',
      citations: [
        {
          carId: 'audi-a3-sportback',
          title: 'Audi A3 Sportback',
          snippet: '$68/day · Diesel · 4.4 L/100 km',
          score: 0.95,
        },
        {
          carId: 'volkswagen-golf-gti',
          title: 'Volkswagen Golf GTI',
          snippet: '$78/day · Manual · 245 hp',
          score: 0.91,
        },
        {
          carId: 'tesla-model-3-lr',
          title: 'Tesla Model 3 Long Range',
          snippet: '$95/day · Electric · 629 km',
          score: 0.89,
        },
      ],
    }
  }

  if (q.includes('suv') || q.includes('bmw') || q.includes('family') || q.includes('luxury') || q.includes('mercedes')) {
    return {
      text:
        'For executive comfort and long-distance refinement, here is what our RAG catalog index recommends:\n\n' +
        '• **Mercedes-Benz C-Class AMG Line ($120/day)** — Available today. Mild-hybrid smoothness with 360° parking and MBUX navigation.\n' +
        '• **BMW X5 xDrive40i ($155/day)** — Currently **Rented**, so consider booking the C-Class or Taycan 4S if you need pickup today.\n\n' +
        'Tip: Open any cited vehicle to check live availability status and specs.',
      citations: [
        {
          carId: 'mercedes-c-class-amg',
          title: 'Mercedes-Benz C-Class AMG Line',
          snippet: '$120/day · Hybrid · Available',
          score: 0.94,
        },
        {
          carId: 'bmw-x5-xdrive40i',
          title: 'BMW X5 xDrive40i',
          snippet: '$155/day · Luxury SUV · Rented',
          score: 0.88,
        },
      ],
    }
  }

  const availableCount = FLEET_CARS.filter((c) => c.status === 'Available').length
  return {
    text:
      `Based on our live Auto Cars showroom index, **${availableCount} of ${FLEET_CARS.length} vehicles** are currently available for pickup across Casablanca, Rabat, Tangier, and Marrakech.\n\n` +
      'Top matches across categories right now include the **Porsche Taycan 4S** (Electric Luxury, $185/day), **Mercedes-Benz C-Class AMG Line** (Executive Hybrid, $120/day), and **Tesla Model 3 Long Range** (Electric Sedan, $95/day). Ask me about your budget, trip distance, or preferred transmission to narrow it down!',
    citations: [
      {
        carId: 'porsche-taycan-4s',
        title: 'Porsche Taycan 4S',
        snippet: '$185/day · Electric Luxury · 4.9★',
        score: 0.91,
      },
      {
        carId: 'mercedes-c-class-amg',
        title: 'Mercedes-Benz C-Class AMG Line',
        snippet: '$120/day · Executive Sedan · 4.8★',
        score: 0.89,
      },
    ],
  }
}

export async function streamChatReply(
  prompt: string,
  options: {
    signal: AbortSignal
    simulateRateLimit?: boolean
    callbacks: StreamCallbacks
  },
): Promise<void> {
  const { signal, simulateRateLimit = false, callbacks } = options

  if (simulateRateLimit) {
    await delay(320, signal)
    callbacks.onError?.(
      429,
      'Rate limit exceeded (429): Too many AI requests in a short window. Please wait a moment and click Retry.',
    )
    return
  }

  if (USE_LIVE_API) {
    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY)
      const response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ prompt }),
        signal,
      })

      if (response.status === 429) {
        callbacks.onError?.(
          429,
          'Rate limit exceeded (429): Please pause briefly before sending another message.',
        )
        return
      }

      if (response.ok && response.body) {
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          callbacks.onToken(chunk)
        }
        callbacks.onComplete?.()
        return
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      // Gracefully fall through to demo RAG streaming when backend is offline
    }
  }

  const plan = buildRagPlan(prompt)
  const words = plan.text.split(/(\s+)/)

  await delay(220, signal)
  for (const token of words) {
    if (signal.aborted) {
      return
    }
    callbacks.onToken(token)
    await delay(token.trim().length === 0 ? 10 : 28, signal)
  }

  if (!signal.aborted) {
    callbacks.onCitations?.(plan.citations)
    callbacks.onComplete?.()
  }
}
