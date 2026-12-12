// Le pagine principali restano sul telefono per quando manca la rete; con la rete si apre sempre la versione nuova. Versione v=mxk9fc2p.
const VERSIONE = 'v=mxk9fc2p', CACHE = 'as-' + VERSIONE, FOTO = 'as-foto-be9bedcf54e8';
const PAGINE = ["index.html","sopracciglia.html","labbra.html","sposa.html","domande.html","contatti.html","guide.html","offline.html","guida-guarigione.html","guida-guarigione-labbra.html","guida-ritocco.html"], FONT = ["font/ridotto-bodoni-400.woff2?2d357b7d6c1b","font/ridotto-grotesk-400.woff2?f65f8ab607b0","font/ridotto-grotesk-500.woff2?0948e80bfabf"];
// una pagina alla volta: se una manca, le altre restano salvate (addAll è tutto o niente)
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => Promise.all([...PAGINE, ...FONT].map((p) => c.add(p).catch(() => {}))))); });
// a ogni versione si cancellano le memorie vecchie di questo sito (pagine e foto); quelle di altri siti sullo stesso indirizzo restano
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('as-') && k !== CACHE && k !== FOTO) await caches.delete(k); await self.clients.claim(); })()));
const chiave = (u) => (u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = new URL(q.url); if (u.origin !== location.origin) return;
  if (q.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), k = chiave(u);
      // 5/12 (Giuseppe vedeva la versione vecchia dopo ogni pubblicazione): prima la rete, senza la cache del browser;
      // la copia salvata solo se la rete manca o tarda più di 3 secondi.
      const salvata = await c.match(k, { ignoreSearch: true });
      const rete = fetch(u.href, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => { if (r.ok && r.type === 'basic') c.put(k, r.clone()); return r; });
      if (salvata) {
        e.waitUntil(rete.catch(() => {}));
        const tardi = new Promise((ok) => setTimeout(() => ok(salvata), 3000));
        return Promise.race([rete.then((r) => (r.ok ? r : salvata), () => salvata), tardi]);
      }
      // senza rete e pagina mai aperta: la pagina «Sei senza rete» con le guide che restano sul telefono
      return rete.catch(async () => (await c.match('offline.html')) || Response.error());
    })());
  } else if (FONT.some((f) => new URL(f, self.registration.scope).href === u.href)) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(q)) || fetch(q)));
  } else if (u.pathname.includes('/img/')) {
    e.respondWith(caches.open(FOTO).then(async (c) => (await c.match(q)) || fetch(q).then((r) => { if (r.ok) c.put(q, r.clone()); return r; })));
  }
});
