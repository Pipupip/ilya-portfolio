/* NOIR COLA — интерфейс страницы: меню, точки разделов, фон, курсор, ползунок.
   3D-банка подключается отдельным модулем gl.js; если WebGL недоступен,
   страница остаётся рабочей и показывает статичную CSS-банку. */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const header = $('#nav');

  // ---------- появление блоков ----------
  const reveals = $$('.reveal');
  const io = new IntersectionObserver((es) => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  reveals.forEach(el => io.observe(el));

  // ---------- активный раздел: меню, точки, фон ----------
  const secs = $$('main section');
  const navLinks = $$('header nav a');
  const dots = $$('#dots .dot');
  const secNum = $('#secNum');
  const bgEl = $('#bg');
  const BG_D = [
    'radial-gradient(60% 46% at 50% 46%,rgba(255,43,38,.16),rgba(255,43,38,0) 70%), #060606',
    'radial-gradient(120% 90% at 50% 40%, #e3261f 0%, #cf1b1b 48%, #8f0f14 100%)',
    'linear-gradient(115deg, #070707 0%, #070707 52%, #14090a 100%)',
    'linear-gradient(245deg, #070707 0%, #070707 50%, #0a1016 100%)',
    '#050505',
  ];
  const BG_M = [
    'radial-gradient(80% 40% at 50% 34%,rgba(255,43,38,.18),rgba(255,43,38,0) 70%), #060606',
    'radial-gradient(120% 90% at 50% 30%, #e3261f 0%, #cf1b1b 48%, #8f0f14 100%)',
    'linear-gradient(180deg, #070707 0%, #070707 46%, #14090a 100%)',
    'linear-gradient(180deg, #070707 0%, #070707 46%, #0a1016 100%)',
    '#050505',
  ];
  const isMobile = () => innerWidth < 900;
  let activeSec = -1;
  function applyBg(i) {
    if (bgEl) bgEl.style.background = (isMobile() ? BG_M : BG_D)[i] || BG_D[0];
  }
  function setActive(i) {
    if (i === activeSec || !secs[i]) return;
    activeSec = i;
    applyBg(i);
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + secs[i].id));
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    if (secNum) secNum.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(secs.length).padStart(2, '0');
  }
  const io2 = new IntersectionObserver((es) => {
    es.forEach(e => { if (e.isIntersecting) setActive(secs.indexOf(e.target)); });
  }, { threshold: 0.5, rootMargin: '-10% 0px -10% 0px' });
  secs.forEach(s => io2.observe(s));
  dots.forEach(d => d.addEventListener('click', () => {
    const s = secs[+d.dataset.i];
    if (s) s.scrollIntoView({ behavior: 'smooth' });
  }));
  setActive(0);

  // ---------- липкая шапка ----------
  const onScroll = () => { if (header) header.classList.toggle('solid', window.scrollY > 40); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- курсор ----------
  const cur = $('#cur');
  if (cur) {
    addEventListener('pointermove', (e) => {
      cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; cur.classList.add('on');
    });
    document.addEventListener('pointerover', (e) => {
      const hot = e.target.closest && e.target.closest('a,button,input,.flav,#frost');
      cur.classList.toggle('hot', !!hot);
    });
  }

  // ---------- ползунок конденсата ----------
  const frost = $('#frost');
  const tempOut = $('#tempOut');
  function onFrost() {
    if (!frost) return;
    const v = +frost.value;
    frost.style.setProperty('--v', v + '%');
    if (tempOut) tempOut.textContent = '−' + Math.round((v / 100) * 18) + '°C';
    dispatchEvent(new Event('noir:frost'));
  }
  if (frost) {
    frost.addEventListener('input', onFrost);
    onFrost();
  }

  // ---------- 3D-банка (модуль Three.js) ----------
  let glApi = null;
  function bootGL() {
    let ok = false;
    try { const t = document.createElement('canvas'); ok = !!(t.getContext('webgl2') || t.getContext('webgl')); } catch (e) { ok = false; }
    if (!ok) { html.classList.add('gl-off'); return; }
    import('./gl.js').then((m) => {
      glApi = m.bootNoir();
      if (!glApi) { html.classList.add('gl-off'); return; }
      if (frost) onFrost();
    }).catch((err) => {
      console.warn('Noir 3D failed to load', err);
      html.classList.add('gl-off');
    });
  }
  bootGL();
})();
