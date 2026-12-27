const CACHE = 'cinelog-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

// "Réseau d'abord" : on demande au serveur, et si on est hors ligne on lit le cache
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return

  event.respondWith(
    fetch(event.request)
      .then((reponse) => {
        if (reponse.ok) {
          const copie = reponse.clone()
          caches.open(CACHE).then((cache) => cache.put(event.request, copie))
        }
        return reponse
      })
      .catch(async () => (await caches.match(event.request)) ?? Response.error())
  )
})
