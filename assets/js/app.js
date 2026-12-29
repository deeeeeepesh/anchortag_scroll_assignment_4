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
const pins = $$('[data-pin]').map((el) => ({ el, steps: $$('[data-step]', el), marks: $$('[data-mark]', el), last: -1 }));
const head = $('.head'); const darks = $$('[data-dark]');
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
    if (n) { const curI = Math.min(n - 1, Math.floor(p * n * 0.999)); pin.steps.forEach((s, i) => s.classList.toggle('cur', i === curI)); pin.marks.forEach((s, i) => s.classList.toggle('cur', i === curI)); }
  }
  // the header turns white while it lies over a dark section
  let dark = false;
  for (const d of darks) { const r = d.getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) { dark = true; break; } }
  head.classList.toggle('dark', dark);
}
{
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();
}
// option buttons jump to the point in the section where that option is shown
addEventListener('click', (e) => {
  const b = e.target.closest('[data-jump]'); if (!b) return;
  const sec = b.closest('[data-pin]'); const r = sec.getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * parseFloat(b.dataset.jump), behavior: reduced ? 'auto' : 'smooth' });
});

/* ---------- Stepper: a 3D section played stage by stage, by click instead of by scroll ---------- */
$$('[data-stepper]').forEach((sec) => {
  const steps = $$('[data-step]', sec); const marks = $$('[data-mark]', sec); const n = steps.length;
  const PLAY = 5.5; const HOLD = 2.5;            // seconds: the stage's motion, then a pause before the next
  let i = 0; let t = 0; let seen = false; let last = 0; let auto = !reduced;
  const show = () => { steps.forEach((s, k) => s.classList.toggle('cur', k === i)); marks.forEach((s, k) => s.classList.toggle('cur', k === i)); };
  const set = (k, byUser) => { i = (k + n) % n; t = 0; if (byUser) auto = false; show(); };
  sec.dataset.p = '0';
  // the 3D canvas is fixed to the window; carry it along with this block so the model stays in its box
  const gl = $('#gl');
  const carry = () => { const r = sec.getBoundingClientRect(); if (gl && r.bottom > -40 && r.top < innerHeight + 40) gl.style.transform = `translate3d(0,${r.top.toFixed(1)}px,0)`; };
  addEventListener('scroll', carry, { passive: true }); addEventListener('resize', carry); carry();
  sec.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go], [data-prev], [data-next]'); if (!b) return;
    set(b.dataset.go !== undefined ? +b.dataset.go : i + (b.hasAttribute('data-next') ? 1 : -1), true);
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.35 }).observe(sec);
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!seen || document.hidden) return;
    t += dt;
    if (auto && t > PLAY + HOLD) set(i + 1, false);
    const k = Math.min(1, t / PLAY);
    sec.dataset.p = ((i + 0.02 + k * 0.86) / n).toFixed(4);
    sec.style.setProperty('--p', ((i + k) / n).toFixed(3));
  };
  requestAnimationFrame(tick);
});

/* ---------- Parts viewer: fetched only on the page that has it ---------- */
const pv = $('[data-viewer]');
if (pv) {
  const startPv = () => import('./parts-viewer.js').then((m) => m.start($('canvas', pv), pv)).catch((err) => { doc.classList.add('no-pv'); console.warn('3D viewer unavailable, showing the photographs only.', err); });
  if (document.readyState === 'complete') startPv(); else addEventListener('load', startPv, { once: true });
}

/* ---------- Tabs ---------- */
$$('[data-tabs]').forEach((box) => {
  const tabs = $$('[data-tab]', box); const panes = $$('[data-pane]', box); let cur = 0;
  const count = $('[data-count]', box); const two = (n) => String(n).padStart(2, '0');
  const go = (i) => {
    cur = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === cur))); panes.forEach((p, k) => p.classList.toggle('on', k === cur));
    if (count) count.textContent = `${two(cur + 1)} / ${two(tabs.length)}`;
    box.dispatchEvent(new CustomEvent('tabchange', { detail: cur }));
  };
  // a link such as manufacturing/#printed-panels opens that tab
  const want = panes.findIndex((p) => p.id && `#${p.id}` === location.hash); if (want > 0) go(want);
  if (want >= 0) addEventListener('load', () => setTimeout(() => scrollTo(0, box.getBoundingClientRect().top + scrollY - 96), 60));
  tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
  $('[data-prev]', box)?.addEventListener('click', () => go(cur - 1));
  $('[data-next]', box)?.addEventListener('click', () => go(cur + 1));
});

/* ---------- Video: load the YouTube player only when asked ---------- */
$$('[data-video]').forEach((box) => {
  $('button', box)?.addEventListener('click', (e) => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.video}?autoplay=1&rel=0`;
    f.title = 'Progressive Industries facility video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    // keep the poster image in place: it gives the box its height, the player sits on top of it
    e.currentTarget.remove();
    box.append(f);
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
