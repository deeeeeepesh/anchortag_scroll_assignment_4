#!/usr/bin/env node
// Static page generator for the Progressive Industries site.
// No dependencies:  node tools/build.mjs
// It writes plain .html files into the repository root. The generated files are
// committed, so hosting needs no build step; re-run this only after editing
// the shared layout or page content below.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://progressiveindustries.in';
// version stamp for the stylesheet and script URLs, so browsers never pair new pages with an old cached copy
const V = createHash('sha1').update(['assets/css/main.css', 'assets/js/app.js', 'assets/js/gl/core.js', 'assets/js/gl/scene-journey.js', 'assets/js/gl/scene-process.js', 'assets/js/gl/scene-metrology.js', 'assets/js/parts-viewer.js'].map((f) => readFileSync(join(ROOT, f))).join('')).digest('hex').slice(0, 8);
const EMAIL = 'info@progindmfg.com';
const PHONE = '+91 44-2262 3999';
const TEL = '+914422623999';
const VIDEO_ID = 'TKwL5NFN7g8';

// [id, path, label]
const NAV = [
  ['about', 'about-us/', 'About us'],
  ['manufacturing', 'manufacturing/', 'Manufacturing'],
  ['parts', 'parts-gallery/', 'Parts we make'],
  ['quality', 'quality/', 'Quality'],
];

