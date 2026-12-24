// Progressive Industries — interface layer.
// Everything here is progressive enhancement: the pages are complete, readable
// HTML without it. The WebGL layer is loaded separately (and lazily) below.

import Lenis from '../vendor/lenis.js';

const doc = document.documentElement;
const body = document.body;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- Smooth scrolling ---------- */
let lenis = null;
if (!reduced && fine) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
const scrollToEl = (el) => {
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4 });
  else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
};

/* ---------- Headline word splitting ---------- */
function split(el) {
  let i = 0;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.style.setProperty('--i', i++); inner.textContent = part;
          w.append(inner); frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    }
  };
  el.setAttribute('aria-label', el.textContent.trim());
  walk(el);
}
$$('[data-split]').forEach(split);

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
const startReveals = () => $$('[data-reveal], [data-split]').forEach((el) => io.observe(el));

/* ---------- Loader ---------- */
const loader = $('.loader');
let glReady = false;
function runLoader() {
  if (!loader) { startReveals(); return; }
  const count = $('.loader__count'); const bar = $('.loader__bar');
  const t0 = performance.now(); let shown = 0; let done = false; let prev = t0;
  const finish = () => {
    if (done) return; done = true;
    body.classList.add('loaded');
    setTimeout(startReveals, 350);
  };
  const tick = (now) => {
    const el = now - t0;
    // Ease towards 90% while waiting, then complete once WebGL has drawn (or after 3.2 s).
    const ready = glReady || el > 3200;
    const target = ready && el > 700 ? 100 : Math.min(90, el / 14);
    shown += (target - shown) * (1 - Math.exp(-Math.min(0.25, (now - prev) / 1000) * 11)); prev = now;
    if (target === 100 && shown > 99.4) shown = 100;
    count.textContent = String(Math.round(shown)).padStart(3, '0');
    bar.style.transform = `scaleX(${shown / 100})`;
    if (shown >= 100) finish(); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(finish, 6000); // safety net: never trap the visitor behind the loader
}
runLoader();

/* ---------- WebGL (lazy) ---------- */
const canvas = $('#gl');
if (canvas && body.dataset.scene) {
  import('./gl/core.js')
    .then((m) => m.boot(canvas, body.dataset.scene, { reduced, root: body.dataset.root || '' }))
    .then(() => { glReady = true; doc.classList.add('gl-ready'); })
    .catch((err) => { glReady = true; doc.classList.add('no-gl'); console.warn('WebGL layer unavailable, using static backdrop.', err); });
} else glReady = true;

/* ---------- Header behaviour, progress bar ---------- */
const head = $('.head'); const prog = $('.progress i');
let lastY = 0;
const onScroll = () => {
  const y = window.scrollY; const max = doc.scrollHeight - innerHeight;
  head.classList.toggle('is-stuck', y > 30);
  if (!body.classList.contains('menu-open')) head.classList.toggle('is-hidden', y > lastY && y > 500);
  lastY = y;
  if (prog) prog.style.transform = `scaleY(${max > 0 ? y / max : 0})`;
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- Mobile menu ---------- */
const burger = $('.burger');
const setMenu = (open) => {
  body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  head.classList.remove('is-hidden');
  if (lenis) open ? lenis.stop() : lenis.start();
  body.style.overflow = open ? 'hidden' : '';
};
burger?.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Page transitions + in-page anchors ---------- */
addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
  if (url.pathname === location.pathname && url.search === location.search) {
    if (url.hash) {
      const target = document.getElementById(url.hash.slice(1));
      if (target) { e.preventDefault(); setMenu(false); scrollToEl(target); history.replaceState(null, '', url.hash); }
    } else { e.preventDefault(); setMenu(false); if (lenis) lenis.scrollTo(0); else scrollTo({ top: 0, behavior: 'smooth' }); }
    return;
  }
  if (reduced) return;
  e.preventDefault();
  body.classList.add('is-leaving');
  setTimeout(() => { location.href = url.href; }, 560);
});
addEventListener('pageshow', (e) => { if (e.persisted) body.classList.remove('is-leaving'); });
if (location.hash) {
  const target = document.getElementById(location.hash.slice(1));
  if (target) setTimeout(() => scrollToEl(target), 900);
}

