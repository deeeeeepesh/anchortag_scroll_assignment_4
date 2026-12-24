/* ==========================================================================
   Progressive Industries — DOM layer
   Preloader, navigation, cursor, reveals, marquee, tilt, step tracking,
   page transitions, contact form. The WebGL layer lives in gl/main.js and
   reads from the shared state object.
   ========================================================================== */
import { state } from './state.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const body = document.body;

/* ---------- Viewport + scroll bookkeeping -------------------------------- */

function measure() {
  state.w = window.innerWidth;
  state.h = window.innerHeight;
  state.scrollMax = Math.max(1, document.documentElement.scrollHeight - state.h);
  state.emit('resize');
}

let lastY = 0;
function onScroll() {
  const y = window.scrollY || 0;
  state.scrollY = y;
  state.progress = clamp(y / state.scrollMax);

  const hero = $('[data-hero]');
  if (hero) state.heroT = clamp(y / Math.max(1, hero.offsetHeight - state.h * 0.25));

  body.classList.toggle('is-scrolled', y > 24);
  if (!body.classList.contains('menu-open')) {
    body.classList.toggle('nav-hidden', y > lastY + 6 && y > state.h * 0.6);
    if (y < lastY - 6) body.classList.remove('nav-hidden');
  }
  lastY = y;

  const bar = $('.progress .track i');
  if (bar) bar.style.height = `${state.progress * 100}%`;
  const pct = $('.progress [data-pct]');
  if (pct) pct.textContent = String(Math.round(state.progress * 100)).padStart(3, '0');

  trackSteps();
  trackStage();
  state.emit('scroll');
}

window.addEventListener('resize', measure, { passive: true });
window.addEventListener('scroll', onScroll, { passive: true });

/* ---------- Pointer -------------------------------------------------------- */

const cursor = $('.cursor');
const ring = $('.cursor-ring');
let cx = state.w / 2, cy = state.h / 2, rx = cx, ry = cy;

window.addEventListener('pointermove', (e) => {
  cx = e.clientX; cy = e.clientY;
  state.mx = (e.clientX / state.w) * 2 - 1;
  state.my = -((e.clientY / state.h) * 2 - 1);
  body.classList.remove('cursor-hidden');
}, { passive: true });

document.addEventListener('mouseleave', () => body.classList.add('cursor-hidden'));

if (state.pointerFine && cursor && ring) {
  body.classList.add('has-cursor');
  const hoverSel = 'a, button, [data-cursor]';
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest(hoverSel);
    body.classList.toggle('cursor-hover', !!t && !t.hasAttribute('data-cursor-view'));
    body.classList.toggle('cursor-view', !!(t && t.hasAttribute('data-cursor-view')));
    if (t && t.hasAttribute('data-cursor-view')) ring.firstElementChild.textContent = t.getAttribute('data-cursor-view') || 'View';
  });
  document.addEventListener('pointerout', (e) => {
    if (e.target.closest(hoverSel)) body.classList.remove('cursor-hover', 'cursor-view');
  });
  (function raf() {
    rx = lerp(rx, cx, 0.18); ry = lerp(ry, cy, 0.18);
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    requestAnimationFrame(raf);
  })();
}

/* ---------- Preloader ----------------------------------------------------- */

