// Progressive Industries — interface layer.
// Everything here is progressive enhancement: the pages are complete, readable
// HTML without it. The WebGL layer is loaded separately (and lazily) below.

const doc = document.documentElement;
const body = document.body;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
const startReveals = () => $$('[data-reveal]').forEach((el, i) => io.observe(el));

/* ---------- Loader ---------- */
let glReady = false;
(function runLoader() {
  const bar = $('.loader__bar');
  if (!bar) { startReveals(); return; }
  const t0 = performance.now(); let shown = 0; let prev = t0; let done = false;
  const finish = () => { if (done) return; done = true; body.classList.add('loaded'); setTimeout(startReveals, 200); };
  const tick = (now) => {
    const el = now - t0;
    const target = (glReady || el > 3000) && el > 400 ? 1 : Math.min(0.9, el / 1400);
    shown += (target - shown) * (1 - Math.exp(-Math.min(0.25, (now - prev) / 1000) * 12)); prev = now;
    if (target === 1 && shown > 0.995) shown = 1;
    bar.style.transform = `scaleX(${shown})`;
    if (shown >= 1) finish(); else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(finish, 6000); // never trap the visitor behind the loader
}());

/* ---------- WebGL (lazy) ---------- */
const canvas = $('#gl');
if (canvas && body.dataset.scene) {
  import('./gl/core.js')
    .then((m) => m.boot(canvas, body.dataset.scene, { reduced, root: body.dataset.root || '' }))
    .then(() => { glReady = true; doc.classList.add('gl-ready'); })
    .catch((err) => { glReady = true; doc.classList.add('no-gl'); console.warn('WebGL layer unavailable, showing the page without it.', err); });
} else glReady = true;

/* ---------- Mobile menu ---------- */
const burger = $('.burger');
const setMenu = (open) => {
  body.classList.toggle('menu-open', open);
  burger?.setAttribute('aria-expanded', String(open));
  body.style.overflow = open ? 'hidden' : '';
};
burger?.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Page change fade + in-page anchors ---------- */
addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
  if (url.pathname === location.pathname && url.search === location.search) {
    e.preventDefault(); setMenu(false);
    const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
    if (target) { target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', url.hash); }
    else scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    return;
  }
  if (reduced) return;
  e.preventDefault();
  body.classList.add('is-leaving');
  setTimeout(() => { location.href = url.href; }, 260);
});
addEventListener('pageshow', (e) => { if (e.persisted) body.classList.remove('is-leaving'); });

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

/* ---------- Operation rail (manufacturing page) ---------- */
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
    const subject = `Quote request from ${v('name')}${part ? ` (${part})` : ''}`;
    const text = `Name: ${v('name')}\nPhone Number: ${v('phone')}\nEmail: ${v('email')}\n\nYour Message:\n${v('your_message')}\n`;
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    const note = $('.form__note', form);
    note.classList.add('ok');
    note.textContent = `Your email app should now be open with the enquiry ready to send. If nothing happened, write to ${to}.`;
  });
}

$$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
