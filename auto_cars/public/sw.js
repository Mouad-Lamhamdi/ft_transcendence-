const CACHE_NAME = 'auto-cars-shell-v2'
const APP_SHELL = ['/', '/manifest.webmanifest', '/pwa-icon.svg']

// The names of the script and style files change with each build, so we read
// them from the page. With them, the app opens offline after only one visit.
async function saveApp() {
  const cache = await caches.open(CACHE_NAME)
  const page = await fetch('/', { cache: 'no-store' })
  const html = await page.text()
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1])
  await cache.addAll([...APP_SHELL, ...files])
}

self.addEventListener('install', (event) => {
  event.waitUntil(saveApp().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('auto-cars-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // These pages are not part of the app: never save them as the offline page.
  if (['/status', '/health'].includes(url.pathname)) return
  if (url.pathname.startsWith('/grafana')) return
  if (request.mode === 'navigate' && url.pathname.startsWith('/car-photos/')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
          }
          return response
        })
        .catch(() => caches.match('/')),
    )
    return
  }

  if (!['script', 'style', 'font', 'image'].includes(request.destination)) return

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