const loader = $('.loader');
function runLoader() {
  const countEl = $('.loader-count');
  const barEl = $('.loader-bar i');
  const started = performance.now();
  const minDuration = loader ? 1100 : 0;
  let shown = 0;

  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const glReady = new Promise((res) => {
    if (state.glReady) return res();
    state.on('gl-ready', res);
    setTimeout(res, 3500); // never block the page on a slow GPU
  });

  function tick(now) {
    const target = state.glReady ? 100 : 86;
    shown = Math.min(target, shown + (target - shown) * 0.08 + 0.6);
    if (countEl) countEl.textContent = `${String(Math.round(shown)).padStart(3, '0')} %`;
    if (barEl) barEl.style.width = `${shown}%`;
    if (!state.ready) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  Promise.all([fontsReady, glReady]).then(() => {
    const wait = Math.max(0, minDuration - (performance.now() - started));
    setTimeout(() => {
      if (countEl) countEl.textContent = '100 %';
      if (barEl) barEl.style.width = '100%';
      state.ready = true;
      body.classList.add('is-ready');
      state.emit('ready');
      measure();
      onScroll();
      // in case the page was restored with a scroll offset, run reveals
      revealObserver && $$('[data-reveal], .frame, .split-words, .rule').forEach((el) => revealObserver.observe(el));
    }, wait);
  });
}

/* ---------- Menu ------------------------------------------------------------ */

const menuToggle = $('.menu-toggle');
function setMenu(open) {
  body.classList.toggle('menu-open', open);
  body.classList.toggle('is-locked', open);
  menuToggle && menuToggle.setAttribute('aria-expanded', String(open));
  const menu = $('.menu');
  menu && menu.setAttribute('aria-hidden', String(!open));
}
menuToggle && menuToggle.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Reveal on scroll ------------------------------------------------- */

function splitWords(el) {
  if (el.dataset.split) return;
  el.dataset.split = '1';
  const walk = (node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part;
          w.appendChild(inner); frag.appendChild(w);
        });
        node.replaceChild(frag, child);
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains('w')) {
        walk(child);
      }
    });
  };
  walk(el);
  // stagger
  $$('.w > span', el).forEach((s, i) => { s.style.transitionDelay = `${Math.min(i * 0.035, 0.9)}s`; });
}

let revealObserver = null;
if ('IntersectionObserver' in window) {
  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in-view'); revealObserver.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
}
function initReveals() {
  $$('.split-words').forEach(splitWords);
  const targets = $$('[data-reveal], .frame, .split-words, .rule');
  if (!revealObserver || state.reducedMotion) { targets.forEach((el) => el.classList.add('in-view')); return; }
  targets.forEach((el) => revealObserver.observe(el));
}

/* ---------- Marquee ---------------------------------------------------------- */

function initMarquee() {
  $$('.marquee').forEach((m) => {
    const track = $('.marquee-track', m);
    if (!track) return;
    const items = Array.from(track.children);
    // duplicate until track is at least 2x viewport wide
    let guard = 0;
    while (track.scrollWidth < state.w * 2.2 && guard++ < 8) items.forEach((it) => track.appendChild(it.cloneNode(true)));
    const half = track.scrollWidth / 2;
    const speed = parseFloat(m.dataset.speed || '0.6');
    let x = 0, last = performance.now();
    (function raf(now) {
      const dt = Math.min(48, now - last); last = now;
      if (!state.reducedMotion) {
        x -= speed * (dt / 16.67) * (1 + Math.abs(state.vel || 0) * 0.02);
        if (-x >= half) x += half;
        track.style.transform = `translate3d(${x}px, 0, 0)`;
      }
      requestAnimationFrame(raf);
    })(last);
  });
}

/* ---------- Tilt cards -------------------------------------------------------- */

