const root = self.registration.scope
const page = new URL('index.html', root).href
const key = 'rally-v7-' + root

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(key)
  await cache.add(new Request(page, {cache:'reload'}))
  await self.skipWaiting()
})()))

self.addEventListener('activate', e =>
  e.waitUntil(self.clients.claim())
)

self.addEventListener('fetch', e => {
  const req = e.request
  const url = new URL(req.url)
  url.search = url.hash = ''

  if (req.mode !== 'navigate' ||
      ![root,page].includes(url.href)) return

  e.respondWith((async () => {
    const cache = await caches.open(key)
    const saved = await cache.match(page)
    const ctrl = new AbortController()
    const timer = saved &&
      setTimeout(() => ctrl.abort(), 3500)

    try {
      const res = await fetch(req, {
        cache:'no-store',
        signal:ctrl.signal
      })

      if (!res.ok || res.redirected ||
          !res.headers.get('content-type')?.includes('text/html'))
        return saved || res

      await cache.put(page, res.clone()).catch(() => {})
      return res

    } catch (err) {
      if (saved) return saved
      throw err

    } finally {
      clearTimeout(timer)
    }
  })())
})
