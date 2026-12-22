import { CASES } from './cases.js';

export function initUI() {
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { threshold: 0.14 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('solid', window.scrollY > 40);
  }, { passive: true });

  const navLinks = [...document.querySelectorAll('header nav a')];
  const dots = [...document.querySelectorAll('.side.right .dot')];
  const secNum = document.getElementById('secNum');
  const sections = [...document.querySelectorAll('section')];
  const spy = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) {
        const id = '#' + e.target.id;
        navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === id));
        const idx = Number(e.target.dataset.sec || 0);
        dots.forEach((d, i) => d.classList.toggle('on', i === idx));
        if (secNum) secNum.textContent = `0${idx + 1} / 0${sections.length}`;
      }
    });
  }, { threshold: 0.45 });
  sections.forEach(s => spy.observe(s));
  dots.forEach(d => d.addEventListener('click', () => {
    const target = sections[Number(d.dataset.i)];
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  }));

  function applyCaseUI(i) {
    const c = CASES[i];
    document.documentElement.style.setProperty('--accent', c.accent);
    document.documentElement.style.setProperty('--accent-rgb', c.rgb);
    document.getElementById('workBgNum').textContent = c.num;
    document.getElementById('workKicker').textContent = c.kicker;
    document.getElementById('workTitle').innerHTML = `${c.titleA}<i>${c.titleB}</i>`;
    document.getElementById('workTagline').textContent = c.tagline;
    document.getElementById('workDesc').textContent = c.desc;
    document.getElementById('workMetric').textContent = c.metric;
    document.getElementById('workMetricLabel').textContent = c.metricLabel;
    document.getElementById('specRole').textContent = c.role;
    document.getElementById('specStack').textContent = c.stack;
    document.getElementById('specDeliver').textContent = c.deliver;
    document.getElementById('specTiming').textContent = c.timing;
    document.querySelectorAll('.spec-bars span').forEach((el, idx) => el.classList.toggle('on', idx < c.bars));
    document.querySelectorAll('.case-btn').forEach((b, idx) => b.classList.toggle('active', idx === i));
    if (window.__ml) window.__ml.case = i;
    document.dispatchEvent(new CustomEvent('casechange', { detail: c }));
  }
  document.querySelectorAll('.case-btn').forEach(btn => {
    btn.addEventListener('click', () => applyCaseUI(Number(btn.dataset.case)));
  });
  applyCaseUI(0);

  const speedInput = document.getElementById('speed');
  const speedOut = document.getElementById('speedOut');
  const orbitOut = document.getElementById('orbitOut');
  function updateSlider() {
    const v = Number(speedInput.value) / 100;
    speedInput.style.setProperty('--v', `${speedInput.value}%`);
    speedOut.textContent = `${speedInput.value}%`;
    orbitOut.textContent = Math.round(60 + v * 210);
    if (window.__ml) window.__ml.speed = v;
    document.dispatchEvent(new CustomEvent('speedchange', { detail: { speed: v } }));
  }
  speedInput.addEventListener('input', updateSlider);
  updateSlider();
}