// Le pagine principali restano sul telefono: si aprono subito e intanto si aggiornano. Versione v=mx7c5wr2.
const VERSIONE = 'v=mx7c5wr2', CACHE = 'as-' + VERSIONE, FOTO = 'as-foto';
const PAGINE = ["./","index.html","sopracciglia.html","labbra.html","sposa.html","domande.html","contatti.html","guide.html"];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PAGINE)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== CACHE && k !== FOTO) await caches.delete(k); await self.clients.claim(); })()));
const chiave = (u) => (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = new URL(q.url); if (u.origin !== location.origin) return;
  if (q.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), k = chiave(u);
      const salvata = await c.match(k, { ignoreSearch: true });
      const rete = fetch(q).then((r) => { if (r.ok && r.type === 'basic') c.put(k, r.clone()); return r; });
      if (salvata) { e.waitUntil(rete.catch(() => {})); return salvata; }
      return rete;
    })());
  } else if (u.pathname.includes('/img/')) {
    e.respondWith(caches.open(FOTO).then(async (c) => (await c.match(q)) || fetch(q).then((r) => { if (r.ok) c.put(q, r.clone()); return r; })));
  }
});
