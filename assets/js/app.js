// Progressive Industries — interface layer.
// Everything here is progressive enhancement: the pages are complete, readable
// HTML without it. Nothing blocks the first paint: the text shows at once and
// the 3D layer is fetched afterwards and fades in when it is ready.

const doc = document.documentElement;
const body = document.body;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });
$$('[data-reveal]').forEach((el) => io.observe(el));

/* ---------- 3D layer: loaded after the page is interactive ---------- */
const canvas = $('#gl');
if (canvas && body.dataset.scene) {
  const start = () => import('./gl/core.js')
    .then((m) => m.boot(canvas, body.dataset.scene, { reduced, root: body.dataset.root || '' }))
    .then(() => doc.classList.add('gl-ready'))
    .catch((err) => { doc.classList.add('no-gl'); console.warn('3D layer unavailable, showing the page without it.', err); });
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
}

/* ---------- Mobile menu ---------- */
const burger = $('.burger');
const setMenu = (open) => {
  body.classList.toggle('menu-open', open);
  burger?.setAttribute('aria-expanded', String(open));
  body.style.overflow = open ? 'hidden' : '';
};
burger?.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

/* ---------- In-page anchors ---------- */
addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
  e.preventDefault(); setMenu(false);
  const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
  if (target) { target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', url.hash); }
  else scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
});

/* ---------- Pinned sections: scroll progress drives meters and text steps ---------- */
const pins = $$('[data-pin]').map((el) => ({ el, steps: $$('[data-step]', el), last: -1 }));
const rail = $('.rail'); const railLinks = rail ? $$('a', rail) : []; const railTargets = railLinks.map((a) => document.getElementById(a.hash.slice(1)));
let ticking = false;
function onScroll() {
  ticking = false;
  const vh = innerHeight;
  for (const pin of pins) {
    const r = pin.el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > 2 * vh) continue;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
    if (Math.abs(p - pin.last) < 0.002) continue;
    pin.last = p; pin.el.style.setProperty('--p', p.toFixed(3));
    const n = pin.steps.length;
    if (n) { const curI = Math.min(n - 1, Math.floor(p * n * 0.999)); pin.steps.forEach((s, i) => { s.classList.toggle('on', p > 0.02 && i <= curI); s.classList.toggle('cur', i === curI); }); }
  }
  if (rail) {
    const mid = vh / 2; const st = $('.stages').getBoundingClientRect();
    rail.classList.toggle('on', st.top < mid && st.bottom > mid);
    railTargets.forEach((t, i) => { const b = t.getBoundingClientRect(); railLinks[i].classList.toggle('on', b.top <= mid && b.bottom > mid); });
  }
}
if (pins.length || rail) {
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();
}
// option buttons jump to the point in the section where that option is shown
addEventListener('click', (e) => {
  const b = e.target.closest('[data-jump]'); if (!b) return;
  const sec = b.closest('[data-pin]'); const r = sec.getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * parseFloat(b.dataset.jump), behavior: reduced ? 'auto' : 'smooth' });
});

/* ---------- Tabs ---------- */
$$('[data-tabs]').forEach((box) => {
  const tabs = $$('[data-tab]', box); const panes = $$('[data-pane]', box); let cur = 0;
  const go = (i) => { cur = (i + tabs.length) % tabs.length; tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === cur))); panes.forEach((p, k) => p.classList.toggle('on', k === cur)); };
  tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  $('[data-prev]', box)?.addEventListener('click', () => go(cur - 1));
  $('[data-next]', box)?.addEventListener('click', () => go(cur + 1));
});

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
