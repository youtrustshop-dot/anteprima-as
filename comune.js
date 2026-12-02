// Comportamenti comuni a tutte le pagine. Ogni parte controlla che i suoi elementi esistano.
// Revisione del 3/12: tre sole entrate, zoom animato delle foto, cerchio WhatsApp con il messaggio della sezione, preventivo sposa su WhatsApp.
(() => {
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('pronto');
  const numero = document.body.dataset.wa;
  const linkWa = (t) => 'https://wa.me/' + numero + '?text=' + encodeURIComponent(t);
  const vt = !ridotto && typeof document.startViewTransition === 'function';

  // menu del telefono: il bottone ha larghezza fissa, cambia solo la parola
  const menu = $('#menu'), nav = $('#nav');
  if (menu && nav) {
    const chiudi = () => { nav.classList.remove('aperta'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = 'Menu'; };
    menu.addEventListener('click', () => { const a = nav.classList.toggle('aperta'); menu.setAttribute('aria-expanded', String(a)); menu.textContent = a ? 'Chiudi' : 'Menu'; });
    $$('a', nav).forEach((a) => a.addEventListener('click', chiudi));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('aperta')) { chiudi(); menu.focus(); } });
  }

  // Titoli che salgono parola per parola da una maschera: il testo intero resta leggibile dai lettori di schermo
  $$('main section h2, main .intro h1, main .contatto h1').forEach((h) => {
    if (h.closest('.righe')) return;
    const testo = h.textContent.trim();
    h.setAttribute('aria-label', testo); h.dataset.entra = 'parole';
    h.innerHTML = testo.split(/\s+/).map((w, j) => '<span class="p" aria-hidden="true"><i style="--j:' + j + '">' + w + '</i></span>').join(' ');
  });

  // Le altre due entrate: testi che salgono di poco, foto che si scoprono dal basso
  const segna = (sel, tipo) => $$(sel).forEach((el) => {
    if (el.dataset.entra || el.hidden) return; // gli elementi nascosti (come il calcolo della data) compaiono senza entrata
    el.dataset.entra = tipo;
    el.style.setProperty('--i', [...el.parentElement.children].filter((c) => c.matches(sel)).indexOf(el));
  });
  segna('.confronto, .coppia, .griglia figure, .servizio-foto, .chi .lei, .collage img, .striscia figure, .studio-grande, .montaggio, .dove-foto, .contatto .lei', 'foto');
  segna('main .testa > p, main .due-col .testa > p, .voce, .servizio > h3, .servizio > p, .servizio > .link, .domanda, .impegni li, .misure li, main .azioni, .pd-nota, .citazione, .dove-righe > :not(h2), .contatto-testo > :not(h1), .preventivo-wa > *', 'testo');

  const gruppi = new Map();
  $$('[data-entra]').forEach((el) => {
    const bersaglio = el.closest('.confronti, .coppie, .griglia, .servizi, .collage, .striscia, .lista, .domande, .impegni, .misure') || el;
    if (!gruppi.has(bersaglio)) gruppi.set(bersaglio, []);
    gruppi.get(bersaglio).push(el);
  });
  const io = new IntersectionObserver((v) => v.forEach((e) => { if (e.isIntersecting) { gruppi.get(e.target).forEach((el) => el.classList.add('visto')); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -10% 0px' });
  gruppi.forEach((_, b) => io.observe(b));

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

  // domande a fisarmonica: details nativi, ne resta aperta una sola per gruppo
  $$('.domande').forEach((g) => $$('details', g).forEach((d) => d.addEventListener('toggle', () => { if (d.open) $$('details', g).forEach((x) => { if (x !== d) x.open = false; }); })));

  // Zoom: la miniatura cresce fino a tutto schermo (View Transitions), la didascalia entra subito dopo
  const lb = $('#galleria-piena');
  const foto = $$('[data-piena]');
  let aperta = false;
  if (lb && foto.length) {
    let i = 0, ritorno = null;
    const grande = $('img', lb), dida = $('.lb-dida', lb), conta = $('.lb-conta', lb);
    const mini = (n) => foto[n].querySelector('img');
    const mostra = (n) => { i = (n + foto.length) % foto.length; const f = foto[i]; grande.src = f.dataset.piena; grande.alt = mini(i)?.alt || ''; dida.textContent = f.dataset.dida || ''; conta.textContent = (i + 1) + ' / ' + foto.length; };
    // un nome di transizione alla volta: la miniatura può averne già uno per il cambio pagina, si rimette dopo
    const conNome = (el, fai) => { const prima = el.style.viewTransitionName; el.style.viewTransitionName = 'foto-zoom'; return () => { el.style.viewTransitionName = prima; }; };
    const apri = (n) => {
      ritorno = document.activeElement; aperta = true; aggiornaFisso();
      const fine = () => { mostra(n); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.classList.add('entra'); $('.lb-chiudi', lb).focus(); };
      if (!vt) { lb.classList.add('senza-vt'); fine(); return; }
      const rimetti = conNome(mini(n));
      const t = document.startViewTransition(() => { rimetti(); grande.style.viewTransitionName = 'foto-zoom'; fine(); });
      t.finished.finally(() => { grande.style.viewTransitionName = ''; });
    };
    const chiudi = () => {
      const fine = () => { lb.hidden = true; lb.classList.remove('entra', 'senza-vt'); document.body.style.overflow = ''; aperta = false; aggiornaFisso(); };
      if (!vt) { fine(); ritorno?.focus(); return; }
      grande.style.viewTransitionName = 'foto-zoom';
      let rimetti = () => {};
      const t = document.startViewTransition(() => { grande.style.viewTransitionName = ''; rimetti = conNome(mini(i)); fine(); });
      t.finished.finally(() => { rimetti(); ritorno?.focus(); });
    };
    foto.forEach((f, n) => f.addEventListener('click', () => apri(n)));
    $('.lb-chiudi', lb).addEventListener('click', chiudi);
    $('.lb-prec', lb).addEventListener('click', () => mostra(i - 1));
    $('.lb-succ', lb).addEventListener('click', () => mostra(i + 1));
    lb.addEventListener('click', (e) => { if (e.target.classList.contains('lb-centro')) chiudi(); });
    addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'Escape') chiudi(); if (e.key === 'ArrowLeft') mostra(i - 1); if (e.key === 'ArrowRight') mostra(i + 1); });
    let x0 = null, y0 = null;
    lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) mostra(i + (dx < 0 ? 1 : -1));
      else if (dy > 80) chiudi(); // verso il basso per chiudere
    });
  }

  // Cerchio WhatsApp: compare quando il bottone della prima schermata esce dallo schermo, sparisce sul piede,
  // con la tastiera aperta e nella galleria; porta il messaggio della sezione che si sta guardando.
  const fisso = $('#wa-fisso');
  const primo = $('main .bottone[data-wa]');
  const piedePag = $('.piede');
  let primoVisto = !!primo, piedeVisto = false, campo = false;
  function aggiornaFisso() {
    if (!fisso) return;
    const su = !primoVisto && !piedeVisto && !aperta && !campo && (primo || scrollY > innerHeight * 0.4);
    fisso.classList.toggle('su', !!su);
  }
  if (fisso) {
    if (primo) new IntersectionObserver((v) => { primoVisto = v[0].isIntersecting || v[0].boundingClientRect.top > 0; aggiornaFisso(); }).observe(primo);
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

  // Preventivo sposa: data e luogo scrivono il messaggio; sotto la data compare quando fare le sopracciglia
  const pData = $('#p-data'), pLuogo = $('#p-luogo'), pBtn = $('#wa-preventivo'), sEsito = $('#s-esito');
  if (pBtn && pData) {
    const f = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    const scrivi = () => {
      const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
      const d = pData.value ? new Date(pData.value + 'T00:00:00') : null;
      const luogo = (pLuogo?.value || '').trim();
      let t = 'Ciao Alessandra, vorrei un preventivo per il make-up sposa.' + (luogo ? ' Mi preparo a ' + luogo + '.' : '') + ' Mi dici se la mia data è libera?';
      if (d && d >= oggi) t = 'Ciao Alessandra, mi sposo il ' + f(d) + (luogo ? ' e mi preparo a ' + luogo : '') + ': la data è libera per il make-up sposa?';
      pBtn.href = linkWa(t); pBtn.dataset.wa = t;
      const sez = pBtn.closest('[data-wa-sezione]'); if (sez) sez.dataset.waSezione = t;
      if (!sEsito) return;
      if (!d) { sEsito.hidden = true; return; }
      const meno = (m) => { const x = new Date(d); x.setMonth(x.getMonth() - m); return x; };
      const dal = meno(3), al = meno(2);
      if (d < oggi) sEsito.textContent = 'La data è già passata: controlla l\'anno.';
      else if (al < oggi) sEsito.textContent = 'Per le sopracciglia permanenti prima delle nozze il tempo è poco: scrivimi e vediamo insieme.';
      else if (dal < oggi) sEsito.textContent = 'Se pensi alle sopracciglia permanenti, la prima seduta va fissata entro il ' + f(al) + '.';
      else sEsito.textContent = 'Se pensi alle sopracciglia permanenti, la prima seduta va fissata tra il ' + f(dal) + ' e il ' + f(al) + '.';
      sEsito.hidden = false;
    };
    [pData, pLuogo].forEach((c) => c && ['input', 'change'].forEach((ev) => c.addEventListener(ev, scrivi)));
  }

  // Scorrimento: collage della sposa e messaggio del cerchio WhatsApp. Un solo ascoltatore.
  const collage = $('#collage');
  let attesa = false, ultimo = '';
  const aggiorna = () => {
    attesa = false;
    if (!ridotto && collage) collage.style.setProperty('--s', (-(collage.getBoundingClientRect().top - innerHeight / 2) / innerHeight).toFixed(3));
    if (fisso) {
      const m = messaggioInVista();
      if (m && m !== ultimo) { ultimo = m; fisso.href = linkWa(m); fisso.dataset.wa = m; }
      aggiornaFisso();
    }
  };
  addEventListener('scroll', () => { if (!attesa) { attesa = true; requestAnimationFrame(aggiorna); } }, { passive: true });
  addEventListener('resize', aggiorna); aggiorna();
})();