/* ---------- Cursor + HUD read-out ---------- */
const cursor = $('.cursor');
const hud = { x: $('[data-hud="x"]'), y: $('[data-hud="y"]'), z: $('[data-hud="z"]') };
const mouse = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2 };
const fmt = (v) => (v < 0 ? '-' : '+') + Math.abs(v).toFixed(3).padStart(7, '0');
if (fine) {
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; cursor?.classList.add('on'); }, { passive: true });
  document.addEventListener('pointerleave', () => cursor?.classList.remove('on'));
  addEventListener('pointerover', (e) => {
    cursor?.classList.toggle('hot', !!e.target.closest('a, button, [data-tilt], input, textarea'));
  }, { passive: true });
  const loop = () => {
    mouse.cx += (mouse.x - mouse.cx) * 0.2; mouse.cy += (mouse.y - mouse.cy) * 0.2;
    if (cursor) cursor.style.transform = `translate3d(${mouse.cx}px, ${mouse.cy}px, 0)`;
    if (hud.x) {
      hud.x.textContent = fmt((mouse.cx - innerWidth / 2) / 4);
      hud.y.textContent = fmt((innerHeight / 2 - mouse.cy) / 4);
      hud.z.textContent = fmt(-window.scrollY / 10);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- Image parallax ---------- */
const par = $$('[data-parallax]').map((el) => ({ el, img: $('img', el) })).filter((p) => p.img);
if (par.length && !reduced) {
  const update = () => {
    const vh = innerHeight;
    for (const p of par) {
      const r = p.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const k = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
      p.img.style.transform = `scale(1.12) translate3d(0, ${(-k * 5).toFixed(2)}%, 0)`;
    }
    requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

/* ---------- 3D tilt on part cards ---------- */
if (fine && !reduced) {
  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width; const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${(px - 0.5) * 9}deg`); el.style.setProperty('--rx', `${(0.5 - py) * 9}deg`);
      el.style.setProperty('--mx', `${px * 100}%`); el.style.setProperty('--my', `${py * 100}%`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });
}

/* ---------- Video: load the YouTube player only when asked ---------- */
$$('[data-video]').forEach((box) => {
  $('button', box)?.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.video}?autoplay=1&rel=0`;
    f.title = 'Progressive Industries facility video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    box.replaceChildren(f);
  });
});

/* ---------- Capability rail (manufacturing page) ---------- */
const rail = $('.rail');
if (rail) {
  const links = $$('a', rail); const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
  const stages = $('.stages');
  const update = () => {
    const mid = innerHeight / 2; const r = stages.getBoundingClientRect();
    rail.classList.toggle('on', r.top < mid && r.bottom > mid);
    targets.forEach((t, i) => { const b = t.getBoundingClientRect(); links[i].classList.toggle('on', b.top <= mid && b.bottom > mid); });
  };
  addEventListener('scroll', update, { passive: true }); update();
}

/* ---------- Quote form → pre-filled email ---------- */
const form = $('[data-quote]');
if (form) {
  const part = new URLSearchParams(location.search).get('part');
  const msg = form.elements.your_message;
  if (part && msg) msg.value = `Enquiry about: ${part}\n\n`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (n) => form.elements[n].value.trim();
    const to = form.getAttribute('action').replace(/^mailto:/, '');
    const subject = `Quote request from ${v('name')}${part ? ` — ${part}` : ''}`;
    const text = `Name: ${v('name')}\nPhone Number: ${v('phone')}\nEmail: ${v('email')}\n\nYour Message:\n${v('your_message')}\n`;
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    const note = $('.form__note', form);
    note.classList.add('ok');
    note.textContent = `Your email app should now be open with the enquiry ready to send. If nothing happened, write to ${to}.`;
  });
}

$$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
