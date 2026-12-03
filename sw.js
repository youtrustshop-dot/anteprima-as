// Le pagine principali restano sul telefono: si aprono subito e intanto si aggiornano. Versione v=mx84v7zq.
const VERSIONE = 'v=mx84v7zq', CACHE = 'as-' + VERSIONE, FOTO = 'as-foto';
const PAGINE = ["./","index.html","sopracciglia.html","labbra.html","sposa.html","domande.html","contatti.html","guide.html","offline.html","guida-guarigione.html","guida-guarigione-labbra.html","guida-ritocco.html"];
// una pagina alla volta: se una manca, le altre restano salvate (addAll è tutto o niente)
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PAGINE.map((p) => c.add(p).catch(() => {}))))); });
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
      // senza rete e pagina mai aperta: la pagina «Sei senza rete» con le guide che restano sul telefono
      return rete.catch(async () => (await c.match('offline.html')) || Response.error());
    })());
  } else if (u.pathname.includes('/img/')) {
    e.respondWith(caches.open(FOTO).then(async (c) => (await c.match(q)) || fetch(q).then((r) => { if (r.ok) c.put(q, r.clone()); return r; })));
  }
});