const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"${extra}>${d}</svg>`;
const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg>';
const plus = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M8 1v14M1 8h14"/></svg>';
const ICON = {
  raw: svg('<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/>'),
  mill: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>'),
  treat: svg('<path d="M4 9h9v6H4zM13 11h3l3-3v8l-3-3h-3"/><path d="M21.5 9.5v.01M21.5 12v.01M21.5 14.5v.01"/>'),
  coat: svg('<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/>'),
  mark: svg('<path d="M3 5h18v14H3z"/><path d="M7 10h10M7 14h6"/>'),
  part: svg('<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5M12 12v9"/>'),
  check: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.6"/>'),
  scale: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 9l6 6M15 9l-6 6"/>'),
  cad: svg('<path d="M3 4h18v12H3zM8 20h8M12 16v4"/><path d="M7 12l3-4 3 3 4-4"/>'),
  team: svg('<path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/>'),
};
// small isometric drawings for the capability table
const slab = (o, t) => `M32 ${10 + o}L54 ${22 + o}L32 ${34 + o}L10 ${22 + o}ZM10 ${22 + o}v${t}L32 ${34 + o + t}L54 ${22 + o + t}v${-t}M32 ${34 + o}v${t}`;
const iso = (d) => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ISO = {
  raw: iso(`${slab(20, 3)}${slab(13, 3)}${slab(6, 3)}${slab(-1, 3)}`),
  mill: iso(`${slab(14, 12)}M32 30L43 36L32 42L21 36ZM32 2v22M28 2h8M28 24l4 6 4-6`),
  treat: iso(`${slab(16, 10)}M8 8l8 5M8 8l-3 5M11 4l-3 4M20 16v.01M24 15v.01M22 19v.01M26 19v.01M27 22v.01`),
  coat: iso(`${slab(22, 4)}${slab(12, 4)}M32 2c4 5 5 7 5 9a5 5 0 01-10 0c0-2 1-4 5-9z`),
  mark: iso(`${slab(14, 8)}M24 30l10 5.5M28 27.500l10 5.5M32 25l10 5.5M50 4L40 20M40 20v-4M40 20l4-1`),
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const PARTS = [
  ['brackets-clamps', 'Brackets &amp; Clamps', 'Machined and sheet metal brackets, clamps and mounting hardware.', 619, 424],
  ['rf-mf-enclosures-covers', 'RF/MF Enclosures &amp; Covers', 'Enclosures, housings and covers for RF and microwave assemblies.', 576, 426],
  ['aluminium-extruded-heat-sinks', 'Aluminium Extruded Heat Sinks', 'Extruded aluminium profiles machined into finished heat sinks.', 620, 429],
  ['high-precision-electroplated-parts', 'High Precision Electroplated Parts', 'Filter bodies and switch bodies with gold, silver, tri-metal and nickel plating.', 681, 426],
  ['powder-coated-enclosures', 'Powder Coated Enclosures', 'Enclosures finished with powder coat painting and printed markings.', 638, 410],
  ['printed-panels', 'Printed Panels', 'Front panels with silk screen printing, laser marking and adhesive marking.', 574, 416],
];

// The five capability groups of the company's site, updated from the company profile.
const CAPS = [
  ['raw', 'raw-material', 'Raw Material', 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.'],
  ['mill', 'machining', 'Machining', 'CNC 4 &amp; 5 Axes Machining, CNC turning, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.'],
  ['treat', 'surface-treatments', 'Surface Treatments', 'Conversion coatings, Powder coating, Painting, Bead Blasting, Hair Brush finish.'],
  ['coat', 'surface-coatings', 'Surface Coatings', 'Gold plating, Silver plating, Tri-metal, Nickel, Aluminium anodizing.'],
  ['mark', 'surface-marking', 'Surface Marking', 'Silk Screen Printing, Laser Marking, Adhesive Marking.'],
];

// One pinned 3D station per process on the manufacturing page.
// key = scene state, see = what the 3D shows (the scroll drives it), opts = variants stepped through while scrolling
const PROCS = [
  { key: 'raw', id: 'raw-material', group: 'Raw Material', short: 'Raw material', title: 'Extrusions &amp; rolled sections', text: 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.', see: 'Bar stock from the rack is sawn into blanks.', len: 220 },
  { key: 'mill', id: 'machining', group: 'Machining', short: 'CNC machining', title: 'Precision CNC machining', text: 'CNC 4 &amp; 5 Axes machining centres machine precision aluminium and brass components, including parts that require multi-face machining.', see: 'The end mill roughs each cavity pocket in step-downs.', len: 300 },
  { key: 'drill', id: 'drilling-tapping', group: 'Machining', short: 'Drilling, tapping', title: 'Drilling, tapping', text: 'Drilling and Tapping on the machining centre.', see: 'The cover screw holes are drilled one by one.', len: 240 },
  { key: 'vibro', id: 'de-burring-polishing', group: 'Machining', short: 'De-burring, polishing', title: 'De-burring, vibro polishing, abrasive grinding', text: 'De-burring, Vibro polishing, Abrasive grinding.', see: 'Parts tumble with ceramic media in a vibratory bowl and come out bright.', len: 220 },
  { key: 'bend', id: 'sheet-metal', group: 'Machining', short: 'Sheet metal', title: 'Sheet metal processing', text: 'Sheet metal processing, profile machining, bending, riveting inserts.', see: 'A press brake bends the sheet over the V-die.', len: 220 },
  { key: 'treat', id: 'surface-treatments', group: 'Surface Treatments', short: 'Surface treatments', title: 'Surface treatments', text: 'Conversion coatings, Powder coating, Painting, Bead Blasting, Hair Brush finish.', see: 'The part turns on the conveyor hook and takes each finish in turn.', len: 300, opts: ['Conversion coatings', 'Powder coating', 'Bead Blasting', 'Hair Brush finish'] },
  { key: 'coat', id: 'surface-coatings', group: 'Surface Coatings', short: 'Surface coatings', title: 'Surface coatings', text: 'Gold plating, Silver plating, Tri-metal, Nickel, Aluminium anodizing.', see: 'The hoist dips the rack in the plating tank, once per coating.', len: 340, opts: ['Gold', 'Silver', 'Tri-metal', 'Nickel', 'Anodizing'] },
  { key: 'mark', id: 'surface-marking', group: 'Surface Marking', short: 'Surface marking', title: 'Surface marking', text: 'Printing &amp; marking: Silk Screen Printing, Laser Marking, Adhesive Marking.', see: 'The laser writes the marking across the cover.', len: 240 },
];

// Company profile: the six steps from a drawing to production supply (home page, around the 3D assembly).
const STEPS = [
  ['Requirement review', 'Understand customer drawings, material, application and quality requirements.'],
  ['Material development', 'Support raw material selection, development and sourcing.'],
  ['Engineering preparation', 'Develop manufacturing processes, CAD/CAM support and fixtures.'],
  ['Prototype and machining', 'Produce prototype components and support production machining.'],
  ['Finishing and inspection', 'Coordinate surface finishing and inspect all parts before shipment.'],
  ['Production supply', 'Support production quantity requirements and ongoing value engineering.'],
];

// Company profile: about texts (about page).
const ABOUT = [
  ['Technical foundation', 'Process engineering, fixture design and CAD/CAM', 'Promoted by a technical entrepreneur with machine-building experience, the company has developed strong in-house capabilities in process engineering, fixture design and CAD/CAM-supported manufacturing. This technical foundation enables us to understand component requirements, develop practical manufacturing processes and support customers from early-stage prototypes through production quantities.'],
  ['Integrated service', 'Integrated product-realisation service', 'We offer an integrated product-realisation service covering raw material development, precision machining, post-processing, surface coating, plating, painting, printing and marking. Our approach is centred on quality, cost effectiveness and dependable customer support.'],
  ['Design support', 'Optimized designs and processes', 'We work closely with customers to optimize component designs and manufacturing processes, improving manufacturability, production efficiency and cost effectiveness while maintaining required quality and specifications.'],
  ['Our positioning', 'Prototype development to production', 'Delivering high-precision CNC machining and engineering solutions, combining advanced manufacturing capabilities and product development expertise to support global OEMs from prototype development to production.'],
];

const GLANCE = [['Since 1999', 'Manufacturing experience'], ['10 engineers', 'NPD team'], ['100%', 'Parts inspected before dispatch'], ['4 &amp; 5 axes', 'CNC machining capabilities'], ['2 x VMMs', 'Precision dimensional inspection'], ['Prototype to production', 'Flexible supply support']];
const ADDRESS = 'Unit 44 &amp; 45, SDF III, Phase II,<br>MEPZ, Tambaram,<br>Chennai, Tamil Nadu – 600045, India.';
const li = (items) => items.map((t, i) => `<li data-reveal><i>0${i + 1}</i>${t}</li>`).join('\n            ');

function layout({ id, path, title, desc, scene, body, preload }) {
  const R = path ? '../' : '';
  const url = `${SITE}/${path}`;
  const cur = (k) => (k === id ? ' aria-current="page"' : '');
  const nav = NAV.map(([k, p, label], i) => `<a href="${R}${p}"${cur(k)}><i>${i + 1}.0</i>${label}</a>`).join('\n      ');
  const menu = [['home', '', 'Home'], ...NAV, ['contact', 'contact-us/', 'Contact']]
    .map(([k, p, label], i) => `<li><a href="${R}${p || (R ? '' : './')}"${cur(k)}><i>0${i + 1}</i>${label}</a></li>`).join('\n      ');
  const foot = [['', 'Home'], ...NAV.map(([, p, l]) => [p, l]), ['contact-us/', 'Contact us']].map(([p, label]) => `<li><a href="${R}${p || (R ? '' : './')}">${label}</a></li>`).join('');
  const ld = {
    '@context': 'https://schema.org', '@type': 'Organization', name: 'Progressive Industries', url: SITE,
    logo: `${SITE}/assets/img/logo.svg`, email: EMAIL, telephone: PHONE,
    address: { '@type': 'PostalAddress', streetAddress: 'Unit 44 & 45, SDF III, Phase II, MEPZ, Tambaram', addressLocality: 'Chennai', postalCode: '600045', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#02306f">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Progressive Industries">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/img/facility/cnc-machine-shop.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="${R}assets/img/favicon.png">
  <link rel="preload" href="${R}assets/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>${preload ? `\n  <link rel="preload" href="${R}assets/img/${preload}" as="image" fetchpriority="high">` : ''}
  <link rel="stylesheet" href="${R}assets/css/main.css?v=${V}">
  <script>document.documentElement.classList.add('js')</script>
  <script type="importmap">{"imports":{"three":"${R || './'}assets/vendor/three/build/three.module.min.js","three/addons/":"${R || './'}assets/vendor/three/jsm/"}}</script>
  <script type="module" src="${R}assets/js/app.js?v=${V}"></script>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body data-page="${id}" data-scene="${scene}" data-root="${R}">
  <a class="skip" href="#main">Skip to content</a>
  <canvas id="gl" aria-hidden="true"></canvas>

  <header class="head">
    <a class="logo" href="${R || './'}" aria-label="Progressive Industries — home"><img src="${R}assets/img/logo.svg" width="118" height="50" alt="Progressive Industries"></a>
    <nav class="nav" aria-label="Primary">
      ${nav}
    </nav>
    <a class="btn head__cta" href="${R}contact-us/"${cur('contact')}>Contact us ${arrow}</a>
    <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
  </header>

  <div class="menu" id="menu">
    <ol>
      ${menu}
    </ol>
    <div class="menu__foot">
      <a href="mailto:${EMAIL}">${EMAIL}</a>
      <a href="tel:${TEL}">${PHONE}</a>
    </div>
  </div>

  <main id="main">
${body(R)}
  </main>

  <footer class="foot" data-dark>
    <div class="foot__top">
      <img class="foot__logo" src="${R}assets/img/logo-light.svg" width="460" height="195" alt="Progressive Industries" loading="lazy">
      <a class="foot__up" href="#main">↑ Back to the top</a>
    </div>
    <div class="foot__grid">
      <div>
        <h4>Reach us</h4>
        <p>Progressive Industries<br>${ADDRESS}</p>
      </div>
      <div>
        <h4>Business enquiries</h4>
        <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a><br>Phone: <a href="tel:${TEL}">${PHONE}</a><br>Website: www.progressiveindustries.in</p>
      </div>
      <div>
        <h4>Information</h4>
        <ul>${foot}</ul>
      </div>
      <div>
        <h4>Certification</h4>
        <div class="foot__iso"><img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001" loading="lazy"><p>ISO 9001:2015<br>TÜV SÜD</p></div>
      </div>
    </div>
    <div class="foot__bar mono">
      <span>© <span data-year>2026</span> Progressive Industries</span>
      <span>Designed and executed by <a href="https://deda.systems" target="_blank" rel="noopener">deda.systems</a></span>
      <a href="${R}contact-us/">Get a quote →</a>
    </div>
  </footer>
</body>
</html>
`;
}

/* ---------- shared blocks ---------- */
const hero = (R, { img, alt, tag, h1, lead, btns = '', strip, sub, w = 1600, h = 900, state, cells = true }) => `
    <section class="hero${sub ? ' hero--sub' : ''} solid" data-gl="rest">
      <div class="hero__frame" aria-hidden="true"></div>
      <div class="hero__in">
        <span class="tag">${tag}</span>
        <h1 class="h1 hero__h">${h1}</h1>
        ${lead ? `<p class="hero__lead">${lead}</p>` : ''}
        ${btns ? `<div class="hero__btns">${btns}</div>` : ''}
        <a class="hero__down" href="#start" aria-label="Continue to the page">${arrow}</a>
      </div>
      <div class="hero__marks mono" aria-hidden="true">${strip.map(([k]) => `<span>${k}</span>`).join('')}</div>
    </section>
    <section class="solid" data-gl="rest" id="start">${state ? `
      <div class="state"><p data-reveal>${state}</p></div>` : ''}
      <figure class="bleed"><img src="${R}assets/img/${img}" width="${w}" height="${h}" alt="${alt}" fetchpriority="high"></figure>
${cells ? `      <div class="hero__strip x">
${strip.map(([k, v]) => `        <div><span class="mono">${k}</span><p>${v}</p></div>`).join('\n')}
      </div>` : ''}
    </section>`;

// closing link of each page: leads on to the next page in reading order
const next = (R, path, label, text) => `
    <section class="solid" data-gl="rest">
      <a class="next x" href="${R}${path}" data-reveal><span class="mono">Next</span><span class="next__t">${label}</span><span class="small">${text}</span>${arrow}</a>
    </section>`;

const cbox = (R) => `
    <section class="sec solid" data-gl="rest">
      <div class="cbox x" data-reveal>
        <div><p class="h3"><span>Have a part that needs making?</span>We are always here to serve you!</p></div>
        <div class="cbox__btns">
          <a class="btn" href="${R}contact-us/">Get a quote ${arrow}</a>
          <a class="btn btn--ghost" href="mailto:${EMAIL}">Email us</a>
          <a class="btn btn--ghost" href="tel:${TEL}">${PHONE}</a>
        </div>
      </div>
    </section>`;

const fig = (R, src, w, h, alt, cap, sub) =>
  `<figure data-reveal><img src="${R}assets/img/${src}" width="${w}" height="${h}" alt="${alt}" loading="lazy"><figcaption class="mono"><span>${cap}</span><span>${sub}</span></figcaption></figure>`;

const capRows = (R, onPage) => CAPS.map(([k, slug, name], i) =>
  `<a class="row" href="${onPage ? '' : `${R}manufacturing/`}#${slug}">${ICON[k]}<span>${name}</span><i>0${i + 1}</i></a>`).join('\n          ');

const TABS = ['Brackets &amp; Clamps', 'RF/MF Enclosures', 'Heat Sinks', 'Electroplated Parts', 'Powder Coated', 'Printed Panels'];
// part families as tabs: a turning 3D model on the right, the photograph and description on the left
const partsViewer = (R) => `
      <div class="pv x" data-tabs data-viewer>
        <div class="pv__main">
          <div class="pv__head">
            <span class="tag" data-reveal>Parts we make</span>
            <h2 class="h2" data-reveal>Components made to customer drawings and specifications.</h2>
            <p class="small" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks.</p>
          </div>
          <div class="pv__panes">
${PARTS.map(([slug, name, blurb, w, h], i) => `            <article class="pv__pane${i ? '' : ' on'}" data-pane id="${slug}">
              <span class="mono">0${i + 1} / 0${PARTS.length}</span>
              <h3>${name}</h3>
              <p class="small">${blurb}</p>
              <figure><img src="${R}assets/img/parts/${slug}.webp" width="${w}" height="${h}" alt="${name} manufactured by Progressive Industries" loading="lazy"><figcaption class="mono">Photograph: parts from our production</figcaption></figure>
              <a class="btn" href="${R}contact-us/?part=${encodeURIComponent(name.replace(/&amp;/g, '&'))}">Send enquiry ${arrow}</a>
            </article>`).join('\n')}
          </div>
        </div>
        <div class="pv__stage">
          <div class="pv__tabs" role="tablist" aria-label="Part families">
            ${TABS.map((t, i) => `<button type="button" role="tab" data-tab aria-selected="${i === 0}">${t}</button>`).join('')}
          </div>
          <div class="pv__view"><canvas data-pv aria-hidden="true"></canvas><span class="pv__hint mono">[ Drag to turn ]</span></div>
          <div class="pv__nav">
            <button type="button" data-prev aria-label="Previous part family">${arrow}</button>
            <button type="button" data-next aria-label="Next part family">${arrow}</button>
            <span class="pv__count mono" data-count>01 / 0${PARTS.length}</span>
          </div>
        </div>
      </div>`;

const tlStep = ({ tag, title, text, see, opts, key, no, step }) => `
          <article class="tl__step${step === undefined ? ' cur' : step === 0 ? ' cur' : ''}"${step === undefined ? '' : ' data-step'}>
            <span class="tag" style="align-self:flex-start">${tag}</span>
            <h2 class="h1">${title}</h2>
            <div class="tl__body">
              <p class="small">${text}</p>
              ${opts ? `<div class="opts" role="group" aria-label="${tag} options">${opts.map((o, i) => `<button type="button" data-opt="${key}" data-jump="${((i + 0.75) / opts.length).toFixed(3)}">${o}</button>`).join('')}</div>` : ''}
            </div>
            <div class="tl__foot"><span class="tl__no">${no}</span></div>
          </article>`;

/* -------------------------------------------------------------------------- */

const pages = [
  {
    id: 'home', path: '', scene: 'home', preload: 'stock/cnc-milling.webp',
    title: 'Progressive Industries - Precision engineering & manufacturing',
    desc: 'Precision parts manufacturing company, in business since 1999, supplying CNC machined components to international customers in wireless communication, automation and LED lighting. Chennai, India.',
    body: (R) => `${hero(R, {
      img: 'stock/cnc-milling.webp', alt: 'End mill cutting an aluminium block on a CNC machining centre', tag: 'Since 1999', w: 1920, h: 1280,
      h1: 'Precision engineering<br>&amp; manufacturing.',
      lead: 'High-precision CNC machining and engineering solutions, from prototype development to production.', cells: false,
      state: 'We are into precision parts manufacturing since 1999, supplying components to international customers in wireless communication, automation and LED lighting, from early-stage prototypes through production quantities.',
      btns: `<a class="btn" href="${R}manufacturing/">Manufacturing ${arrow}</a><a class="btn btn--ghost" href="${R}parts-gallery/">Parts we make ${arrow}</a>`,
      strip: [['Machining', 'CNC 4 &amp; 5 Axes<br>machining'], ['Inspection', '100% of parts inspected<br>before dispatch'], ['Certification', 'ISO 9001:2015<br>TÜV SÜD']],
    })}

    <section class="solid" data-gl="rest" aria-label="At a glance">
      <dl class="glance x">
${GLANCE.map(([v, k]) => `        <div data-reveal><dt>${k}</dt><dd>${v}</dd></div>`).join('\n')}
      </dl>
    </section>

    <section class="solid" data-gl="rest" id="manufacturing">
      <div class="duo x">
        <div class="duo__main">
          <span class="tag" data-reveal>Manufacturing</span>
          <h2 class="h2" data-reveal>High-precision CNC machining and engineering solutions for global OEMs.</h2>
          <p class="small" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks.</p>
          <a class="btn" href="${R}manufacturing/" data-reveal>Manufacturing ${arrow}</a>
        </div>
        <div class="duo__side"><div class="rows x">
          ${capRows(R, false)}
        </div></div>
      </div>
    </section>

    <section class="tl tl--tabs" id="story" data-gl="story" data-stepper aria-label="From prototype to production">
      <div class="tl__pin">
        <div class="tl__view">
          <ol class="tl__list">
${STEPS.map(([short], i) => `            <li data-mark${i === 0 ? ' class="cur"' : ''}><button type="button" data-go="${i}"><i>0${i + 1}</i>${short}</button></li>`).join('\n')}
          </ol>
          <div class="tl__arrows"><button type="button" data-prev aria-label="Previous stage">${arrow}</button><button type="button" data-next aria-label="Next stage">${arrow}</button></div>
        </div>
        <div class="tl__text x">${STEPS.map(([title, text], i) => tlStep({ tag: 'From prototype to production', title, text, no: `0${i + 1}`, step: i })).join('')}
          <div class="meter" aria-hidden="true"><i></i></div>
        </div>
      </div>
    </section>

    <section class="solid" data-gl="rest" id="parts">
      <div class="duo x">
        <div class="duo__main">
          <span class="tag" data-reveal>Parts we make</span>
          <h2 class="h2" data-reveal>Components made to customer drawings and specifications.</h2>
          <p class="small" data-reveal>We support customers through the product-realisation journey, helping coordinate the activities required to move from a drawing or prototype to repeatable production supply.</p>
          <a class="btn" href="${R}parts-gallery/" data-reveal>Parts we make ${arrow}</a>
        </div>
        <div class="duo__side"><div class="rows x">
          ${PARTS.map(([, name], i) => `<a class="row" href="${R}parts-gallery/#${PARTS[i][0]}">${ICON.part}<span>${name}</span><i>0${i + 1}</i></a>`).join('\n          ')}
        </div></div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" id="quality">
      <figure class="bleed video" data-video="${VIDEO_ID}">
        <img src="${R}assets/img/facility/cad-cam-engineering.webp" width="1600" height="557" alt="Engineer programming a part in CAD/CAM software" loading="lazy">
        <button class="video__btn" type="button" aria-label="Play the Progressive Industries facility video">
          <span class="video__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.500z"/></svg>Play facility video</span>
        </button>
      </figure>
      <div class="sys x" style="border-top:0">
        <div class="sys__main">
          <span class="tag" data-reveal>Quality &amp; engineering</span>
          <h2 class="h2" data-reveal>Quality is an integral part of our manufacturing process.</h2>
          <a class="btn" href="${R}quality/" data-reveal>Quality ${arrow}</a>
        </div>
        <div>
          <div class="sys__g"><div>${ICON.check}<b>Quality assurance</b></div><ul><li>100% inspection before dispatch</li><li>Two Vision Measuring Machines</li><li>ISO 9001:2015, TÜV SÜD</li></ul></div>
          <div class="sys__g"><div>${ICON.cad}<b>Engineering</b></div><ul><li>NPD team of 10 engineers</li><li>CAD/CAM and CNC programming</li><li>Fixture design</li></ul></div>
          <div class="sys__g"><div>${ICON.mill}<b>Machining</b></div><ul><li>CNC 4 &amp; 5 Axes machining</li><li>CNC Turning Centre</li><li>Drilling, tapping, de-burring</li></ul></div>
          <div class="sys__g"><div>${ICON.coat}<b>Finishing</b></div><ul><li>Gold and silver plating</li><li>Anodizing, powder coating, painting</li><li>Printing &amp; marking</li></ul></div>
        </div>
      </div>
    </section>
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'about', path: 'about-us/', scene: '', preload: 'facility/cnc-machine-shop.webp',
    title: 'About Us - Progressive Industries',
    desc: 'Progressive Industries is a precision parts manufacturing company, in business since 1999, offering an integrated product-realisation service from raw material development to machining, plating, painting, printing and marking.',
    body: (R) => `${hero(R, {
      sub: true, img: 'facility/cnc-machine-shop.webp', alt: 'CNC machining centres on the Progressive Industries shop floor', tag: 'About us',
      h1: 'About Progressive Industries.',
      strip: [['Experience', 'Precision parts<br>manufacturing since 1999'], ['Markets', 'Wireless communication,<br>automation, LED lighting'], ['Location', 'MEPZ, Tambaram,<br>Chennai, India']],
    })}

    <section class="solid">
      <div class="intro x">
        <span class="tag" data-reveal>Progressive Industries</span>
        <h2 class="h2" data-reveal>A precision parts manufacturing company, in business since 1999, focused on supplying components to international customers, particularly businesses in the United States operating in wireless communication, automation and LED lighting.</h2>
      </div>
      <div class="cells x">
${ABOUT.map(([short, title, text], i) => `        <article class="cell" data-reveal><span class="mono">0${i + 1} · ${short}</span><h3>${title}</h3><p class="small">${text}</p></article>`).join('\n')}
      </div>

      <div class="policy x" id="engineering">
        <div class="policy__main">
          <span class="tag" data-reveal>Engineering &amp; product development</span>
          <h2 class="h2" data-reveal>Engineering strength that supports manufacturing.</h2>
          <p class="small" data-reveal>Our New Product Development (NPD) team consists of 10 engineers who work closely with customers to transform engineering drawings into precision-manufactured components. From evaluating manufacturing feasibility to CNC programming, fixture development and machining, our team manages the technical process to ensure components meet customer specifications.</p>
          <div class="badge" data-reveal><div><b>Internationally qualified engineering team</b><span class="small">Four members of our NPD team have completed master's degrees abroad in countries including the UK, USA and Canada.</span></div></div>
        </div>
        <div>
          <p class="commits__head mono">NPD and technical capabilities</p>
          <ol class="commits">
            ${li(['Review of customer drawings and manufacturing requirements.', 'CAD/CAM support for machining preparation.', 'Process engineering and manufacturing route development.', 'Fixture design and process improvement.', 'Prototype development and production readiness support.', 'Value engineering to improve manufacturability and cost effectiveness.'])}
          </ol>
        </div>
      </div>

      <div class="intro x" style="border-bottom:0">
        <span class="tag" data-reveal>Operations and management support</span>
        <h2 class="h2" data-reveal>Engineers, technicians and skilled manufacturing personnel working towards consistent delivery, operational discipline and sustained customer relationships.</h2>
        <p class="small" data-reveal style="max-width:62ch">Our operations are supported by two MBA-qualified employees, one of whom has also completed his MBA in the UK, complementing the technical team with management and business operations capabilities.</p>
      </div>
      <div class="figs">
        ${fig(R, 'facility/cnc-machining-centre.webp', 1400, 1050, 'CNC machining centre used at Progressive Industries', '01', 'CNC machining centre')}
        ${fig(R, 'facility/cad-cam-engineering.webp', 1600, 557, 'Engineer programming a part in CAD/CAM software', '02', 'CAD/CAM')}
        ${fig(R, 'stock/cnc-control.webp', 1920, 1280, 'Tool path on the touch screen of a CNC control', '03', 'CNC programming')}
        ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting plated parts under a microscope', '04', 'Inspection')}
      </div>
    </section>
${next(R, 'manufacturing/', 'Manufacturing', 'How the parts are made: eight processes, from raw material to marking.')}
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'manufacturing', path: 'manufacturing/', scene: 'process', preload: 'stock/cnc-milling-coolant.webp',
    title: 'Manufacturing - Progressive Industries',
    desc: 'Contract manufacturing of customer specific parts: enclosures, housings, filter bodies, switch bodies, brackets, panels and heatsinks. CNC 4 and 5 axes machining, CNC turning, plating, anodizing, powder coating, printing and marking.',
    body: (R) => `${hero(R, {
      sub: true, img: 'stock/cnc-milling-coolant.webp', alt: 'CNC milling cutter machining a part under coolant', tag: 'Manufacturing',
      h1: 'We contract manufacture customer specific parts.',
      btns: `<a class="btn" href="#raw-material">Our processes ${arrow}</a>`,
      strip: [['Parts', 'Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks'], ['Supply', 'To support development and supply, prototype to production runs.'], ['Materials', 'Precision aluminium<br>and brass components']],
    })}

    <section class="solid" data-gl="rest">
      <div class="policy x">
        <div class="policy__main">
          <span class="tag" data-reveal>Manufacturing capabilities</span>
          <h2 class="h2" data-reveal>Precision CNC machining.</h2>
          <p class="small" data-reveal>Our manufacturing facility is equipped with multiple CNC 4 and 5 axes machining centres. These capabilities support the machining of precision aluminium and brass components, including parts that require multi-face machining and carefully controlled manufacturing processes.</p>
        </div>
        <div>
          <p class="commits__head mono">Machining capabilities</p>
          <ol class="commits">
            ${li(['CNC 4 &amp; 5 Axes machining centres for precision milling and multi-face machining requirements.', '1 x CNC Turning Centre (Lathe) for precision turning operations.', 'Machining support for prototype, development and production quantities.', 'Process planning and fixture design supported by in-house engineering.', 'Manufacturing of components to customer drawings and specifications.'])}
          </ol>
        </div>
      </div>
    </section>

    <div class="stages">
${PROCS.map((p, i) => `      <section class="tl" id="${p.id}" data-gl="${p.key}" data-pin style="--len:${p.len}">
        <div class="tl__pin">
          <div class="tl__view">
            <ol class="tl__list">
${PROCS.map((q, j) => `              <li><a href="#${q.id}"${j === i ? ' class="on" aria-current="step"' : ''}><i>0${j + 1}</i>${q.short}</a></li>`).join('\n')}
            </ol>
          </div>
          <div class="tl__text x">${tlStep({ tag: p.group, title: p.title, text: p.text, see: p.see, opts: p.opts, key: p.key, no: `0${i + 1}` })}
            <div class="meter" aria-hidden="true"><i></i></div>
          </div>
        </div>
      </section>`).join('\n')}
    </div>

    <section class="solid" data-gl="rest">
      <div class="ctab x">
        <div class="ctab__head">
          <span class="tag" data-reveal>Capabilities</span>
          <h2 class="h2" data-reveal>Materials, processes and finishes at a glance.</h2>
          <p class="small" data-reveal>We support a range of post-production finishing requirements to help customers receive components closer to their final application requirements.</p>
        </div>
${CAPS.map(([k, slug, name, text]) => `        <a class="ctab__row" href="#${slug}"><h3 class="h3">${name}</h3><p class="small">${text}</p><div class="ctab__ico">${ISO[k]}</div></a>`).join('\n')}
      </div>
    </section>
${next(R, 'parts-gallery/', 'Parts we make', 'The six part families we manufacture.')}
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'parts', path: 'parts-gallery/', scene: '', preload: 'stock/brass-machined-parts.webp',
    title: 'Parts We Make - Progressive Industries',
    desc: 'Parts we make: brackets and clamps, RF/MF enclosures and covers, aluminium extruded heat sinks, high precision electroplated parts, powder coated enclosures and printed panels.',
    body: (R) => `${hero(R, {
      sub: true, img: 'stock/brass-machined-parts.webp', alt: 'Rows of precision machined brass parts', tag: 'Parts we make', w: 1920, h: 1280,
      h1: 'Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks.',
      strip: [['Families', 'Six part families<br>shown below'], ['Finish', 'Plated, anodized, powder coated,<br>printed and marked'], ['Supply', 'Prototype to<br>production quantities']],
    })}

    <section class="solid" data-gl="rest" id="families">${partsViewer(R)}
    </section>
${next(R, 'quality/', 'Quality', 'How every part is inspected before dispatch.')}
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'quality', path: 'quality/', scene: 'metrology', preload: 'stock/caliper-measurement.webp',
    title: 'Quality - Progressive Industries',
    desc: 'Quality is an integral part of our manufacturing process: 100% inspection of all parts before dispatch, two Vision Measuring Machines and an ISO 9001:2015 quality management system certified by TÜV SÜD.',
    body: (R) => `${hero(R, {
      sub: true, img: 'stock/caliper-measurement.webp', alt: 'Digital micrometer measuring the thickness of a metal part', tag: 'Quality assurance',
      h1: 'Quality is an integral part of our manufacturing process.',
      strip: [['Inspection', '100% inspection of all<br>parts before dispatch'], ['Equipment', 'Two Vision Measuring<br>Machines (VMMs)'], ['Certification', 'ISO 9001:2015<br>TÜV SÜD America Inc.']],
    })}

    <section class="band x" data-gl="hero" aria-label="Inspection">
      <div class="band__text">
        <span class="tag" data-reveal>Inspection</span>
        <h2 class="h2" data-reveal>100% inspection of all parts before shipping.</h2>
        <p class="small" data-reveal>We carry out 100% inspection of all parts before shipping, ensuring components meet applicable customer drawings and specifications. Our quality department is equipped with two Vision Measuring Machines (VMMs) for precision dimensional inspection and verification of manufactured components.</p>
      </div>
    </section>
    <section class="solid" data-gl="rest">
      <div class="policy x">
        <div class="policy__main">
          <span class="tag" data-reveal>Our quality commitments</span>
          <h2 class="h2" data-reveal>Every part verified against customer drawings and specifications.</h2>
        </div>
        <div>
          <ol class="commits">
            ${li(['100% inspection of all parts before dispatch.', 'Precision dimensional inspection using two VMM machines.', 'Verification of components against customer drawings and specifications.', 'Monitoring of critical dimensions and manufacturing requirements.'])}
          </ol>
        </div>
      </div>
      <div class="policy x">
        <div class="policy__main">
          <span class="tag" data-reveal>Quality policy</span>
          <h2 class="h2" data-reveal>Progressive Industries is committed to consistently deliver products that meet Customer’s expectations, cost and delivery.</h2>
          <p class="small" data-reveal>We achieve this through:</p>
        </div>
        <div>
          <ol class="commits">
            <li data-reveal><i>01</i>Complying with requirements of Quality Management Systems and continuously improving its effectiveness.</li>
            <li data-reveal><i>02</i>Continuously monitoring product realisation processes for continual improvement and effectiveness through implementations.</li>
            <li data-reveal><i>03</i>Bring and facilitate total employee involvement to achieve and exceed Quality and commitment levels.</li>
          </ol>
          <div class="badge" data-reveal>
            <img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001 mark" loading="lazy">
            <div><b>ISO 9001:2015</b><span class="small">Manufacture of machined metal and plastic components. TÜV SÜD America Inc.</span></div>
          </div>
        </div>
      </div>
      <div class="cert x">
        <div class="cert__text">
          <span class="tag" data-reveal>Certificate</span>
          <h2 class="h3" data-reveal>ISO 9001:2015</h2>
          <p class="small" data-reveal>Issued to Progressive Industries by TÜV SÜD America Inc. for the manufacture of machined metal and plastic components.</p>
        </div>
        <figure data-reveal><img src="${R}assets/img/facility/iso-9001-2015-certificate.webp" width="1240" height="1755" alt="ISO 9001:2015 certificate issued to Progressive Industries by TÜV SÜD America Inc. for the manufacture of machined metal and plastic components" loading="lazy"></figure>
      </div>
      <div class="intro x" style="border-bottom:0">
        <span class="tag" data-reveal>In the inspection room</span>
        <h2 class="h2" data-reveal>Vision measuring and microscope inspection.</h2>
      </div>
      <div class="figs">
        ${fig(R, 'facility/quality-inspection.webp', 1253, 668, 'Vision measuring machine inspecting a machined part', '01', 'Vision measuring machine')}
        ${fig(R, 'facility/vision-measuring-system.webp', 1600, 557, 'Vision measuring system with illuminated stage', '02', 'Optical measurement')}
        ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting gold plated parts under a microscope', '03', 'Microscope inspection of plated parts')}
        ${fig(R, 'facility/vision-measuring-station.webp', 1600, 557, 'Measurement station with part on the stage and software on screen', '04', 'Measurement station')}
      </div>
    </section>
${next(R, 'contact-us/', 'Contact us', 'Send us your drawing or enquiry.')}
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'contact', path: 'contact-us/', scene: '',
    title: 'Contact Us - Progressive Industries',
    desc: 'Contact Progressive Industries: Unit 44 & 45, SDF III, Phase II, MEPZ, Tambaram, Chennai, Tamil Nadu – 600045, India. Phone +91 44-2262 3999. Email info@progindmfg.com. Get a quote.',
    body: (R) => `
    <section class="solid">
      <div class="intro x intro--top">
        <span class="tag" data-reveal>Contact us</span>
        <h1 class="h1" data-reveal>Business enquiries.</h1>
        <p class="small" data-reveal style="max-width:52ch;font-size:16px">For RFQs, new product development, prototype requirements and production sourcing enquiries. We are always here to serve you!</p>
      </div>
    </section>
    <section class="solid" id="quote">
      <div class="contact x">
        <div class="contact__info">
          <div>
            <span class="tag" data-reveal>Reach us</span>
            <h2 class="h3" data-reveal>Progressive Industries</h2>
            <a class="link" data-reveal href="https://www.google.com/maps/search/?api=1&amp;query=MEPZ+SEZ+Tambaram+Chennai+600045" target="_blank" rel="noopener">Open in Google Maps ${arrow}</a>
          </div>
          <dl class="info" data-reveal>
            <div><dt class="mono">Address</dt><dd>${ADDRESS}</dd></div>
            <div><dt class="mono">Phone</dt><dd><a href="tel:${TEL}">${PHONE}</a></dd></div>
            <div><dt class="mono">Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></div>
            <div><dt class="mono">Website</dt><dd>www.progressiveindustries.in</dd></div>
          </dl>
        </div>
        <form class="form" data-quote data-reveal method="post" action="mailto:${EMAIL}" enctype="text/plain">
          <div class="form__head"><h2 class="h3">Get a Quote</h2><p class="small">Tell us about the part, the material and the quantities you need.</p></div>
          <div class="form__row">
            <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" placeholder="Name*" autocomplete="name" required></div>
            <div class="field"><label for="f-phone">Phone Number</label><input id="f-phone" name="phone" type="tel" placeholder="Phone Number*" autocomplete="tel" required></div>
          </div>
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" placeholder="Email*" autocomplete="email" required></div>
          <div class="field"><label for="f-msg">Your Message</label><textarea id="f-msg" name="your_message" placeholder="Your Message"></textarea></div>
          <div class="form__foot">
            <p class="form__note" role="status">Submitting opens your email app with the enquiry addressed to ${EMAIL}.</p>
            <button class="btn" type="submit">Submit ${arrow}</button>
          </div>
        </form>
      </div>
    </section>`,
  },
];

for (const p of pages) {
  const file = join(ROOT, p.path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, layout(p));
  console.log('wrote', p.path + 'index.html');
}

// 404 page (absolute asset paths, because it can be served from any URL depth)
const nf = layout({
  id: '404', path: '', scene: '', title: 'Page not found - Progressive Industries', desc: 'The page you are looking for could not be found.',
  body: () => `
    <section class="nf solid" data-gl="rest">
      <div>
        <span class="tag">Error 404</span>
        <h1 class="tl__no">404</h1>
        <p class="small" style="margin:0 auto 26px;max-width:30ch">This page could not be found.</p>
        <a class="btn" href="/">Back to home ${arrow}</a>
      </div>
    </section>`,
}).replace(/(href|src)="(assets\/|\.\/)/g, (m, a, b) => `${a}="/${b === './' ? '' : b}`)
  .replace('"three":"./assets', '"three":"/assets').replace('"three/addons/":"./assets', '"three/addons/":"/assets')
  .replace(/href="(about-us|manufacturing|parts-gallery|quality|contact-us)\//g, 'href="/$1/')
  .replace('data-root=""', 'data-root="/"')
  .replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex">\n');
writeFileSync(join(ROOT, '404.html'), nf);
console.log('wrote 404.html');

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE}/${p.path}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /legacy/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('wrote sitemap.xml, robots.txt');
