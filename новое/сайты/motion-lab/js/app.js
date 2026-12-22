import { initUI } from './ui.js';
import { initScene } from './scene.js';

function boot() {
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  window.__ml = { ready: false, gl: 'pending', lenis: false, reduced: reduceMotion, case: 0, speed: 0.5 };

  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // Smooth wheel scrolling is a motion enhancement: skip it when the user asks for reduced motion.
    if (window.Lenis && !reduceMotion) {
      try {
        const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
        window.__ml.lenis = true;
      } catch (e) {
        window.__ml.lenis = false;
      }
    }
  }

  initUI();
  initScene();
  window.__ml.ready = true;
  window.__mlReady = true;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
