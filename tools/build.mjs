#!/usr/bin/env node
// Static page generator for the Progressive Industries site.
// No dependencies:  node tools/build.mjs
// It writes plain .html files into the repository root. The generated files are
// committed, so hosting needs no build step; re-run this only after editing
// the shared layout or page content below.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://progressiveindustries.in';
const EMAIL = 'info@progindmfg.com';
const PHONE = '+91-44-2262 3999';
const TEL = '+914422623999';
const VIDEO_ID = 'TKwL5NFN7g8';

// [id, path, label]
const NAV = [
  ['about', 'about-us/', 'About us'],
  ['manufacturing', 'manufacturing/', 'Manufacturing'],
  ['parts', 'parts-gallery/', 'Parts gallery'],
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

// The five capability groups, worded as on the company's existing site.
const CAPS = [
  ['raw', 'raw-material', 'Raw Material', 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.'],
  ['mill', 'machining', 'Machining', 'CNC 4 &amp; 5 Axes Machining, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.'],
  ['treat', 'surface-treatments', 'Surface Treatments', 'Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.'],
  ['coat', 'surface-coatings', 'Surface Coatings', 'Gold, Silver, Tri-metal, Nickel, Anodizing'],
  ['mark', 'surface-marking', 'Surface Marking', 'Silk Screen Printing, Laser Marking, Adhesive Marking.'],
];

// One pinned 3D station per process on the manufacturing page.
// key = scene state, see = what the 3D shows (the scroll drives it), opts = variants stepped through while scrolling
const PROCS = [
  { key: 'raw', id: 'raw-material', group: 'Raw Material', short: 'Raw material', title: 'Extrusions &amp; rolled sections', text: 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.', see: 'Bar stock from the rack is sawn into blanks.', len: 220 },
  { key: 'mill', id: 'machining', group: 'Machining', short: 'CNC machining', title: 'CNC 4 &amp; 5 axes machining', text: 'CNC 4 &amp; 5 Axes Machining of customer specific parts, prototype to production runs.', see: 'The end mill roughs each cavity pocket in step-downs.', len: 300 },
  { key: 'drill', id: 'drilling-tapping', group: 'Machining', short: 'Drilling, tapping', title: 'Drilling, tapping', text: 'Drilling and Tapping on the machining centre.', see: 'The cover screw holes are drilled one by one.', len: 240 },
  { key: 'vibro', id: 'de-burring-polishing', group: 'Machining', short: 'De-burring, polishing', title: 'De-burring, vibro polishing, abrasive grinding', text: 'De-burring, Vibro polishing, Abrasive grinding.', see: 'Parts tumble with ceramic media in a vibratory bowl and come out bright.', len: 220 },
  { key: 'bend', id: 'sheet-metal', group: 'Machining', short: 'Sheet metal', title: 'Sheet metal processing', text: 'Sheet metal processing, profile machining, bending, riveting inserts.', see: 'A press brake bends the sheet over the V-die.', len: 220 },
  { key: 'treat', id: 'surface-treatments', group: 'Surface Treatments', short: 'Surface treatments', title: 'Surface treatments', text: 'Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.', see: 'The part turns on the conveyor hook and takes each finish in turn.', len: 300, opts: ['Conversion coatings', 'Powder Coat Painting', 'Bead Blasting', 'Hair Brush finish'] },
  { key: 'coat', id: 'surface-coatings', group: 'Surface Coatings', short: 'Surface coatings', title: 'Surface coatings', text: 'Gold, Silver, Tri-metal, Nickel, Anodizing', see: 'The hoist dips the rack in the plating tank, once per coating.', len: 340, opts: ['Gold', 'Silver', 'Tri-metal', 'Nickel', 'Anodizing'] },
  { key: 'mark', id: 'surface-marking', group: 'Surface Marking', short: 'Surface marking', title: 'Surface marking', text: 'Silk Screen Printing, Laser Marking, Adhesive Marking.', see: 'The laser writes the marking across the cover.', len: 240 },
];

// The four "about" texts of the existing site; shown on the home page around the 3D assembly.
const STORY = [
  ['In-house capability', 'In-house technical capability', 'Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.'],
  ['Full service', 'Full service for product realization', 'We offer full service for product realization, raw material development, machining, post processing, surface coating, surface plating, painting, printing &amp; marking to giving our customers quality commitment and cost effectiveness.'],
  ['Prototype to production', 'Prototype to production', 'We support prototype to production quantity supply and assist our customers in value engineering to improve manufacturability and cost effectiveness.'],
  ['Organization', 'A robust organization', 'We have a robust organization headed by technocrats, engineers, technicians and skilled members working to maintain sustained growth over the years, with focus to supply world class products and services.'],
];

// Questions answered only with statements from the company's existing site.
const FAQ = [
  ['Which parts do you manufacture?', 'We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks.'],
  ['Which raw materials do you work with?', 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.'],
  ['Which machining processes are available?', 'CNC 4 &amp; 5 Axes Machining, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.'],
  ['Which surface treatments, coatings and markings do you offer?', 'Surface treatments: Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish. Surface coatings: Gold, Silver, Tri-metal, Nickel, Anodizing. Surface marking: Silk Screen Printing, Laser Marking, Adhesive Marking.'],
  ['Do you supply prototypes as well as production quantities?', 'We support prototype to production quantity supply and assist our customers in value engineering to improve manufacturability and cost effectiveness.'],
  ['Which industries do you serve?', 'We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.'],
  ['Is your quality management system certified?', 'Yes. Our quality management system is certified to ISO 9001:2015 by TÜV SÜD America Inc. for the manufacture of machined metal and plastic components.'],
  ['How do I request a quote?', `Send your enquiry with the Get a Quote form on the contact page, by email to ${EMAIL} or by phone on ${PHONE}.`],
];

function layout({ id, path, title, desc, scene, body, preload }) {
  const R = path ? '../' : '';
  const url = `${SITE}/${path}`;
  const cur = (k) => (k === id ? ' aria-current="page"' : '');
  const nav = NAV.map(([k, p, label]) => `<a href="${R}${p}"${cur(k)}>${label}</a>`).join('\n      ');
  const menu = [['home', '', 'Home'], ...NAV, ['contact', 'contact-us/', 'Contact']]
    .map(([k, p, label], i) => `<li><a href="${R}${p || (R ? '' : './')}"${cur(k)}><i>0${i + 1}</i>${label}</a></li>`).join('\n      ');
  const foot = [['', 'Home'], ...NAV.map(([, p, l]) => [p, l]), ['contact-us/', 'Contact us']].map(([p, label]) => `<li><a href="${R}${p || (R ? '' : './')}">${label}</a></li>`).join('');
  const ld = {
    '@context': 'https://schema.org', '@type': 'Organization', name: 'Progressive Industries', url: SITE,
    logo: `${SITE}/assets/img/logo.svg`, email: EMAIL, telephone: PHONE, foundingDate: '1999',
    address: { '@type': 'PostalAddress', streetAddress: 'Unit 44-45, SDF-3, MEPZ-SEZ, Tambaram', addressLocality: 'Chennai', postalCode: '600045', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#0f0f0f">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Progressive Industries">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/img/facility/cnc-machine-shop.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="${R}assets/img/favicon.png">
  <link rel="preload" href="${R}assets/fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>${preload ? `\n  <link rel="preload" href="${R}assets/img/${preload}" as="image" fetchpriority="high">` : ''}
  <link rel="stylesheet" href="${R}assets/css/main.css">
  <script>document.documentElement.classList.add('js')</script>
  <script type="importmap">{"imports":{"three":"${R || './'}assets/vendor/three/build/three.module.min.js","three/addons/":"${R || './'}assets/vendor/three/jsm/"}}</script>
  <script type="module" src="${R}assets/js/app.js"></script>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body data-page="${id}" data-scene="${scene}" data-root="${R}">
  <a class="skip" href="#main">Skip to content</a>
  <canvas id="gl" aria-hidden="true"></canvas>

  <header class="head${preload ? ' dark' : ''}">
    <a class="logo" href="${R || './'}" aria-label="Progressive Industries — home"><img src="${R}assets/img/logo.svg" width="104" height="44" alt="Progressive Industries"><img src="${R}assets/img/logo-light.svg" width="104" height="44" alt="" aria-hidden="true"></a>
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
      <p class="h2 foot__big">Manufacturer of precision machined components and products.</p>
      <a class="btn btn--light" href="${R}contact-us/">Get a quote ${arrow}</a>
    </div>
    <div class="foot__grid">
      <div>
        <h4>[Reach us]</h4>
        <p>Progressive Industries<br>Unit 44-45, SDF-3, MEPZ-SEZ,<br>Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</p>
      </div>
      <div>
        <h4>[Contact info]</h4>
        <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a><br>Phone No: <a href="tel:${TEL}">${PHONE}</a><br>Website: www.progressiveindustries.in</p>
      </div>
      <div>
        <h4>[Information]</h4>
        <ul>${foot}</ul>
      </div>
      <div>
        <h4>[Certification]</h4>
        <div class="foot__iso"><img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001" loading="lazy"><p>ISO 9001:2015<br>TÜV SÜD</p></div>
      </div>
    </div>
    <div class="foot__bar mono">
      <span>© <span data-year>2026</span> Progressive Industries</span>
      <a href="#main">Back to the top ↑</a>
    </div>
  </footer>
</body>
</html>
`;
}

/* ---------- shared blocks ---------- */
const hero = (R, { img, alt, tag, h1, btns = '', strip, sub, b }) => `
    <section class="hero${sub ? ' hero--sub' : ''}" data-gl="rest" data-dark>
      <div class="hero__img"${b ? ` style="--b:${b}"` : ''}><img src="${R}assets/img/${img}" alt="${alt}" fetchpriority="high"></div>
      <div class="hero__in">
        <span class="tag tag--light">${tag}</span>
        <h1 class="h1">${h1}</h1>
        ${btns ? `<div class="hero__btns">${btns}</div>` : ''}
      </div>
      <div class="hero__strip x">
${strip.map(([k, v]) => `        <div><span class="mono">[${k}]</span><p class="mono">${v}</p></div>`).join('\n')}
      </div>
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

const partCard = (R, [slug, name, blurb, w, h], i) => {
  const q = `${R}contact-us/?part=${encodeURIComponent(name.replace(/&amp;/g, '&'))}`;
  return `
        <article class="part" data-reveal>
          <div class="part__top mono"><span>[Part family]</span><span>0${i + 1}</span></div>
          <a class="part__img" href="${q}" aria-label="${name}"><img src="${R}assets/img/parts/${slug}.webp" width="${w}" height="${h}" alt="${name} manufactured by Progressive Industries" loading="lazy"></a>
          <h3>${name}</h3>
          <p class="small">${blurb}</p>
          <a class="btn" href="${q}">Send enquiry ${arrow}</a>
        </article>`;
};

// photographs for the fly-through; positions are fixed so the layout is the same on every build
const FLY_IMGS = ['stock/cnc-end-mill', 'stock/brass-machined-parts', 'parts/rf-mf-enclosures-covers', 'stock/cnc-milling-coolant', 'stock/lathe-turning', 'parts/aluminium-extruded-heat-sinks', 'stock/cnc-machining-centre-stock', 'stock/drilling-coolant', 'parts/high-precision-electroplated-parts', 'stock/caliper-measurement', 'stock/cnc-milling-chips', 'stock/milling-machine', 'stock/cnc-tool-tip', 'parts/brackets-clamps', 'stock/lathe-chuck', 'stock/drilling-metal'];
const flyCards = (R) => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out = [];
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1; const a = rnd(); const b = rnd();
    const x = 50 + side * (20 + a * 62); const y = -12 + b * 124;
    const d = 420 + i * 196; const r = Math.round((rnd() - 0.5) * 34); const ry = Math.round((rnd() - 0.5) * 50);
    out.push(`<div class="fly__c" style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--d:${d};--r:${r}deg;--ry:${ry}deg"><img src="${R}assets/img/fly/${FLY_IMGS[i % FLY_IMGS.length].split('/')[1]}.webp" alt="" decoding="async" width="440" height="330"></div>`);
  }
  return out.join('\n          ');
};

const tlStep = ({ tag, title, text, see, opts, key, no, step }) => `
          <article class="tl__step${step === undefined ? ' cur' : step === 0 ? ' cur' : ''}"${step === undefined ? '' : ' data-step'}>
            <span class="tag" style="align-self:flex-start">${tag}</span>
            <h2 class="h1">${title}</h2>
            <div class="tl__body">
              <p class="small">${text}</p>
              ${opts ? `<div class="opts" role="group" aria-label="${tag} options">${opts.map((o, i) => `<button type="button" data-opt="${key}" data-jump="${((i + 0.75) / opts.length).toFixed(3)}">${o}</button>`).join('')}</div>` : ''}
              ${see ? `<p class="tl__see small"><span class="mono">[In 3D]</span>${see}</p>` : ''}
            </div>
            <div class="tl__foot"><span class="tl__no">${no}</span></div>
          </article>`;

/* -------------------------------------------------------------------------- */

const pages = [
  {
    id: 'home', path: '', scene: 'home', preload: 'stock/cnc-milling.webp',
    title: 'Progressive Industries - Manufacturer of precision machined components and products',
    desc: 'Precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation and LED lighting. CNC machining, surface treatments, plating and marking from Chennai, India.',
    body: (R) => `${hero(R, {
      img: 'stock/cnc-milling.webp', alt: 'End mill cutting an aluminium block on a CNC machining centre', tag: 'Since 1999', b: 0.85,
      h1: 'Precision machined<br>components &amp; products.',
      btns: `<a class="btn btn--light" href="${R}manufacturing/">Manufacturing ${arrow}</a><a class="btn btn--ghost" href="${R}parts-gallery/">Parts gallery ${arrow}</a>`,
      strip: [['Certification', 'ISO 9001:2015<br>TÜV SÜD'], ['Capabilities', 'CNC 4 &amp; 5 axes machining<br>Surface coatings &amp; marking'], ['Experience', 'Precision parts<br>manufacturing since 1999.']],
    })}

    <section class="fly solid" data-gl="rest" data-pin aria-label="About Progressive Industries">
      <div class="fly__pin">
        <div class="fly__space" aria-hidden="true">
          ${flyCards(R)}
        </div>
        <div class="fly__t">
          <p class="cur" data-step>We are into precision parts manufacturing since 1999,</p>
          <p data-step>focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
          <p data-step>Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks.</p>
        </div>
      </div>
    </section>

    <section class="solid" data-gl="rest" id="manufacturing">
      <figure class="bleed"><img src="${R}assets/img/facility/cnc-machine-shop.webp" width="1600" height="557" alt="Operators at a row of CNC machining centres on the Progressive Industries shop floor" loading="lazy"></figure>
      <div class="duo x">
        <div class="duo__main">
          <span class="tag" data-reveal>Manufacturing</span>
          <h2 class="h2" data-reveal>We contract manufacture customer specific parts. To support development and supply, prototype to production runs.</h2>
          <a class="btn" href="${R}manufacturing/" data-reveal>See every process in 3D ${arrow}</a>
        </div>
        <div class="duo__side"><div class="rows x">
          ${capRows(R, false)}
        </div></div>
      </div>
    </section>

    <section class="tl" id="story" data-gl="story" data-pin style="--len:440" aria-label="How we work">
      <div class="tl__pin">
        <div class="tl__view">
          <ol class="tl__list">
${STORY.map(([short], i) => `            <li data-mark${i === 0 ? ' class="cur"' : ''}><i>0${i + 1}</i>${short}</li>`).join('\n')}
          </ol>
          <span class="mono" style="font-size:11px;color:var(--grey)">[Scroll] The assembly opens into its machined parts</span>
        </div>
        <div class="tl__text x">${STORY.map(([, title, text], i) => tlStep({ tag: 'About us', title, text, no: `0${i + 1}`, step: i })).join('')}
          <div class="meter" aria-hidden="true"><i></i></div>
        </div>
      </div>
    </section>

    <section class="solid" data-gl="rest" id="parts">
      <figure class="bleed video" data-video="${VIDEO_ID}">
        <img src="${R}assets/img/facility/cad-cam-engineering.webp" width="1600" height="557" alt="Engineer programming a part in CAD/CAM software" loading="lazy">
        <button class="video__btn" type="button" aria-label="Play the Progressive Industries facility video">
          <span class="video__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.500z"/></svg>Play facility video</span>
        </button>
      </figure>
      <div class="duo x">
        <div class="duo__main">
          <span class="tag" data-reveal>Parts gallery</span>
          <h2 class="h2" data-reveal>Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks. Machined, finished, plated and marked.</h2>
          <a class="btn" href="${R}parts-gallery/" data-reveal>Parts gallery ${arrow}</a>
        </div>
        <div class="duo__side"><div class="rows x">
          ${PARTS.map(([, name], i) => `<a class="row" href="${R}parts-gallery/">${ICON.part}<span>${name}</span><i>0${i + 1}</i></a>`).join('\n          ')}
        </div></div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" id="quality">
      <div class="sys x">
        <div class="sys__main">
          <span class="tag" data-reveal>Quality</span>
          <h2 class="h2" data-reveal>Progressive Industries is committed to consistently deliver products that meet Customer’s expectations, cost and delivery.</h2>
          <a class="btn" href="${R}quality/" data-reveal>Quality ${arrow}</a>
        </div>
        <div>
          <div class="sys__g"><div>${ICON.cad}<b>In-house capability</b></div><ul><li>Process engineering</li><li>Fixture design</li><li>CAD &amp; CAM soft skills</li><li>Machine building experience</li></ul></div>
          <div class="sys__g"><div>${ICON.check}<b>Certified quality</b></div><ul><li>ISO 9001:2015</li><li>TÜV SÜD America Inc.</li><li>Quality Management Systems</li><li>Continual improvement</li></ul></div>
          <div class="sys__g"><div>${ICON.scale}<b>Prototype to production</b></div><ul><li>Prototype quantities</li><li>Production quantity supply</li><li>Value engineering</li><li>Manufacturability and cost effectiveness</li></ul></div>
          <div class="sys__g"><div>${ICON.team}<b>Full service</b></div><ul><li>Raw material development</li><li>Machining, post processing</li><li>Surface coating, surface plating</li><li>Painting, printing &amp; marking</li></ul></div>
        </div>
      </div>
    </section>
${cbox(R)}

    <section class="sec solid" data-gl="rest" aria-label="Part families">
      <div class="mq__head"><span class="tag">What we make</span></div>
      <div class="mq"><div class="mq__track">
${[0, 1].map((k) => PARTS.map(([slug, name, , w, h], i) => `        <a class="pc" href="${R}parts-gallery/"${k ? ' aria-hidden="true" tabindex="-1"' : ''}><div class="pc__img"><img src="${R}assets/img/parts/${slug}.webp" width="${w}" height="${h}" alt="${k ? '' : name}" loading="lazy"></div><div class="pc__foot"><h3>${name}</h3><span class="mono">0${i + 1}</span></div></a>`).join('\n')).join('\n')}
      </div></div>
    </section>

    <section class="sec solid" data-gl="rest" id="faq">
      <div class="faq x">
        <div class="faq__main"><span class="tag" data-reveal>FAQ</span><h2 class="h3" data-reveal>Questions?<br>Here are the answers.</h2></div>
        <div class="faq__list">
${FAQ.map(([q, a]) => `          <details><summary>${q}${plus}</summary><p>${a}</p></details>`).join('\n')}
        </div>
      </div>
    </section>`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'about', path: 'about-us/', scene: 'about', preload: 'facility/cnc-machine-shop.webp',
    title: 'About Us - Progressive Industries',
    desc: 'Progressive Industries has been manufacturing precision parts since 1999, offering full service product realization from raw material development to machining, plating, painting, printing and marking.',
    body: (R) => `${hero(R, {
      sub: true, img: 'facility/cnc-machine-shop.webp', alt: 'CNC machining centres on the Progressive Industries shop floor', tag: 'About us',
      h1: 'Manufacturer of precision machined components and products.',
      strip: [['Since', 'Precision parts<br>manufacturing since 1999.'], ['Markets', 'Wireless communication<br>Automation, LED lighting'], ['Location', 'MEPZ-SEZ, Tambaram<br>Chennai, India']],
    })}

    <section class="solid" data-gl="rest">
      <div class="intro x">
        <span class="tag" data-reveal>Progressive Industries</span>
        <h2 class="h2" data-reveal>We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</h2>
      </div>
      <div class="cells x">
${STORY.map(([short, title, text], i) => `        <article class="cell" data-reveal><span class="mono">[0${i + 1}] ${short}</span><h3>${title}</h3><p class="small">${text}</p></article>`).join('\n')}
      </div>
    </section>

    <section class="band x" data-gl="hero" aria-label="Full service product realization">
      <div class="band__text">
        <span class="tag" data-reveal>Product realization</span>
        <h2 class="h2" data-reveal>From raw material to a finished, marked assembly.</h2>
        <p class="small" data-reveal>We offer full service for product realization, raw material development, machining, post processing, surface coating, surface plating, painting, printing &amp; marking to giving our customers quality commitment and cost effectiveness.</p>
        <a class="btn" href="${R}manufacturing/" data-reveal>Manufacturing ${arrow}</a>
      </div>
      <p class="band__cap mono">[3D] Illustrative filter body, exploded view</p>
    </section>
    <section class="solid" data-gl="rest">
      <ol class="flow" aria-label="Full service product realization steps">
        ${['Raw material development', 'Machining', 'Post processing', 'Surface coating', 'Surface plating', 'Painting', 'Printing', 'Marking'].map((s, i) => `<li><i>0${i + 1}</i>${s}</li>`).join('')}
      </ol>
      <div class="intro x" style="border-bottom:0">
        <span class="tag" data-reveal>Inside the facility</span>
        <h2 class="h2" data-reveal>Technocrats, engineers, technicians and skilled members, with focus to supply world class products and services.</h2>
      </div>
      <div class="figs">
        ${fig(R, 'facility/cnc-machining-centre.webp', 1400, 1050, 'CNC machining centre used at Progressive Industries', '[01]', 'CNC machining centre')}
        ${fig(R, 'facility/cad-cam-engineering.webp', 1600, 557, 'Engineer programming a part in CAD/CAM software', '[02]', 'CAD &amp; CAM')}
        ${fig(R, 'stock/cnc-control.webp', 1920, 1280, 'Tool path on the touch screen of a CNC control', '[03]', 'Process engineering')}
        ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting plated parts under a microscope', '[04]', 'Inspection')}
      </div>
    </section>
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'manufacturing', path: 'manufacturing/', scene: 'process', preload: 'stock/cnc-milling-coolant.webp',
    title: 'Manufacturing - Progressive Industries',
    desc: 'Contract manufacturing of customer specific parts: enclosures, housings, filter bodies, switch bodies, brackets, panels and heatsinks. Raw material, CNC 4 & 5 axes machining, surface treatments, coatings and marking.',
    body: (R) => `${hero(R, {
      sub: true, b: 0.95, img: 'stock/cnc-milling-coolant.webp', alt: 'CNC milling cutter machining a part under coolant', tag: 'Manufacturing',
      h1: 'We contract manufacture customer specific parts.',
      btns: `<a class="btn btn--light" href="#raw-material">Follow a part through the shop ${arrow}</a>`,
      strip: [['Parts', 'Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks'], ['Supply', 'To support development and supply, prototype to production runs.'], ['Processes', 'Eight stations, each<br>running in 3D as you scroll.']],
    })}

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
        </div>
${CAPS.map(([k, slug, name, text]) => `        <a class="ctab__row" href="#${slug}"><h3 class="h3">${name}</h3><p class="small">${text}</p><div class="ctab__ico">${ISO[k]}</div></a>`).join('\n')}
      </div>
    </section>
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'parts', path: 'parts-gallery/', scene: 'field', preload: 'stock/brass-machined-parts.webp',
    title: 'Parts Gallery - Progressive Industries',
    desc: 'Parts gallery: brackets and clamps, RF/MF enclosures and covers, aluminium extruded heat sinks, high precision electroplated parts, powder coated enclosures and printed panels.',
    body: (R) => `${hero(R, {
      sub: true, b: 0.6, img: 'stock/brass-machined-parts.webp', alt: 'Rows of precision machined brass parts', tag: 'Parts gallery',
      h1: 'Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks.',
      strip: [['Families', 'Six part families<br>shown below.'], ['Finish', 'Plated, powder coated,<br>printed and marked.'], ['Supply', 'Prototype to<br>production runs.']],
    })}

    <section class="band x" data-gl="hero" aria-label="Parts on the bench">
      <div class="band__text">
        <span class="tag" data-reveal>Customer specific parts</span>
        <h2 class="h2" data-reveal>We contract manufacture customer specific parts.</h2>
        <p class="small" data-reveal>Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks. Choose a family below to send an enquiry about it.</p>
        <a class="btn" href="#families" data-reveal>Part families ${arrow}</a>
      </div>
      <p class="band__cap mono">[3D] Illustrative parts laid out on the bench</p>
    </section>
    <section class="solid" data-gl="rest" id="families">
      <div class="pgrid x">${PARTS.map((p, i) => partCard(R, p, i)).join('')}
      </div>
    </section>
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'quality', path: 'quality/', scene: 'metrology', preload: 'stock/caliper-measurement.webp',
    title: 'Quality - Progressive Industries',
    desc: 'Progressive Industries is committed to consistently deliver products that meet customer’s expectations, cost and delivery. ISO 9001:2015 quality management system certified by TÜV SÜD.',
    body: (R) => `${hero(R, {
      sub: true, b: 0.9, img: 'stock/caliper-measurement.webp', alt: 'Digital micrometer measuring the thickness of a metal part', tag: 'Quality policy',
      h1: 'Committed to consistently deliver products that meet Customer’s expectations, cost and delivery.',
      strip: [['Certification', 'ISO 9001:2015<br>TÜV SÜD America Inc.'], ['Scope', 'Manufacture of machined metal and plastic components.'], ['Method', 'Monitoring product<br>realisation processes.']],
    })}

    <section class="band x" data-gl="hero" aria-label="Inspection">
      <div class="band__text">
        <span class="tag" data-reveal>Inspection</span>
        <h2 class="h2" data-reveal>Continuously monitoring product realisation processes.</h2>
        <p class="small" data-reveal>For continual improvement and effectiveness through implementations. In the 3D view the stage of a vision measuring machine steps from feature to feature of the part.</p>
      </div>
      <p class="band__cap mono">[3D] Vision measuring machine</p>
    </section>
    <section class="solid" data-gl="rest">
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
        <h2 class="h2" data-reveal>Total employee involvement to achieve and exceed Quality and commitment levels.</h2>
      </div>
      <div class="figs">
        ${fig(R, 'facility/quality-inspection.webp', 1253, 668, 'Vision measuring machine inspecting a machined part', '[01]', 'Vision measuring system')}
        ${fig(R, 'facility/vision-measuring-system.webp', 1600, 557, 'Vision measuring system with illuminated stage', '[02]', 'Optical measurement')}
        ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting gold plated parts under a microscope', '[03]', 'Microscope inspection of plated parts')}
        ${fig(R, 'facility/vision-measuring-station.webp', 1600, 557, 'Measurement station with part on the stage and software on screen', '[04]', 'Measurement station')}
      </div>
    </section>
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'contact', path: 'contact-us/', scene: 'globe',
    title: 'Contact Us - Progressive Industries',
    desc: 'Contact Progressive Industries: Unit 44-45, SDF-3, MEPZ-SEZ, Tambaram, Chennai - 600 045, Tamil Nadu, India. Phone +91-44-2262 3999. Email info@progindmfg.com. Get a quote.',
    body: (R) => `
    <section class="band x" data-gl="hero" style="margin-top:0;min-height:84svh">
      <div class="band__text">
        <span class="tag" data-reveal>Contact us</span>
        <h1 class="h2" data-reveal>We are always here to serve you!</h1>
        <p class="small" data-reveal>Precision parts from Chennai, exported to US industries involved in wireless communication, automation, LED lighting.</p>
        <a class="btn" href="#quote" data-reveal>Get a quote ${arrow}</a>
      </div>
      <p class="band__cap mono">[3D] Chennai and export routes to the United States</p>
    </section>
    <section class="solid" data-gl="form" id="quote">
      <div class="contact x" style="border-top:0">
        <div class="contact__info">
          <div>
            <span class="tag" data-reveal>Reach us</span>
            <h2 class="h3" data-reveal>Progressive Industries</h2>
            <a class="link" data-reveal href="https://www.google.com/maps/search/?api=1&amp;query=MEPZ-SEZ+Tambaram+Chennai+600045" target="_blank" rel="noopener">Open in Google Maps ${arrow}</a>
          </div>
          <dl class="info" data-reveal>
            <div><dt class="mono">Address</dt><dd>Unit 44-45, SDF-3,<br>MEPZ-SEZ, Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</dd></div>
            <div><dt class="mono">Phone no</dt><dd><a href="tel:${TEL}">${PHONE}</a></dd></div>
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
  id: '404', path: '', scene: 'field', title: 'Page not found - Progressive Industries', desc: 'The page you are looking for could not be found.',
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
