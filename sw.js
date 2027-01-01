/* BibiVerse: guarda o jogo no aparelho para ele abrir sem internet.
   Com internet, busca primeiro a versão nova (com limite de espera); sem internet, usa a cópia guardada. */
const CACHE = 'bibiverse-v5.4.0';
const SHELL = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const cached = () => caches.match(request, { ignoreSearch: true }).then((hit) => hit || (request.mode === 'navigate' ? caches.match('./') : undefined));
  const network = fetch(request).then((response) => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((cache) => cache.put(request, copy)); }
    return response;
  });
  // Rede lenta: depois de 4 s entrega a cópia guardada (se houver) e deixa a nova chegando para a próxima abertura.
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000)).then(cached);
  event.respondWith(Promise.race([network.catch(cached), timeout.then((hit) => hit || network)]).then((response) => response || network));
});
