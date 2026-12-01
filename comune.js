// Comportamenti comuni a tutte le pagine dell'anteprima. Ogni parte controlla che i suoi elementi esistano.
(() => {
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ingresso con il nome: solo sulla home e solo alla prima visita della sessione, sotto il secondo
  const ing = $('#ingresso');
  const pronto = () => document.documentElement.classList.add('pronto');
  let visto = false; try { visto = sessionStorage.getItem('ingresso') === '1'; sessionStorage.setItem('ingresso', '1'); } catch { /* niente */ }
  if (!ing) pronto();
  else if (ridotto || visto) { ing.remove(); pronto(); }
  else setTimeout(() => { pronto(); ing.classList.add('via'); setTimeout(() => ing.remove(), 800); }, 1350);

  // menu del telefono
  const menu = $('#menu'), nav = $('#nav');
  if (menu && nav) {
    const chiudi = () => { nav.classList.remove('aperta'); menu.setAttribute('aria-expanded', 'false'); menu.textContent = 'Menu'; };
    menu.addEventListener('click', () => { const a = nav.classList.toggle('aperta'); menu.setAttribute('aria-expanded', String(a)); menu.textContent = a ? 'Chiudi' : 'Menu'; });
    $$('a', nav).forEach((a) => a.addEventListener('click', chiudi));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('aperta')) { chiudi(); menu.focus(); } });
  }

  // frase che si colora parola per parola
  const frase = $('#frase');
  const parole = [];
  if (frase) { frase.innerHTML = frase.textContent.trim().split(/\s+/).map((w) => '<span class="w">' + w + '</span>').join(' '); parole.push(...$$('.w', frase)); }

  // titoli che salgono parola per parola: il testo intero resta leggibile dai lettori di schermo
  $$('main section h2, main .intro h1').forEach((h) => {
    if (h.closest('.righe')) return;
    const testo = h.textContent.trim();
    h.setAttribute('aria-label', testo); h.dataset.entra = 'parole';
    h.innerHTML = testo.split(/\s+/).map((w, j) => '<span class="p" aria-hidden="true"><i style="--j:' + j + '">' + w + '</i></span>').join(' ');
  });

  // un tipo di entrata per ogni tipo di contenuto
  const segna = (sel, tipo) => $$(sel).forEach((el) => { el.dataset.entra = tipo; el.style.setProperty('--i', [...el.parentElement.children].filter((c) => c.matches(sel)).indexOf(el)); });
  segna('.passi li', 'scala'); segna('.dove-righe > *', 'lato'); segna('.prove > span', 'cascata');
  segna('.carta', 'appare'); segna('.nastro figure', 'appare');
  segna('.voce', 'filo'); segna('.collage img', 'tenda');
  segna('.foto-sipario', 'sipario'); segna('.foto-zoom', 'zoom');
  segna('.tre-passi li', 'cascata'); segna('.domanda', 'cascata'); segna('.griglia figure', 'alza');
  segna('.modulo', 'cascata'); segna('.fasi li', 'scala'); segna('.tre-tempi figure', 'alza'); segna('.video-mani', 'sipario'); segna('.salti a', 'cascata');

  const gruppi = new Map();
  $$('.rivela, [data-entra]').forEach((el) => {
    const mascherato = el.classList.contains('rivela') || ['sipario', 'tenda'].includes(el.dataset.entra);
    const bersaglio = el.closest('.carte, .nastro, .confronti, .collage, .griglia, .tre-tempi') || (mascherato ? el.parentElement : el);
    if (!gruppi.has(bersaglio)) gruppi.set(bersaglio, []);
    gruppi.get(bersaglio).push(el);
  });
  const io = new IntersectionObserver((v) => v.forEach((e) => { if (e.isIntersecting) { gruppi.get(e.target).forEach((el) => el.classList.add('visto')); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  gruppi.forEach((_, b) => io.observe(b));

  // prima e dopo: trascina, oppure i pulsanti Prima e Dopo; la prima volta la maniglia accenna il movimento
  $$('.confronto').forEach((c) => {
    const r = $('input', c);
    const metti = (v) => { c.style.setProperty('--x', v + '%'); r.value = v; };
    r.addEventListener('input', () => metti(r.value));
    const pulsanti = c.parentElement.querySelector('.pd-pulsanti');
    if (pulsanti) $$('button', pulsanti).forEach((b) => b.addEventListener('click', () => {
      const fine = Number(b.dataset.v), inizio = Number(r.value), t0 = performance.now();
      $$('button', pulsanti).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (ridotto) return metti(fine);
      const passo = (t) => { const k = Math.min((t - t0) / 450, 1), e = 1 - Math.pow(1 - k, 3); metti(inizio + (fine - inizio) * e); if (k < 1) requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    }));
    if (ridotto) return;
    const o = new IntersectionObserver((v) => { if (v[0].isIntersecting) { o.disconnect(); let t0 = null;
      const passo = (t) => { t0 ??= t; const k = Math.min((t - t0) / 1600, 1); metti(50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k)); if (k < 1) requestAnimationFrame(passo); };
      setTimeout(() => requestAnimationFrame(passo), 500); } }, { threshold: 0.6 });
    o.observe(c);
  });

  // domande a fisarmonica: details nativi, ne resta aperta una sola per gruppo
  $$('.domande').forEach((g) => $$('details', g).forEach((d) => d.addEventListener('toggle', () => { if (d.open) $$('details', g).forEach((x) => { if (x !== d) x.open = false; }); })));

  // galleria a tutto schermo
  const lb = $('#galleria-piena');
  if (lb) {
    const foto = $$('[data-piena]'); let i = 0, ritorno = null;
    const img = $('img', lb), dida = $('.lb-dida', lb), conta = $('.lb-conta', lb);
    const mostra = (n) => { i = (n + foto.length) % foto.length; const f = foto[i]; img.src = f.dataset.piena; img.alt = f.querySelector('img')?.alt || ''; dida.textContent = f.dataset.dida || ''; conta.textContent = (i + 1) + ' / ' + foto.length; };
    const apri = (n) => { ritorno = document.activeElement; mostra(n); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-chiudi', lb).focus(); };
    const chiudi = () => { lb.hidden = true; document.body.style.overflow = ''; ritorno?.focus(); };
    foto.forEach((f, n) => f.addEventListener('click', () => apri(n)));
    $('.lb-chiudi', lb).addEventListener('click', chiudi);
    $('.lb-prec', lb).addEventListener('click', () => mostra(i - 1));
    $('.lb-succ', lb).addEventListener('click', () => mostra(i + 1));
    addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'Escape') chiudi(); if (e.key === 'ArrowLeft') mostra(i - 1); if (e.key === 'ArrowRight') mostra(i + 1); });
    let x0 = null; lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) mostra(i + (dx < 0 ? 1 : -1)); x0 = null; });
  }

  // preventivo sposa: compone il messaggio WhatsApp (nell'anteprima lo mostra senza inviarlo)
  const mod = $('#preventivo-form');
  if (mod) mod.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (n) => (mod.elements[n]?.value || '').trim();
    const err = []; $$('.errore', mod).forEach((x) => { x.hidden = true; });
    $$('[aria-invalid]', mod).forEach((x) => x.removeAttribute('aria-invalid'));
    const segnala = (n, msg) => { const c = mod.elements[n]; c.setAttribute('aria-invalid', 'true'); const p = $('#e-' + n); p.textContent = msg; p.hidden = false; err.push(c); };
    if (!v('nome')) segnala('nome', 'Scrivi il tuo nome.');
    const d = v('data') ? new Date(v('data') + 'T00:00:00') : null, oggi = new Date(); oggi.setHours(0, 0, 0, 0);
    if (!d) segnala('data', 'Scegli la data del matrimonio.'); else if (d < oggi) segnala('data', 'La data è già passata: controlla l\'anno.');
    if (!v('luogo')) segnala('luogo', 'Scrivi dove ti prepari.');
    if (err.length) { err[0].focus(); return; }
    const data = d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    const righe = ['Ciao Alessandra, sono ' + v('nome') + '. Vorrei un preventivo per il make-up sposa.', '', 'Data: ' + data, 'Dove mi preparo: ' + v('luogo'), 'Persone da truccare: ' + v('persone'), 'Prova trucco: ' + v('prova')];
    if (v('note')) righe.push('Note: ' + v('note'));
    righe.push('', 'Mi dici se la data è libera?');
    const testo = righe.join('\n');
    const esito = $('#esito-preventivo'); $('pre', esito).textContent = testo;
    if (document.body.dataset.wa) $('a.bottone', esito).href = 'https://wa.me/' + document.body.dataset.wa + '?text=' + encodeURIComponent(testo); esito.hidden = false; esito.scrollIntoView({ behavior: ridotto ? 'auto' : 'smooth', block: 'center' }); $('h3', esito).focus();
  });

  // sposa: dalla data delle nozze, quando fare la prima seduta delle sopracciglia (due o tre mesi prima)
  const sData = $('#s-data'), sEsito = $('#s-esito');
  if (sData && sEsito) ['input', 'change'].forEach((ev) => sData.addEventListener(ev, () => {
    if (!sData.value) { sEsito.hidden = true; return; }
    const nozze = new Date(sData.value + 'T00:00:00'), oggi = new Date(); oggi.setHours(0, 0, 0, 0);
    const meno = (m) => { const d = new Date(nozze); d.setMonth(d.getMonth() - m); return d; };
    const f = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    const dal = meno(3), al = meno(2);
    if (nozze < oggi) sEsito.textContent = 'La data è già passata: controlla l\'anno.';
    else if (al < oggi) sEsito.textContent = 'Per le sopracciglia permanenti il tempo è poco: scrivimi e vediamo insieme.';
    else if (dal < oggi) sEsito.textContent = 'La prima seduta delle sopracciglia va fissata entro il ' + f(al) + '.';
    else sEsito.textContent = 'La prima seduta delle sopracciglia va fissata tra il ' + f(dal) + ' e il ' + f(al) + '.';
    sEsito.hidden = false;
    const pData = $('#p-data'); if (pData && !pData.value && nozze >= oggi) pData.value = sData.value;
  }));

  // scorrimento: frase, collage, barra in basso. Un solo ascoltatore.
  const collage = $('#collage'), barra = $('#barra');
  const avanz = (el, a, b) => { const r = el.getBoundingClientRect(), h = innerHeight; return Math.min(Math.max((h * a - r.top) / (h * (a - b)), 0), 1); };
  let attesa = false;
  const aggiorna = () => {
    attesa = false;
    if (!ridotto) {
      if (collage) collage.style.setProperty('--s', (-(collage.getBoundingClientRect().top - innerHeight / 2) / innerHeight).toFixed(3));
      if (frase) { const n = Math.round(avanz(frase, 0.9, 0.35) * parole.length); parole.forEach((w, i) => w.classList.toggle('on', i < n)); }
    }
    if (barra) barra.classList.toggle('su', scrollY > innerHeight * 0.4 || !document.querySelector('.apertura'));
  };
  addEventListener('scroll', () => { if (!attesa) { attesa = true; requestAnimationFrame(aggiorna); } }, { passive: true });
  addEventListener('resize', aggiorna); aggiorna();
})();
