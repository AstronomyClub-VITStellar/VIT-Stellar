import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Same curve as GSAP's "slow(0.15, 0.6)" ease, written out so we don't need
// the separate gsap/EasePack import.
const slowMo = (linearRatio = 0.15, power = 0.6) => {
  const p1 = (1 - linearRatio) / 2;
  const p3 = p1 + linearRatio;
  return (t) => {
    const r = t + (0.5 - t) * power;
    if (t < p1) { const q = 1 - t / p1; return r - q * q * q * q * r; }
    if (t > p3) { const q = (t - p3) / p1; return r + (t - r) * q * q * q * q; }
    return r;
  };
};
const CARDS_EASE = slowMo(0.15, 0.6);

// Timeline tuning (arbitrary "units"; section height is derived from them)
const START_DELAY = 0.3;          // tiny lead-in before the first card
const CARDS_DURATION = 0.9 * 5;   // how long one card takes to cross
const CARDS_STAGGER = 0.32 * 5;   // gap between cards
const SVH_PER_UNIT = 36;          // scroll length per timeline unit
const SVH_PER_UNIT_MOBILE = 32;

function timelineLength(count) {
  return START_DELAY + CARDS_DURATION + Math.max(count - 1, 0) * CARDS_STAGGER;
}

export function sectionHeightSvh(count, isMobile) {
  return timelineLength(count) * (isMobile ? SVH_PER_UNIT_MOBILE : SVH_PER_UNIT);
}

/**
 * Drives the section. `el` is the .pj-s root, `scroller` is the element that
 * actually scrolls (Stellar scrolls inside .tg-landing, not the window).
 * Returns a destroy() function.
 */
export function createProjects(el, scroller) {
  const works = [...el.querySelectorAll('.js-work')].map((w) => ({ el: w, progress: 1, playing: false }));

  let tl = null;
  let scrub = null;
  let rafId = 0;
  let renderedProgress = 0;
  let targetProgress = 0;
  let lastFrameAt = 0;
  let lastWidth = window.innerWidth;
  let destroyed = false;

  const isMobile = () => window.matchMedia('(max-width: 768px)').matches;

  const applyWork = (w) => {
    w.el.style.setProperty('--progress', String(w.progress));
    const out = w.progress >= 1 || w.progress <= -1;
    if (out && w.playing) { w.playing = false; w.el.classList.remove('is-inview'); }
    else if (!out && !w.playing) { w.playing = true; w.el.classList.add('is-inview'); }
  };

  const setWorks = () => {
    works.forEach((w, i) => {
      w.el.style.setProperty('--size', String(0.8 + Math.random() * 0.4));
      w.el.style.setProperty('--y', String((0.5 + Math.random() * 0.5) * (i % 2 ? -1 : 1)));
      applyWork(w);
    });
  };

  const renderSmoothed = (now) => {
    rafId = 0;
    if (!tl || destroyed) { lastFrameAt = 0; return; }
    const delta = lastFrameAt ? Math.min((now - lastFrameAt) / 1000, 0.05) : 1 / 60;
    lastFrameAt = now;
    const diff = targetProgress - renderedProgress;
    if (Math.abs(diff) <= 0.0001) {
      renderedProgress = targetProgress;
      tl.progress(renderedProgress, false);
      lastFrameAt = 0;
      return;
    }
    const ease = 1 - Math.exp(-delta / 0.08);
    renderedProgress += Math.sign(diff) * Math.min(Math.abs(diff * ease), Math.abs(diff));
    tl.progress(renderedProgress, false);
    if (Math.abs(targetProgress - renderedProgress) > 0.0001) rafId = requestAnimationFrame(renderSmoothed);
    else lastFrameAt = 0;
  };

  const build = () => {
    if (tl) { tl.kill(); tl = null; }
    if (scrub) { scrub.kill(); scrub = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    lastFrameAt = 0; targetProgress = 0; renderedProgress = 0;

    el.style.setProperty('--height', `${sectionHeightSvh(works.length, isMobile())}svh`);
    works.forEach((w) => { w.progress = 1; });
    setWorks();

    tl = gsap.timeline({ paused: true });
    tl.fromTo(
      works,
      { progress: 1 },
      {
        progress: -1,
        duration: CARDS_DURATION,
        ease: CARDS_EASE,
        stagger: CARDS_STAGGER,
        onUpdate: () => works.forEach(applyWork),
      },
      START_DELAY
    );

    scrub = ScrollTrigger.create({
      trigger: el,
      scroller,               // Stellar scrolls inside .tg-landing
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        targetProgress = self.progress;
        if (!rafId) rafId = requestAnimationFrame(renderSmoothed);
      },
      onRefresh: (self) => {
        targetProgress = renderedProgress = self.progress;
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        lastFrameAt = 0;
        tl.progress(self.progress, false);
        works.forEach(applyWork);
      },
    });
  };

  const onResize = () => {
    const w = window.innerWidth;
    if (w === lastWidth) return;
    lastWidth = w;
    build();
    ScrollTrigger.refresh();
  };

  build();
  window.addEventListener('resize', onResize);
  // Images load after layout; re-measure once everything has settled
  const refreshLater = window.setTimeout(() => ScrollTrigger.refresh(), 400);

  return function destroy() {
    destroyed = true;
    window.clearTimeout(refreshLater);
    window.removeEventListener('resize', onResize);
    if (rafId) cancelAnimationFrame(rafId);
    if (scrub) scrub.kill();
    if (tl) tl.kill();
  };
}