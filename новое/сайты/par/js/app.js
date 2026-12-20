/* ПАР — концепт лендинга кофейни. Всё на клиенте: демо-бронь, меню-табы, статус «открыто». */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;
  html.classList.add('js');

  const BOOK_KEY = 'par_bookings_v1';
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const DAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

  /* ---------------- часы работы ---------------- */
  function hoursFor(d) {
    const day = d.getDay();
    const weekend = day === 0 || day === 6;
    const today = weekend ? [9, 23] : [8, 22];
    const next = new Date(d.getTime());
    next.setDate(next.getDate() + 1);
    const nextW = next.getDay() === 0 || next.getDay() === 6;
    return { today, tomorrow: nextW ? [9, 23] : [8, 22], openNow: d.getHours() >= today[0] && d.getHours() < today[1] };
  }
  const pad = n => (n < 10 ? '0' : '') + n;
  function refreshStatus() {
    const d = new Date();
    const h = hoursFor(d);
    const text = h.openNow
      ? 'сейчас открыто · до ' + pad(h.today[1]) + ':00'
      : 'закрыто · откроемся в ' + pad(h.tomorrow[0]) + ':00';
    ['#openStatus', '#openStatusM'].forEach(sel => {
      const el = $(sel);
      if (!el) return;
      el.classList.toggle('closed', !h.openNow);
      const span = el.querySelector('span:last-child');
      if (span) span.textContent = text;
    });
  }

  /* ---------------- меню-бургер ---------------- */
  const mnav = $('#mnav'), burger = $('#burger');
  function openMnav() {
    mnav.classList.add('open');
    mnav.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    html.classList.add('lock');
  }
  function closeMnav() {
    if (!mnav.classList.contains('open')) return;
    mnav.classList.remove('open');
    mnav.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    html.classList.remove('lock');
  }
  burger.addEventListener('click', () => { if (mnav.classList.contains('open')) closeMnav(); else openMnav(); });
  $$('#mnav a').forEach(a => a.addEventListener('click', closeMnav));
  document.addEventListener('click', e => {
    if (mnav.classList.contains('open') && !e.target.closest('.hdr')) closeMnav();
  });

  /* ---------------- табы меню ---------------- */
  const tabs = $$('.tabs .tab');
  const panels = $$('.panels .panel');
  function selectTab(tab, focus) {
    const key = tab.dataset.tab;
    tabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(p => {
      const on = p.dataset.panel === key;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', e => {
      let ni = -1;
      if (e.key === 'ArrowRight') ni = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') ni = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') ni = 0;
      else if (e.key === 'End') ni = tabs.length - 1;
      if (ni >= 0) { e.preventDefault(); selectTab(tabs[ni], true); }
    });
  });

  /* ---------------- форма брони ---------------- */
  const form = $('#bookForm'), done = $('#bookDone');
  const timeSel = $('#bTime'), dateInp = $('#bDate');

  (function fillTimes() {
    let html2 = '';
    for (let m = 8 * 60; m <= 21 * 60 + 30; m += 30) {
      const v = pad(Math.floor(m / 60)) + ':' + pad(m % 60);
      html2 += '<option value="' + v + '">' + v + '</option>';
    }
    timeSel.innerHTML = html2;
    timeSel.value = '10:00';
  })();

  const isoDate = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function setDateDefaults() {
    const now = new Date();
    dateInp.min = isoDate(now);
    if (!dateInp.value || dateInp.value < isoDate(now)) dateInp.value = isoDate(now);
    if (timeSel.value < '08:00' || timeSel.value > '21:30') timeSel.value = '10:00';
  }
  setDateDefaults();

  function fmtPhone(raw) {
    let d = raw.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    let out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 5) out += ') ' + d.slice(4, 7);
    if (d.length >= 8) out += '-' + d.slice(7, 9);
    if (d.length >= 10) out += '-' + d.slice(9, 11);
    return out;
  }
  function setErr(id, msg) {
    const el = $('#' + id), err = $('#' + id + 'Err');
    if (el) {
      el.classList.toggle('invalid', !!msg);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    if (err) err.textContent = msg || '';
  }

  function datePretty(iso) {
    const p = iso.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + DAYS[d.getDay()];
  }
  function guestsLabel(n) {
    n = +n;
    if (n === 1) return '1 гость';
    if (n >= 2 && n <= 4) return n + ' гостя';
    return n + ' гостей';
  }

  function validate() {
    const now = new Date();
    const today = isoDate(now);
    const rules = [
      ['bName', el => el.value.trim().length >= 2 ? '' : 'Напишите, как к вам обращаться'],
      ['bPhone', el => el.value.replace(/\D/g, '').length === 11 ? '' : 'Введите телефон: +7 (___) ___-__-__'],
      ['bDate', el => !el.value ? 'Выберите дату' : (el.value < today ? 'Эта дата уже прошла — выберите сегодня или позже' : '')],
      ['bTime', el => el.value ? '' : 'Выберите время'],
      ['bZone', el => el.value ? '' : 'Выберите место']
    ];
    let firstBad = null;
    rules.forEach(r => {
      const el = $('#' + r[0]);
      const msg = r[1](el);
      setErr(r[0], msg);
      if (msg && !firstBad) firstBad = el;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  function booking() {
    if (!validate()) return;
    const name = $('#bName').value.trim();
    const phone = $('#bPhone').value.trim();
    const date = dateInp.value;
    const time = timeSel.value;
    const guests = +$('#bGuests').value;
    const zone = $('#bZone').value;
    const note = $('#bNote').value.trim();
    const data = { name, phone, date, time, guests, zone, note, at: new Date().toISOString() };

    const sum = [];
    sum.push('<b>' + escapeHTML(name) + '</b> · ' + guestsLabel(guests) + ' · ' + escapeHTML(zone.toLowerCase()));
    sum.push(datePretty(date) + ' в ' + time);
    sum.push('Телефон для подтверждения: ' + escapeHTML(phone));
    if (note) sum.push('Пожелания: ' + escapeHTML(note));
    $('#doneSummary').innerHTML = sum.join('<br>');

    try {
      let prev = [];
      try { prev = JSON.parse(localStorage.getItem(BOOK_KEY) || '[]'); } catch (e) { prev = []; }
      if (!Array.isArray(prev)) prev = [];
      prev.push(data);
      localStorage.setItem(BOOK_KEY, JSON.stringify(prev.slice(-8)));
    } catch (e) { /* приватный режим */ }

    form.hidden = true;
    done.hidden = false;
    toast('Заявка на бронь принята — это демо');
    done.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
    window.__par.lastBooking = data;
  }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  form.addEventListener('submit', e => { e.preventDefault(); booking(); });
  $('#bPhone').addEventListener('input', e => {
    const pos = e.target.value.length;
    e.target.value = fmtPhone(e.target.value);
    if (e.target.classList.contains('invalid') && e.target.value.replace(/\D/g, '').length === 11) setErr('bPhone', '');
    void pos;
  });
  ['bName', 'bDate', 'bTime', 'bZone'].forEach(id => {
    const el = $('#' + id);
    el.addEventListener('input', () => { if (el.classList.contains('invalid')) setErr(id, ''); });
    el.addEventListener('change', () => { if (el.classList.contains('invalid')) setErr(id, ''); });
  });
  $('#bookAgain').addEventListener('click', () => {
    form.reset();
    setErr('bName', ''); setErr('bPhone', ''); setErr('bDate', ''); setErr('bTime', ''); setErr('bZone', '');
    setDateDefaults();
    timeSel.value = '10:00';
    done.hidden = true;
    form.hidden = false;
    $('#bName').focus();
  });

  /* ---------------- тост ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ---------------- escape ---------------- */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMnav();
  });

  /* ---------------- появление блоков ---------------- */
  const revealEls = $$('.rv');
  if (REDUCED || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  /* ---------------- запуск ---------------- */
  refreshStatus();
  setInterval(refreshStatus, 60000);

  window.__par = {
    refreshStatus, selectTab, validate, booking, closeMnav,
    lastBooking: null, isoDate, fmtPhone
  };
})();
