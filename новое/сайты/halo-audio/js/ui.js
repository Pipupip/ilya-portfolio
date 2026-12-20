/* ============================================================
   HALO ONE — interface layer (no WebGL needed).
   Wires navigation, reveals, cursor, volume dial, finishes and
   the reservation dialog. The 3D speaker is loaded separately
   (js/app.js) only when WebGL is available; otherwise a static
   CSS speaker takes its place and everything else keeps working.
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const html = document.documentElement;

  // shared state read by js/app.js once the 3D module boots
  const uiState = window.__haloUI = { finish: 0, levelT: 0.72 };

  const header = $('#nav'), burger = $('#burger');
  const menu = $('#menu');
  const navLinks = $$('header nav a[href^="#"]').filter(a => !a.closest('.menu-extra'));
  const dots = $$('#dots .dot');
  const secNum = $('#secNum');
  const secs = $$('main section');

  function closeMenu() {
    if (!header) return;
    header.classList.remove('open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }
  if (burger) burger.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  if (menu) menu.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  // ---------- reveals ----------
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.05 });
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }

  // ---------- custom cursor ----------
  const cur = $('#cur');
  if (cur) {
    addEventListener('pointermove', (e) => {
      cur.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
      cur.classList.add('on');
    });
    document.addEventListener('pointerover', (e) => {
      const hot = e.target && e.target.closest && e.target.closest('a,button,input,select,.fin');
      cur.classList.toggle('hot', !!hot);
    });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  }

  // ---------- volume dial ----------
  const vol = $('#vol'), volOut = $('#volOut'), dbOut = $('#dbOut');
  function onVol() {
    const v = +vol.value;
    uiState.levelT = v / 100;
    if (volOut) volOut.textContent = String(v);
    vol.style.setProperty('--v', v + '%');
    if (dbOut) dbOut.textContent = v === 0 ? '−∞ dB' : (20 * Math.log10(v / 100)).toFixed(1).replace('-', '−') + ' dB';
    if (window.__halo) window.__halo.state.levelT = v / 100;
  }
  if (vol) { vol.addEventListener('input', onVol); onVol(); }

  // ---------- finishes ----------
  // name + ambient glow per finish (matches FIN in js/app.js)
  const FIN = [
    { name: 'Graphite', g1: 'rgba(255,176,87,.10)', g2: 'rgba(120,170,255,.05)' },
    { name: 'Ember', g1: 'rgba(255,122,60,.13)', g2: 'rgba(255,176,87,.04)' },
    { name: 'Glacier', g1: 'rgba(155,212,255,.11)', g2: 'rgba(255,255,255,.04)' },
  ];
  const finBtns = $$('.fin');
  function setFinish(i) {
    i = clamp(i | 0, 0, FIN.length - 1);
    uiState.finish = i;
    if (window.__halo) window.__halo.state.finish = i;
    finBtns.forEach((b, k) => {
      const on = k === i; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
    html.style.setProperty('--g1', FIN[i].g1);
    html.style.setProperty('--g2', FIN[i].g2);
    const sel = $('#rFinish'); if (sel) sel.value = String(i);
  }
  finBtns.forEach(b => b.addEventListener('click', () => setFinish(+b.dataset.fin)));
  uiState.setFinish = setFinish;
  setFinish(0);

  // ---------- reservation dialog ----------
  const dlg = $('#reserve'), form = $('#reserveForm'), emailIn = $('#rEmail'), errEl = $('#rErr');
  const formWrap = $('#reserveFormWrap'), doneWrap = $('#reserveDone'), rCode = $('#rCode'), rSummary = $('#rSummary');
  function openReserve() {
    if (!dlg) return;
    formWrap.hidden = false; doneWrap.hidden = true;
    if (form) form.reset();
    if (errEl) errEl.textContent = '';
    if (emailIn) emailIn.classList.remove('bad');
    const sel = $('#rFinish'); if (sel) sel.value = String(uiState.finish);
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  $$('[data-reserve]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); closeMenu(); openReserve(); }));
  if (dlg) {
    $$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const em = (emailIn.value || '').trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em);
    if (!ok) {
      emailIn.classList.add('bad'); errEl.textContent = 'Please enter a valid email address.'; emailIn.focus(); return;
    }
    emailIn.classList.remove('bad'); errEl.textContent = '';
    const fi = +($('#rFinish').value || 0) || 0;
    let h = 2166136261;
    const seed = em + '|' + fi + '|' + Date.now();
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    rCode.textContent = 'H1-' + (h >>> 0).toString(36).toUpperCase().slice(-4).padStart(4, '0');
    rSummary.textContent = FIN[fi].name + ' · ' + em;
    formWrap.hidden = true; doneWrap.hidden = false;
    setFinish(fi);
  });

  const yr = $('#yr'); if (yr) yr.textContent = String(new Date().getFullYear());

  // ---------- active chapter (nav links, dots, counter) ----------
  let active = -1;
  function computeActive() {
    const mid = innerHeight * 0.5;
    let best = 0, bd = Infinity;
    secs.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height * 0.5 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function setActive(i) {
    if (i === active) return;
    active = i;
    const sec = secs[i]; if (!sec) return;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + sec.id));
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (secNum) secNum.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(secs.length).padStart(2, '0');
    document.body.dataset.sec = String(i);
  }
  function jumpTo(i) {
    i = clamp(i | 0, 0, secs.length - 1);
    if (window.__halo && typeof window.__halo.jump === 'function' && window.__halo.entries.length) {
      window.__halo.jump(i);
    } else {
      const s = secs[i]; if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  dots.forEach(d => d.addEventListener('click', () => jumpTo(+d.dataset.i)));

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (header) header.classList.toggle('solid', window.scrollY > 30);
      setActive(computeActive());
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  onScroll();
  setActive(computeActive());

  // ---------- 3D boot (or graceful static fallback) ----------
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  function fallbackStub() {
    return {
      entries: [], state: uiState,
      jump(i) { const s = secs[clamp(i | 0, 0, secs.length - 1)]; if (s) window.scrollTo(0, s.offsetTop); },
    };
  }
  if (!hasWebGL()) {
    html.classList.add('gl-off');
    window.__halo = fallbackStub();
    return;
  }
  const s = document.createElement('script');
  s.type = 'module';
  s.src = 'js/app.js';
  s.onerror = () => { html.classList.add('gl-off'); if (!window.__halo) window.__halo = fallbackStub(); };
  document.head.appendChild(s);
  // if the module somehow never boots, degrade to the static speaker after a grace period
  setTimeout(() => {
    if (window.__haloReady) return;
    html.classList.add('gl-off');
    if (!window.__halo) window.__halo = fallbackStub();
  }, 7000);
})();
