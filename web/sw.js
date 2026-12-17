// Service worker simples: guarda as telas para abrir rápido.
// Dados (Supabase) sempre vêm da rede.
const CACHE = 'comanda-v15';
const ARQUIVOS = [
  'index.html', 'garcom.html', 'bar.html', 'admin.html', 'relatorios.html', 'historico.html', 'painel.html', 'cardapio.html',
  'css/style.css', 'css/cardapio.css', 'js/core.js', 'js/config.js', 'js/login.js', 'js/garcom.js',
  'js/bar.js', 'js/admin.js', 'js/relatorios.js', 'js/historico.js', 'js/painel.js', 'js/cardapio.js', 'js/marujo.js', 'icon.svg', 'manifest.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// rede primeiro, cache se cair
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); return r; })
      .catch(() => caches.match(e.request)),
  );
});