function initTilt() {
  if (!state.pointerFine) return;
  $$('[data-tilt]').forEach((card) => {
    let raf = 0, tx = 0, ty = 0, gx = 0, gy = 0;
    const apply = () => {
      tx = lerp(tx, gx, 0.15); ty = lerp(ty, gy, 0.15);
      card.style.transform = `perspective(1000px) rotateX(${ty}deg) rotateY(${tx}deg)`;
      if (Math.abs(tx - gx) > 0.01 || Math.abs(ty - gy) > 0.01) raf = requestAnimationFrame(apply); else raf = 0;
    };
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`); card.style.setProperty('--my', `${py * 100}%`);
      gx = (px - 0.5) * 10; gy = (0.5 - py) * 10;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    card.addEventListener('pointerleave', () => { gx = 0; gy = 0; if (!raf) raf = requestAnimationFrame(apply); });
  });
}

/* ---------- Step tracking (manufacturing process) ------------------------------ */

const stepsRoot = $('.steps[data-track]');
function trackSteps() {
  if (!stepsRoot) return;
  const steps = $$('.step', stepsRoot);
  if (!steps.length) return;
  const mid = state.h * 0.5;
  const rootRect = stepsRoot.getBoundingClientRect();
  const total = rootRect.height;
  const t = clamp((mid - rootRect.top) / Math.max(1, total));
  state.processT = t;
  const within = rootRect.top < state.h * 0.8 && rootRect.bottom > state.h * 0.2;
  stepsRoot.classList.toggle('is-tracking', within);
  let active = -1;
  steps.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    if (r.top <= mid && r.bottom >= mid) active = i;
  });
  if (active === -1) active = t <= 0 ? 0 : steps.length - 1;
  steps.forEach((s, i) => s.classList.toggle('is-active', i === active));
  state.activeStep = active;
}

/* ---------- Stage tracking (which named section is at the viewport centre) ---- */

const stages = $$('[data-stage]');
function trackStage() {
  if (!stages.length) return;
  const mid = state.h * 0.5;
  let best = null, bestT = 0;
  stages.forEach((s) => {
    const r = s.getBoundingClientRect();
    if (r.top <= mid && r.bottom >= mid) { best = s; bestT = clamp((mid - r.top) / Math.max(1, r.height)); }
  });
  if (!best) {
    // between sections: keep the last one above the centre
    stages.forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= mid) { best = s; bestT = 1; } });
  }
  if (!best) { best = stages[0]; bestT = 0; }
  state.stage = best.dataset.stage;
  state.stageT = bestT;
  // Darken the stage behind dense content so copy stays legible
  const DIM = { hero: 0, process: 0.3, cta: 0.15, location: 0.5, parts: 0.55, industries: 0.5, quality: 0.45, intro: 0.5 };
  let dim = DIM[state.stage] ?? 0.5;
  if (state.w < 900 && state.stage === 'hero') dim = 0.28;
  if (state.stage === 'hero') dim += state.heroT * 0.35;
  document.documentElement.style.setProperty('--dim', String(Math.min(0.7, dim)));
}

/* ---------- Page transitions ------------------------------------------------------ */

function initTransitions() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    if (a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    setMenu(false);
    body.classList.add('is-leaving');
    setTimeout(() => { location.href = url.href; }, state.reducedMotion ? 0 : 420);
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) body.classList.remove('is-leaving'); });
}

/* ---------- Contact form --------------------------------------------------------- */

function initForm() {
  const form = $('form[data-enquiry]');
  if (!form) return;
  const status = $('.form-status', form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const endpoint = form.dataset.endpoint;
    if (endpoint) {
      status.textContent = 'Sending…';
      try {
        const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        if (!res.ok) throw new Error(String(res.status));
        status.textContent = 'Thank you. We will get back to you shortly.';
        form.reset();
      } catch (err) {
        status.textContent = 'Could not send. Please email info@progindmfg.com';
      }
      return;
    }
    // No backend configured: hand the enquiry to the visitor's mail client.
    const to = form.dataset.to || 'info@progindmfg.com';
    const subject = encodeURIComponent(`Quote request from ${data.name || 'website visitor'}`);
    const bodyText = encodeURIComponent(
      `Name: ${data.name || ''}\nPhone: ${data.phone || ''}\nEmail: ${data.email || ''}\n\n${data.message || ''}`
    );
    status.textContent = 'Opening your mail client…';
    location.href = `mailto:${to}?subject=${subject}&body=${bodyText}`;
  });
}

/* ---------- Year, boot ------------------------------------------------------------- */

$$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

measure();
onScroll();
initReveals();
initMarquee();
initTilt();
initTransitions();
initForm();
runLoader();

// velocity for the marquee / gl (smoothed)
let prevY = window.scrollY;
(function velLoop() {
  const y = window.scrollY;
  state.vel = lerp(state.vel || 0, y - prevY, 0.2);
  prevY = y;
  requestAnimationFrame(velLoop);
})();
