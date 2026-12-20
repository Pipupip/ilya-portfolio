/* ============================================================
   MAISON SILLAGE — shared UI behaviour (all pages)
   header, mobile menu, reveals, cursor, form, hero word fade
   ============================================================ */
(() => {
  const header = document.getElementById('nav');
  const burger = document.getElementById('burger');
  const page = document.body.dataset.page || '';

  // header solid on scroll
  const onScroll = () => {
    if (header) header.classList.toggle('solid', window.scrollY > 42);
    const hw = document.querySelector('.hero-word');
    if (hw && page === 'home') {
      const k = Math.min(1, window.scrollY / (innerHeight * 1.15));
      hw.style.opacity = String(Math.max(0, 1 - k * 1.6));
      hw.style.letterSpacing = (0.06 + k * 0.05).toFixed(3) + 'em';
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // mobile menu
  if (burger && header) {
    burger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = header.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('#nav nav a').forEach(a => a.addEventListener('click', () => {
      header.classList.remove('open'); burger.setAttribute('aria-expanded', 'false');
    }));
    document.addEventListener('click', (e) => {
      if (header.classList.contains('open') && !header.contains(e.target)) {
        header.classList.remove('open'); burger.setAttribute('aria-expanded', 'false');
      }
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('open')) { header.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  // reveals
  const reveals = [...document.querySelectorAll('.reveal')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  // custom cursor (fine pointers only)
  const cur = document.getElementById('cur');
  if (cur && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    addEventListener('pointermove', (e) => {
      cur.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
      cur.classList.add('on');
    });
    document.addEventListener('pointerover', (e) => {
      const hot = e.target.closest && e.target.closest('a,button,input,select,textarea,.tcard');
      cur.classList.toggle('hot', !!hot);
    });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
  }

  // contact form
  const form = document.getElementById('contactForm');
  if (form) {
    const params = new URLSearchParams(location.search);
    const pre = params.get('parfum');
    const sel = form.querySelector('#f-interest');
    if (pre && sel) {
      const map = { fumee: 'fumee', rose: 'rose', iris: 'iris' };
      if (map[pre]) sel.value = map[pre];
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (form.querySelector('#f-name').value || '').trim();
      const mail = (form.querySelector('#f-mail').value || '').trim();
      const thanks = document.getElementById('thanks');
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
        thanks.textContent = 'Пожалуйста, укажите имя и корректный e-mail.';
        thanks.classList.add('on');
        return;
      }
      thanks.textContent = `Merci, ${name}. Мы ответим в течение одного рабочего дня — след уже начался.`;
      thanks.classList.add('on');
      form.reset();
    });
  }

  // footer year
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = '2026'; });
})();
