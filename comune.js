// Comportamenti comuni a tutte le pagine. Ogni parte controlla che i suoi elementi esistano.
// Revisione del 3/12 e rifiniture del 4/12: tre sole entrate senza doppio caricamento, menu e domande che si aprono morbidi,
// zoom con frecce a metà, scorrimento animato, pizzico stabile e pagina ferma sotto, cerchio WhatsApp con il messaggio della sezione.
(async () => {
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const radice = document.documentElement;
  // Memoria sul telefono (sw.js): prima la rete, memoria per le visite senza rete.
  // Niente ricarica automatica quando arriva una pubblicazione nuova (3/12 sera): ricaricando, il titolo saliva due volte.
  // La versione nuova si vede dalla pagina dopo.
  // Memoria spenta (SW=spento, docs/SERVICE_WORKER.md): niente registrazione; si toglie quella di questo sito
  // (solo se lo scope è proprio questa cartella: sull'indirizzo dell'anteprima vivono altri siti) e le sue memorie.
  if (typeof SW_SPENTO === 'boolean' && SW_SPENTO) {
    const qui = new URL('./', location.href).href;
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration('./').then((r) => r && r.scope === qui && r.unregister()).catch(() => {});
    // di nuovo a pagina caricata: finché la pagina aperta resta sotto il sw.js vecchio, le foto possono riscrivere la memoria
    const pulisci = () => typeof caches !== 'undefined' && caches.keys().then((k) => k.forEach((n) => n.startsWith('as-') && caches.delete(n))).catch(() => {});
    pulisci();
    addEventListener('load', () => setTimeout(pulisci, 1500), { once: true });
  } else if ('serviceWorker' in navigator && isSecureContext && location.protocol !== 'file:' && !(navigator.connection && navigator.connection.saveData)) {
    addEventListener('load', () => setTimeout(() => {
      const registra = () => navigator.serviceWorker.register('sw.js').catch(() => {});
      if ('requestIdleCallback' in window) requestIdleCallback(registra, { timeout: 1500 });
      else registra();
    }, 1200), { once: true });
  }

  const aspetta = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const carattere = (f) => document.fonts?.load(f).catch(() => {});
  const bodoni = carattere('400 1em "Bodoni Moda"');
  const caratteri = Promise.all([bodoni, carattere('400 1em "Host Grotesk"'), carattere('500 1em "Host Grotesk"')]);

  // Terser elimina i comportamenti assenti nella pagina generata. Il sorgente
  // autonomo riconosce la stessa pagina dal markup.
  if (typeof PAGINA_LINK === 'boolean' ? PAGINA_LINK : document.body.classList.contains('pagina-link')) {
    Promise.race([caratteri, aspetta(2500)]).then(() => {
      radice.classList.add('pronto', 'caratteri');
      radice.classList.remove('prepara');
    });
    return;
  }
  const numero = document.body.dataset.wa;
  const linkWa = (t) => 'https://wa.me/' + numero + '?text=' + encodeURIComponent(t).replace(/'/g, '%27');
  const curva = 'cubic-bezier(.2,.7,.1,1)';
  const anima = (el, k, o) => (ridotto || !el.animate ? { finished: Promise.resolve() } : el.animate(k, { easing: curva, fill: 'none', ...o }));

  // Menu del telefono: si apre e si chiude con una tendina morbida, le voci salgono una dopo l'altra
  // sezioni a scadenza (buono regalo di Natale): dopo la data indicata spariscono anche da una pagina vecchia
  $$('[data-fino]').forEach((el) => { if (new Date() > new Date(el.dataset.fino + 'T23:59:59')) el.remove(); });
  const menu = $('#menu'), nav = $('#nav');
  if (menu && nav) {
    $$('a', nav).forEach((a, i) => a.style.setProperty('--i', i));
    const velo = document.createElement('div'); velo.className = 'velo-menu'; document.body.appendChild(velo);
    const en = document.documentElement.lang === 'en';
    const chiudi = () => { nav.classList.remove('aperta'); $$('.premuta', nav).forEach((x) => x.classList.remove('premuta')); velo.classList.remove('su'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = 'Menu'; };
    menu.addEventListener('click', () => { const a = !nav.classList.contains('aperta'); nav.classList.toggle('aperta', a); velo.classList.toggle('su', a); menu.setAttribute('aria-expanded', String(a)); menu.textContent = a ? (en ? 'Close' : 'Chiudi') : 'Menu'; });
    velo.addEventListener('click', chiudi);
    // Voce verso un'altra pagina (3/12 notte, due video di Giuseppe): sotto la voce toccata si disegna piano una linea e poi la
    // pagina cambia; nel cambio il pannello del menu sale come un sipario mentre entra la pagina nuova (CSS «testata-su»).
    // Prima le voci sfumavano sul titolo nuovo, e poi il pannello restava bianco e vuoto per un attimo.
    $$('a', nav).forEach((a) => a.addEventListener('click', (e) => {
      if (new URL(a.href, location.href).pathname === location.pathname) { chiudi(); return; }
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || ridotto) return;
      e.preventDefault(); a.classList.add('premuta');
      setTimeout(() => { location.href = a.href; }, 420); // la linea sotto la voce finisce di disegnarsi, poi il sipario
    }));
    // tastiera: se il focus esce dalla testata a menu aperto, il menu si chiude (non resta aperto sopra una pagina coperta)
    const testa = menu.closest('header');
    testa?.addEventListener('focusout', (e) => { if (nav.classList.contains('aperta') && e.relatedTarget && !testa.contains(e.relatedTarget)) chiudi(); });
    // su iPhone lo stato «premuto» (:active) si vede solo se la pagina ascolta i tocchi
    document.addEventListener('touchstart', () => {}, { passive: true });
    // tornando indietro, la pagina ripresa dalla memoria del browser non deve avere il menu ancora aperto
    addEventListener('pageshow', (e) => { if (!e.persisted || !nav.classList.contains('aperta')) return; const r = document.documentElement; r.classList.add('subito'); chiudi(); requestAnimationFrame(() => requestAnimationFrame(() => r.classList.remove('subito'))); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('aperta')) { chiudi(); menu.focus(); } });
    document.addEventListener('click', (e) => { if (nav.classList.contains('aperta') && !e.target.closest('header')) chiudi(); });
  }

  // Alla prima visita il menu è già utilizzabile. Lascia terminare il parsing e
  // dà al browser una prima occasione di disegnare prima di preparare le entrate.
  if (!radice.classList.contains('arrivo')) {
    if (globalThis.scheduler?.yield) await scheduler.yield();
    else await aspetta(0);
  }
  // Titoli che salgono parola per parola da una maschera: il testo intero resta leggibile dai lettori di schermo
  $$('[data-parole]').forEach((h) => { h.dataset.entra = 'parole'; });

  // Le altre due entrate: testi che salgono di poco, foto che si scoprono dal basso
  const segna = (sel, tipo) => {
    const indici = new Map();
    for (const el of $$(sel)) {
      const indice = indici.get(el.parentElement) || 0;
      indici.set(el.parentElement, indice + 1);
      if (el.dataset.entra || el.hidden || el.matches('.da-confermare')) continue;
      el.dataset.entra = tipo;
      el.style.setProperty('--i', indice);
    }
  };
  segna('.pd, .coppia, .griglia figure, .servizio-foto, .chi .lei, .collage img, .striscia figure, .studio-grande, .montaggio, .dove-foto, .contatto .lei', 'foto');
  segna('main .testa > p, main .due-col .testa > p, .voce, .servizio > h3, .servizio > p, .servizio > .link, .domanda, .impegni li, .misure li, main .azioni, .pd-nota, .citazione, .dove-righe > :not(h2), .contatto-testo > :not(h1), .contatto-racconto > *, .preventivo-wa > *', 'testo');

  const gruppi = new Map();
  const fisso = $('#wa-fisso');
  const primo = $('main .bottone[data-wa]');
  $$('[data-entra]').forEach((el) => {
    const bersaglio = el.closest('.confronti, .coppie, .griglia, .servizi, .collage, .striscia, .lista, .domande, .impegni, .misure') || el;
    if (!gruppi.has(bersaglio)) gruppi.set(bersaglio, []);
    gruppi.get(bersaglio).push(el);
  });
  // Una foto che entra scorrendo si scopre quando è pronta (al massimo 450 ms di attesa): prima si scopriva il riquadro
  // vuoto e la foto compariva dopo (Giuseppe, 3/12 notte, sposa e contatti).
  let primoControllo = !radice.classList.contains('arrivo');
  const io = new IntersectionObserver((voci) => {
    for (const voce of voci) {
      if (!voce.isIntersecting) continue;
      const elementi = gruppi.get(voce.target);
      io.unobserve(voce.target);
      const mostra = () => elementi.forEach((el) => el.classList.add('visto'));
      if (primoControllo) mostra();
      else pronte(elementi).then(mostra);
    }
    primoControllo = false;
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });

  // Le entrate attendono i caratteri per evitare che un titolo si muova due volte.
  const pronte = (els) => {
    const foto = els.flatMap((el) => (el.tagName === 'IMG' ? [el] : [...el.querySelectorAll('img')]));
    if (!foto.length) return Promise.resolve();
    return Promise.race([Promise.all(foto.map((i) => { if (i.loading === 'lazy') i.loading = 'eager'; return i.decode ? i.decode().catch(() => {}) : 0; })), aspetta(450)]);
  };
  // Le foto pigre partono quando mancano una schermata e mezza: su iPhone il caricamento pigro partiva tardi
  // e la foto arrivava mentre ci si scorreva sopra.
  const vicine = new IntersectionObserver((v) => v.forEach((e) => { if (e.isIntersecting) { e.target.loading = 'eager'; vicine.unobserve(e.target); } }), { rootMargin: '0px 0px 150% 0px' });
  $$('img[loading="lazy"]').forEach((i) => vicine.observe(i));
  let svelata = false;
  const svela = () => {
    if (svelata) return; svelata = true;
    // Durante il cambio pagina il nuovo documento deve essere già composto al primo
    // fotogramma. Alla prima visita è il browser a fornire le intersezioni dopo il layout.
    const inVista = new Set();
    if (radice.classList.contains('arrivo')) {
      const soglia = innerHeight * 0.9;
      for (const bersaglio of gruppi.keys()) {
        const r = bersaglio.getBoundingClientRect();
        if ((r.width || r.height) && r.bottom > 0 && r.top < soglia) inVista.add(bersaglio);
      }
    }
    radice.classList.add('pronto', 'caratteri'); radice.classList.remove('prepara');
    // Il primo bottone può trovarsi in una sezione il cui layout era rinviato.
    if (fisso && primo) new IntersectionObserver(([voce]) => {
      primoVisto = voce.isIntersecting || voce.boundingClientRect.top > 0;
      aggiornaFisso();
    }).observe(primo);
    for (const [bersaglio, elementi] of gruppi) {
      if (inVista.has(bersaglio)) elementi.forEach((el) => el.classList.add('visto'));
      else io.observe(bersaglio);
    }
  };
  // Entrata col nome (solo home, prima visita della sessione): il nome si scrive, poi il velo sale e la pagina entra
  const ing = $('#ingresso');
  if (ing && !ridotto && !radice.classList.contains('senza-ingresso')) {
    try { sessionStorage.setItem('ingresso', '1'); } catch { /* niente */ }
    radice.classList.remove('prepara'); // sotto il velo la pagina si può preparare
    let via = false;
    const alza = () => { if (via) return; via = true; svela(); ing.classList.add('via'); setTimeout(() => ing.remove(), 900); };
    ing.addEventListener('click', alza);
    // 12/12 (video di Giuseppe, Chrome su iPhone): aperta dalla barra degli indirizzi la home si caricava in anticipo, nascosta,
    // e il nome si scriveva prima di essere visto: compariva per un quarto di secondo. Il tempo ora parte solo dal primo
    // fotogramma disegnato con la pagina visibile (niente pre-caricamento, niente scheda in secondo piano).
    const parti = () => {
      Promise.race([bodoni, aspetta(250)])
        .then(() => { radice.classList.add('caratteri'); return aspetta(1150); }).then(alza);
      setTimeout(alza, 3200);
    };
    const visibile = () => !document.prerendering && document.visibilityState === 'visible';
    const alPrimoFotogramma = () => requestAnimationFrame(() => requestAnimationFrame(parti));
    if (visibile()) alPrimoFotogramma();
    else {
      const quando = () => { if (!visibile()) return; document.removeEventListener('visibilitychange', quando); document.removeEventListener('prerenderingchange', quando); alPrimoFotogramma(); };
      document.addEventListener('visibilitychange', quando); document.addEventListener('prerenderingchange', quando);
    }
  } else {
    ing?.remove();
    // Arrivando da un'altra pagina con la dissolvenza: niente entrate per quello che è già in vista.
    // Safari, a fine dissolvenza, rifaceva da capo le animazioni partite durante la dissolvenza: il testo si vedeva salire due volte.
    // L'arrivo si riconosce anche senza l'evento della dissolvenza (3/12 sera): seconda pagina della visita, e non una ricarica.
    // Arrivo da un'altra pagina (classe «arrivo» messa nella testata, mai su una ricarica): niente pagina nascosta, niente
    // attese, niente transizioni. Tutto quello che è in vista è già al suo posto al primo fotogramma; le entrate tornano
    // per le parti che si scoprono scorrendo, dopo la dissolvenza tra le pagine.
    if (radice.classList.contains('arrivo')) {
      svela();
      const fine = () => setTimeout(() => radice.classList.remove('subito', 'arrivo'), 80);
      Promise.resolve(window.__arrivo).then((vt) => { if (vt && vt.finished) vt.finished.then(fine, fine); else setTimeout(fine, 700); });
    } else {
      // I caratteri cambiano la disposizione dei testi, anche se font-display ne nasconde le lettere.
      Promise.race([caratteri, aspetta(2500)]).then(svela);
    }
  }

  // Prima e dopo: si trascina la linea; all'entrata la maniglia si muove da sola una volta per far capire il gesto
  $$('.confronto').forEach((c) => {
    const r = $('input', c);
    const metti = (v) => { c.style.setProperty('--x', v + '%'); r.value = v; };
    r.addEventListener('input', () => metti(r.value));
    if (ridotto) return;
    const o = new IntersectionObserver((v) => { if (v[0].isIntersecting) { o.disconnect(); let t0 = null;
      const passo = (t) => { t0 ??= t; const k = Math.min((t - t0) / 1600, 1); metti(50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k)); if (k < 1) requestAnimationFrame(passo); };
      setTimeout(() => requestAnimationFrame(passo), 600); } }, { threshold: 0.6 });
    o.observe(c);
  });

  // Domande a fisarmonica: la risposta si apre e si chiude con un'animazione leggera.
  // Se ne possono tenere aperte quante si vuole (Giuseppe, 8/12): aprirne una non chiude le altre.
  const apriDomanda = (d, aperta) => {
    const r = $('.risposta', d); if (!r || d.dataset.muove) return;
    if (aperta === d.open) return;
    d.dataset.muove = '1';
    if (aperta) d.open = true;
    const cs = getComputedStyle(r), h = r.offsetHeight + 'px', pt = cs.paddingTop, pb = cs.paddingBottom, bb = cs.borderBottomWidth;
    const chiusa = { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px', opacity: 0 }, piena = { height: h, paddingTop: pt, paddingBottom: pb, borderBottomWidth: bb, opacity: 1 };
    const a = anima(r, aperta ? [chiusa, piena] : [piena, chiusa], { duration: aperta ? 380 : 300, fill: aperta ? 'none' : 'forwards' });
    a.finished.finally(() => { if (!aperta) { d.open = false; a.cancel?.(); } delete d.dataset.muove; });
  };
  $$('.domande').forEach((g) => $$('details', g).forEach((d) => {
    $('summary', d).addEventListener('click', (e) => {
      e.preventDefault();
      apriDomanda(d, !d.open);
    });
  }));

  // Zoom delle foto: la miniatura cresce fino a tutto schermo (solo dopo che la foto grande è pronta), frecce a metà altezza,
  // scorrimento laterale animato, pizzico con due dita per ingrandire senza scatti, pagina sotto ferma.
  // 9/12 notte (video di Giuseppe, «zoom pazzo»): via il doppio tocco, che a tocchi veloci faceva saltare la foto dentro e fuori.
  // Ora un tocco sulla foto a sinistra o a destra cambia foto; lo zoom si fa solo con due dita; con la foto ingrandita un tocco
  // la riporta alla misura normale. Il tocco sul fondo scuro fuori dalla foto chiude, come prima.
  const lb = $('#galleria-piena');
  const foto = $$('[data-piena]');
  let aperta = false;
  if ((typeof FOTO_APRIBILI === 'undefined' || FOTO_APRIBILI) && lb && foto.length) {
    let i = 0, ritorno = null, yPagina = 0, occupato = false, inerti = [];
    // colore delle barre del browser (theme-color): scuro con la galleria aperta, bianco alla chiusura
    const tema = (c) => { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', c); };
    const centro = $('.lb-centro', lb), grande = $('img', lb), dida = $('.lb-dida', lb), conta = $('.lb-conta', lb);
    const mini = (n) => foto[n].querySelector('img');
    const pronta = (url) => new Promise((ok) => { const x = new Image(); x.onload = x.onerror = () => (x.decode ? x.decode().catch(() => {}).then(() => ok(x)) : ok(x)); x.src = url; });
    const precarica = (n) => { [n - 1, n + 1].forEach((k) => pronta(foto[(k + foto.length) % foto.length].dataset.piena)); };
    const scrivi = (n, url) => { i = (n + foto.length) % foto.length; const f = foto[i]; grande.src = url || f.dataset.piena; grande.alt = mini(i)?.alt || ''; dida.textContent = f.dataset.dida || ''; conta.textContent = (i + 1) + ' / ' + foto.length; };
    // Prima apertura a scatti (7/12 sera, Giuseppe, ritratto in home): la miniatura mostra l'AVIF, lo zoom usava il WebP mai caricato.
    // Al primo tocco il telefono lo scaricava, lo decodificava e lo passava alla scheda grafica proprio mentre partiva l'animazione
    // (traccia di Chrome: 88 ms fermi a metà corsa; dal secondo tocco era già in memoria). Ora lo zoom parte con la stessa immagine
    // già sullo schermo; se il WebP ha più definizione la sostituisce a zoom finito, con le stesse proporzioni.
    const vista = (n) => mini(n)?.currentSrc || foto[n].dataset.piena;
    const definisci = (n) => {
      const url = foto[n].dataset.piena;
      if (new URL(url, location.href).href === grande.currentSrc) return;
      // la miniatura è già alla larghezza piena della foto (telefoni): niente da scaricare
      const piena = +mini(n)?.getAttribute('width') || 0;
      if (piena && grande.naturalWidth >= piena) return;
      pronta(url).then((x) => { if (i === n && !lb.hidden && x.naturalWidth > grande.naturalWidth) grande.src = url; });
    };

    // ingrandimento con le dita
    let scala = 1, tx = 0, ty = 0;
    const applica = (dolce) => { grande.style.transition = dolce ? 'transform .25s ' + curva : 'none'; grande.style.transform = scala === 1 && !tx && !ty ? '' : `translate(${tx}px, ${ty}px) scale(${scala})`; };
    const azzera = (dolce) => { scala = 1; tx = 0; ty = 0; applica(dolce); };
    const limita = () => { const r = centro.getBoundingClientRect(), w = grande.offsetWidth * scala, h = grande.offsetHeight * scala; const mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h - r.height) / 2); tx = Math.min(mx, Math.max(-mx, tx)); ty = Math.min(my, Math.max(-my, ty)); };

    // pagina sotto ferma: il corpo resta dov'era finché la foto è aperta
    const blocca = () => { yPagina = scrollY; Object.assign(document.body.style, { position: 'fixed', top: -yPagina + 'px', left: '0', right: '0', width: '100%' }); radice.style.overflow = 'hidden'; };
    const sblocca = () => { Object.assign(document.body.style, { position: '', top: '', left: '', right: '', width: '' }); radice.style.overflow = ''; scrollTo(0, yPagina); };

    const apri = async (n) => {
      if (occupato) return; occupato = true;
      ritorno = document.activeElement; aperta = true; aggiornaFisso();
      const da = mini(n).getBoundingClientRect();
      const prima = vista(n);
      await pronta(prima);
      [lb, grande, ...$$('.lb-alto, .lb-basso, .lb-freccia', lb)].forEach((el) => el.getAnimations?.().forEach((x) => x.cancel()));
      scrivi(n, prima);
      // Tremolio alla prima apertura (3/12 notte): la foto grande non era ancora pronta nell'elemento quando se ne misurava
      // la posizione, e lo zoom partiva da misure sbagliate. Tornando sulla pagina era già in memoria e non succedeva.
      // Ora si aspetta che sia pronta (al massimo 400 ms) prima di misurare.
      await Promise.race([grande.decode ? grande.decode().catch(() => {}) : 0, aspetta(400)]);
      azzera(false); blocca();
      // foto e fondo invisibili per due fotogrammi: su iPhone il blocco della pagina può muovere le barre di Safari e
      // cambiare l'altezza dello schermo; si misura a schermo fermo e solo allora parte lo zoom
      grande.style.opacity = '0'; lb.style.backgroundColor = 'rgba(12,12,12,0)';
      lb.hidden = false; lb.classList.add('entra');
      // fondo della pagina scuro da subito, sfumato insieme al velo (CSS): prima arrivava dopo 360 ms e su iPhone, mentre
      // Safari muoveva le barre, si vedevano strisce bianche sopra e sotto per un attimo (video del 4/12 mattina)
      radice.classList.add('lb-aperta'); tema('#0c0c0c');
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      grande.style.opacity = ''; lb.style.backgroundColor = '';
      const a = grande.getBoundingClientRect();
      if (a.width && da.width) {
        const s = da.width / a.width, dx = da.left + da.width / 2 - (a.left + a.width / 2), dy = da.top + da.height / 2 - (a.top + a.height / 2);
        // miniatura già grande quasi come la foto aperta: lo spostamento di pochi pixel sembrava un tremolio (video del 3/12), si apre in dissolvenza
        if (Math.abs(s - 1) < 0.25 && Math.hypot(dx, dy) < innerHeight * 0.2) anima(grande, [{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
        else anima(grande, [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 420 });
      }
      anima(lb, [{ backgroundColor: 'rgba(12,12,12,0)' }, { backgroundColor: 'rgba(12,12,12,.94)' }], { duration: 320 });
      // la pagina dietro diventa inerte: il tasto Tab e i lettori di schermo restano nella galleria (audit del 3/12 notte)
      inerti = [...document.body.children].filter((el) => el !== lb && !el.contains(lb) && !el.inert);
      inerti.forEach((el) => { el.inert = true; });
      $('.lb-chiudi', lb).focus({ preventScroll: true });
      occupato = false;
      // foto più definita e vicine solo a zoom finito: scaricarle durante l'animazione la faceva andare a scatti
      setTimeout(() => { if (!lb.hidden && i === n) { definisci(n); precarica(n); } }, 460);
    };
    const chiudi = async () => {
      if (occupato || lb.hidden) return; occupato = true;
      azzera(false); radice.classList.remove('lb-aperta'); tema('#ffffff');
      sblocca();
      // Foto doppia in chiusura (7/12 sera, video di Giuseppe): la foto grande si misurava prima di sbloccare la pagina; su iPhone
      // lo sblocco cambia l'altezza delle barre di Safari, la galleria si ridimensiona e la foto atterrava più in alto della
      // miniatura (due facce sfalsate per un terzo di secondo). Ora si misurano tutte e due a schermo fermo, un fotogramma dopo.
      await new Promise((ok) => requestAnimationFrame(ok));
      const a = grande.getBoundingClientRect();
      const da = mini(i).getBoundingClientRect();
      const dentro = da.bottom > 0 && da.top < innerHeight;
      const k = dentro && a.width ? [{ transform: 'none', opacity: 1 }, { transform: `translate(${da.left + da.width / 2 - (a.left + a.width / 2)}px, ${da.top + da.height / 2 - (a.top + a.height / 2)}px) scale(${da.width / a.width})`, opacity: 0.5 }] : [{ transform: 'none', opacity: 1 }, { transform: 'scale(.94)', opacity: 0 }];
      const uscite = [anima(lb, [{ backgroundColor: 'rgba(12,12,12,.94)' }, { backgroundColor: 'rgba(12,12,12,0)' }], { duration: 340, fill: 'forwards' }), anima(grande, k, { duration: 340, fill: 'forwards' })];
      $$('.lb-alto, .lb-basso, .lb-freccia', lb).forEach((el) => uscite.push(anima(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })));
      await Promise.all(uscite.map((x) => x.finished));
      lb.hidden = true; lb.classList.remove('entra'); radice.classList.remove('lb-aperta'); aperta = false; aggiornaFisso();
      inerti.forEach((el) => { el.inert = false; }); inerti = [];
      uscite.forEach((x) => x.cancel?.());
      ritorno?.focus({ preventScroll: true }); occupato = false;
    };
    // cambio foto: la vecchia esce di lato, la nuova entra dall'altro lato
    const vai = async (dir) => {
      if (occupato) return; occupato = true;
      const n = (i + dir + foto.length) % foto.length;
      const caricata = pronta(foto[n].dataset.piena);
      // la didascalia esce con la foto vecchia ed entra una volta sola con la nuova (3/12 sera, video di Giuseppe:
      // prima si scriveva subito, si vedeva, e a foto ferma ripartiva da invisibile: entrava due volte)
      const uscita = anima(grande, [{ transform: grande.style.transform || 'none', opacity: grande.style.opacity || 1 }, { transform: `translateX(${-dir * 22}%)`, opacity: 0 }], { duration: 200, fill: 'forwards' });
      const uscitaDida = anima(dida, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      await uscita.finished; await caricata;
      scala = 1; tx = 0; ty = 0; grande.style.transition = 'none'; grande.style.transform = ''; grande.style.opacity = '';
      // la foto nuova entra quando è pronta nell'elemento, così non compare a metà corsa
      scrivi(n); await Promise.race([grande.decode ? grande.decode().catch(() => {}) : 0, aspetta(300)]);
      const entrata = anima(grande, [{ transform: `translateX(${dir * 22}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 });
      anima(dida, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 60, fill: 'backwards' });
      uscita.cancel?.(); uscitaDida.cancel?.();
      await entrata.finished;
      precarica(n); occupato = false;
    };
    foto.forEach((f, n) => f.addEventListener('click', () => apri(n)));
    $('.lb-chiudi', lb).addEventListener('click', chiudi);
    $('.lb-prec', lb).addEventListener('click', (e) => { e.stopPropagation(); vai(-1); });
    $('.lb-succ', lb).addEventListener('click', (e) => { e.stopPropagation(); vai(1); });
    let azzerataOra = 0; // tocco che ha appena riportato la foto alla misura normale: non chiude anche la galleria
    centro.addEventListener('click', (e) => { if (e.target === centro && scala === 1 && Date.now() - azzerataOra > 400) chiudi(); });
    addEventListener('keydown', (e) => {
      if (lb.hidden) return; if (e.key === 'Escape') chiudi(); if (e.key === 'ArrowLeft') vai(-1); if (e.key === 'ArrowRight') vai(1);
      // Tab gira dentro la galleria: dall'ultimo bottone si torna al primo, e viceversa
      if (e.key === 'Tab') { const b = $$('button', lb).filter((x) => x.offsetParent); if (!b.length) return; const p = b[0], u = b[b.length - 1]; if (e.shiftKey && document.activeElement === p) { e.preventDefault(); u.focus(); } else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus(); } }
    });

    // gesti: un dito scorre (o sposta la foto ingrandita), due dita ingrandiscono, un tocco a lato cambia foto
    const dita = new Map(); let inizio = null;
    const sullaFoto = (e) => { const r = grande.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
    centro.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      centro.setPointerCapture(e.pointerId); dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dita.size === 2) { const [p, q] = [...dita.values()]; const c = centro.getBoundingClientRect(); inizio = { tipo: 'pizzico', d: Math.hypot(p.x - q.x, p.y - q.y), scala, tx, ty, mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2, cx: c.left + c.width / 2, cy: c.top + c.height / 2 }; }
      else if (dita.size === 1) inizio = { tipo: scala > 1 ? 'sposta' : 'scorri', x: e.clientX, y: e.clientY, tx, ty };
    });
    centro.addEventListener('pointermove', (e) => {
      if (!dita.has(e.pointerId) || !inizio) return;
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (inizio.tipo === 'pizzico' && dita.size === 2) {
        const [p, q] = [...dita.values()];
        scala = Math.min(2.5, Math.max(1, inizio.scala * Math.hypot(p.x - q.x, p.y - q.y) / inizio.d));
        const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, k = scala / inizio.scala; // il punto sotto le dita resta fermo
        tx = (mx - inizio.cx) - (inizio.mx - inizio.cx - inizio.tx) * k; ty = (my - inizio.cy) - (inizio.my - inizio.cy - inizio.ty) * k;
        limita(); applica(false);
      } else if (inizio.tipo === 'sposta') {
        tx = inizio.tx + e.clientX - inizio.x; ty = inizio.ty + e.clientY - inizio.y; limita(); applica(false);
      } else if (inizio.tipo === 'scorri') {
        const dx = e.clientX - inizio.x; grande.style.transition = 'none'; grande.style.transform = `translateX(${dx * 0.6}px)`; grande.style.opacity = String(1 - Math.min(Math.abs(dx) / 600, 0.4));
      }
    });
    const fine = (e) => {
      if (!dita.has(e.pointerId)) return;
      dita.delete(e.pointerId);
      if (!inizio) return;
      if (inizio.tipo === 'pizzico') { if (dita.size === 0) { if (scala < 1.05) azzera(true); inizio = null; } else { const [p] = [...dita.values()]; inizio = { tipo: 'sposta', x: p.x, y: p.y, tx, ty, daPizzico: true }; } return; }
      if (inizio.tipo === 'scorri') {
        const dx = e.clientX - inizio.x, dy = e.clientY - inizio.y;
        grande.style.opacity = '';
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) { // tocco sulla foto: metà sinistra foto precedente, metà destra successiva
          applica(true);
          if (sullaFoto(e)) vai(e.clientX < innerWidth / 2 ? -1 : 1);
        } else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { vai(dx < 0 ? 1 : -1); }
        else if (dy > 110 && Math.abs(dy) > Math.abs(dx)) { grande.style.transform = ''; grande.style.opacity = ''; chiudi(); }
        else applica(true);
      } else if (inizio.tipo === 'sposta') {
        // foto ingrandita: un tocco (senza spostarla) la riporta alla misura normale
        // il dito rimasto dopo un pizzico non vale come tocco: alzandolo la foto resta ingrandita
        if (!inizio.daPizzico && Math.abs(e.clientX - inizio.x) < 8 && Math.abs(e.clientY - inizio.y) < 8) { azzera(true); azzerataOra = Date.now(); }
      }
      if (dita.size === 0) inizio = null;
    };
    centro.addEventListener('pointerup', fine); centro.addEventListener('pointercancel', fine);
    // Safari: con la foto aperta il pizzico non ingrandisce la pagina intera
    ['gesturestart', 'gesturechange'].forEach((ev) => document.addEventListener(ev, (e) => { if (!lb.hidden) e.preventDefault(); }, { passive: false }));
  }

  // Contatto WhatsApp fisso (pillola «Scrivimi» dal 3/12 sera): compare quando il bottone della prima schermata esce dallo schermo, sparisce sul piede,
  // con la tastiera aperta e nella galleria; porta il messaggio della sezione che si sta guardando.
  const piedePag = $('.piede');
  let primoVisto = !!primo, piedeVisto = false, campo = false, sopraBottone = false;
  const fissoNascosto = () => primoVisto || piedeVisto || aperta || campo;
  function aggiornaFisso() {
    if (!fisso) return;
    if (fissoNascosto()) fisso.classList.remove('su');
    else programmaAggiornamento();
  }
  // La pillola «Scrivimi» è più larga del cerchio di prima (3/12 sera): si fa da parte mentre sotto passa un bottone
  // o un link della pagina, o le parole prima e dopo sotto le foto, così non ne copre mai la scritta. La zona si misura sul posto fisso, non sull'animazione.
  // 5/12 (Giuseppe: scorrendo compariva e spariva di continuo): si fa da parte solo sopra i bottoni, non più sopra link e parole delle foto,
  // e ricompare solo dopo 450 ms senza bottoni sotto, così passando da un bottone all'altro non lampeggia.
  const sottoFisso = $$('main .bottone');
  let sottoTimer = 0;
  const controllaSotto = () => {
    if (!fisso || !sottoFisso.length) return;
    const cs = getComputedStyle(fisso), m = 8;
    const destra = innerWidth - parseFloat(cs.right) + m, basso = innerHeight - parseFloat(cs.bottom) + m;
    const sinistra = destra - fisso.offsetWidth - 2 * m, alto = basso - fisso.offsetHeight - 2 * m;
    const sotto = sottoFisso.some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > sinistra && r.left < destra && r.bottom > alto && r.top < basso; });
    if (sotto) { clearTimeout(sottoTimer); sottoTimer = 0; sopraBottone = true; }
    else if (sopraBottone && !sottoTimer) sottoTimer = setTimeout(() => { sottoTimer = 0; sopraBottone = false; programmaAggiornamento(); }, 450);
  };
  if (fisso) {
    if (piedePag) new IntersectionObserver((v) => { piedeVisto = v[0].isIntersecting; aggiornaFisso(); }).observe(piedePag);
    addEventListener('focusin', (e) => { if (e.target.matches('input, textarea, select')) { campo = true; aggiornaFisso(); } });
    addEventListener('focusout', (e) => { if (e.target.matches('input, textarea, select')) { campo = false; aggiornaFisso(); } });
  }
  const sezioni = $$('[data-wa-sezione]');
  const messaggioInVista = () => {
    const y = innerHeight * 0.55;
    const s = sezioni.find((el) => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
    return s ? s.dataset.waSezione : document.body.dataset.waPagina;
  };
  const aggiornaMessaggio = (m) => {
    if (m && m !== fisso.dataset.wa) { fisso.href = linkWa(m); fisso.dataset.wa = m; }
  };
  if (fisso) {
    const preparaLink = () => aggiornaMessaggio(messaggioInVista());
    fisso.addEventListener('focus', preparaLink);
    fisso.addEventListener('click', preparaLink);
  }

  // Preventivo sposa: data e luogo scrivono il messaggio; sotto la data compare quando fare le sopracciglia
  const pData = $('#p-data'), pLuogo = $('#p-luogo'), pBtn = $('#wa-preventivo'), sEsito = $('#s-esito'), pAnteprima = $('#anteprima-messaggio');
  if (pBtn && pData) {
    const richiestaSposa = pBtn.dataset.wa;
    const giorno = (d, anno = true) => {
      const g = d.getDate();
      const articolo = g === 8 || g === 11 ? "l'" : 'il ';
      const mese = d.toLocaleDateString('it-IT', { month: 'long' });
      return articolo + (g === 1 ? '1°' : g) + ' ' + mese + (anno ? ' ' + d.getFullYear() : '');
    };
    const dove = (testo) => {
      const luogo = testo.trim().replace(/[\s.,;:!?]+$/, '');
      if (!luogo || /^(?:(?:a|ad|in|al|alla|allo|ai|agli|alle|nel|nella|nello|nei|nelle|negli|presso|da|dal|dalla)(?:\s|$)|(?:all|nell|dall)['’])/i.test(luogo)) return luogo;
      if (/^(via|viale|piazza|piazzetta|corso|vicolo|contrada|largo)\s/i.test(luogo)) return 'in ' + luogo;
      if (/^(hotel|villa|palazzo|baglio|castello|resort|tenuta|b&b)\s/i.test(luogo)) return 'presso ' + luogo;
      return 'a ' + luogo;
    };
    // Il giorno 31 può non esistere nel mese di destinazione. Mantieni la fine di quel mese.
    const prima = (d, mesi) => {
      const ultimo = new Date(d.getFullYear(), d.getMonth() - mesi + 1, 0);
      ultimo.setDate(Math.min(d.getDate(), ultimo.getDate()));
      return ultimo;
    };
    const estate = (d) => d.getMonth() === 6 || d.getMonth() === 7;
    const consiglio = (d, oggi) => {
      if (d < oggi) return 'La data che hai inserito è già passata. Controlla giorno, mese e anno.';
      const dal = prima(d, 3), al = prima(d, 2);
      if (al < oggi) return "Se stai pensando anche alle sopracciglia, scrivimi. Vediamo insieme se c'è tempo per le due sedute e per la guarigione.";
      const inizio = dal < oggi ? oggi : dal;
      const intro = 'Per il trucco permanente delle sopracciglia ti consiglio di iniziare ';
      if (estate(inizio) && estate(al)) {
        return 'Per le sopracciglia di solito consiglio di iniziare due o tre mesi prima delle nozze. A luglio e agosto preferisco aspettare per via del sole. Scrivimi e scegliamo insieme quando iniziare.';
      }
      if (estate(al)) return 'Per le sopracciglia possiamo valutare insieme una data a giugno. A luglio e agosto preferisco aspettare per via del sole. Scrivimi e ne parliamo.';
      if (estate(inizio)) return intro + 'a settembre, entro ' + giorno(al) + '. A luglio e agosto preferisco aspettare per via del sole.';
      if (dal < oggi) return intro + 'entro ' + giorno(al) + '.';
      return intro + 'tra ' + giorno(dal, dal.getFullYear() !== al.getFullYear()) + ' e ' + giorno(al) + '.';
    };
    const scriviMsg = () => {
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const d = pData.value ? new Date(pData.value + 'T00:00:00') : null;
      const luogo = dove(pLuogo?.value || '');
      let t = richiestaSposa + (luogo ? ' Mi preparo ' + luogo + '.' : '');
      if (d && d >= oggi) t = 'Ciao Alessandra, mi sposo ' + giorno(d) + (luogo ? ' e mi preparo ' + luogo : '') + '. Sei disponibile per il trucco sposa?';
      pBtn.href = linkWa(t); pBtn.dataset.wa = t; if (pAnteprima) pAnteprima.textContent = t;
      const sez = pBtn.closest('[data-wa-sezione]'); if (sez) sez.dataset.waSezione = t;
      if (!sEsito) return;
      sEsito.hidden = !d;
      sEsito.textContent = d ? consiglio(d, oggi) : '';
    };
    [pData, pLuogo].forEach((c) => c && ['input', 'change'].forEach((ev) => c.addEventListener(ev, scriviMsg)));
    pData.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    scriviMsg();
  }

  // La geometria serve solo vicino al collage o quando la pillola può comparire.
  const collage = $('#collage');
  let collageVicino = false, attesa = false;
  const aggiorna = () => {
    attesa = false;
    const puoComparire = fisso && !fissoNascosto() && (primo || scrollY > innerHeight * 0.4);
    const m = puoComparire ? messaggioInVista() : '';
    if (puoComparire) controllaSotto();
    const posizione = collageVicino ? (0.5 - collage.getBoundingClientRect().top / innerHeight).toFixed(3) : null;
    if (posizione !== null) collage.style.setProperty('--s', posizione);
    if (m) aggiornaMessaggio(m);
    fisso?.classList.toggle('su', !!puoComparire && !sopraBottone);
  };
  function programmaAggiornamento() {
    if (!attesa) { attesa = true; requestAnimationFrame(aggiorna); }
  }
  if (collage && !ridotto) {
    new IntersectionObserver(([voce]) => {
      collageVicino = voce.isIntersecting;
      if (collageVicino) programmaAggiornamento();
    }, { rootMargin: '100% 0px' }).observe(collage);
  }
  addEventListener('scroll', programmaAggiornamento, { passive: true });
  addEventListener('resize', programmaAggiornamento);

  // Prova «tutto in Bodoni» (?bodoni): un avviso piccolo in basso a sinistra per tornare al normale (?sans)
  if (radice.classList.contains('tutto-bodoni')) {
    const a = document.createElement('a'); a.className = 'prova-caratteri'; a.href = location.pathname + '?sans'; a.textContent = 'Tutto in Bodoni · torna normale';
    document.body.appendChild(a);
  }

})();
