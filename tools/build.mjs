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

// [id, path, label, section number shown in the navigation]
const NAV = [
  ['about', 'about-us/', 'About us', '1.0'],
  ['manufacturing', 'manufacturing/', 'Manufacturing', '2.0'],
  ['parts', 'parts-gallery/', 'Parts gallery', '3.0'],
  ['quality', 'quality/', 'Quality', '4.0'],
];

const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg>';
const plus = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M8 1v14M1 8h14"/></svg>';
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
  ['1', 'raw-material', 'Raw Material', 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.'],
  ['2', 'machining', 'Machining', 'CNC 4 &amp; 5 Axes Machining, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.'],
  ['3', 'surface-treatments', 'Surface Treatments', 'Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.'],
  ['4', 'surface-coatings', 'Surface Coatings', 'Gold, Silver, Tri-metal, Nickel, Anodizing'],
  ['5', 'surface-marking', 'Surface Marking', 'Silk Screen Printing, Laser Marking, Adhesive Marking.'],
];

// One pinned 3D station per process on the manufacturing page.
// key = scene state, see = what the 3D shows (scroll drives it), opts = variants stepped through while scrolling
const PROCS = [
  { key: 'raw', id: 'raw-material', no: '1.0', group: 'Raw Material', title: 'Extrusions &amp; rolled sections', text: 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.', see: 'Bar stock from the rack is sawn into blanks.', len: 220 },
  { key: 'mill', id: 'machining', no: '2.1', group: 'Machining', title: 'CNC 4 &amp; 5 axes machining', text: 'CNC 4 &amp; 5 Axes Machining of customer specific parts, prototype to production runs.', see: 'The end mill roughs each cavity pocket in step-downs.', len: 300 },
  { key: 'drill', id: 'drilling-tapping', no: '2.2', group: 'Machining', title: 'Drilling, tapping', text: 'Drilling and Tapping on the machining centre.', see: 'The cover screw holes are drilled one by one.', len: 240 },
  { key: 'vibro', id: 'de-burring-polishing', no: '2.3', group: 'Machining', title: 'De-burring, vibro polishing, abrasive grinding', text: 'De-burring, Vibro polishing, Abrasive grinding.', see: 'Parts tumble with ceramic media in a vibratory bowl and come out bright.', len: 220 },
  { key: 'bend', id: 'sheet-metal', no: '2.4', group: 'Machining', title: 'Sheet metal processing', text: 'Sheet metal processing, profile machining, bending, riveting inserts.', see: 'A press brake bends the sheet over the V-die.', len: 220 },
  { key: 'treat', id: 'surface-treatments', no: '3.0', group: 'Surface Treatments', title: 'Surface treatments', text: 'Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.', see: 'The part turns on the conveyor hook and takes each finish in turn.', len: 300, opts: ['Conversion coatings', 'Powder Coat Painting', 'Bead Blasting', 'Hair Brush finish'] },
  { key: 'coat', id: 'surface-coatings', no: '4.0', group: 'Surface Coatings', title: 'Surface coatings', text: 'Gold, Silver, Tri-metal, Nickel, Anodizing', see: 'The hoist dips the rack in the plating tank, once per coating.', len: 340, opts: ['Gold', 'Silver', 'Tri-metal', 'Nickel', 'Anodizing'] },
  { key: 'mark', id: 'surface-marking', no: '5.0', group: 'Surface Marking', title: 'Surface marking', text: 'Silk Screen Printing, Laser Marking, Adhesive Marking.', see: 'The laser writes the marking across the cover.', len: 240 },
];

function layout({ id, path, title, desc, scene, body }) {
  const R = path ? '../' : '';
  const url = `${SITE}/${path}`;
  const nav = NAV.map(([k, p, label, no]) => `<a href="${R}${p}"${k === id ? ' aria-current="page"' : ''}><i>${no}</i>${label}</a>`).join('\n      ');
  const menu = [['home', '', 'Home', '0.0'], ...NAV, ['contact', 'contact-us/', 'Contact', '5.0']]
    .map(([k, p, label, no]) => `<li><a href="${R}${p || (R ? '' : './')}"${k === id ? ' aria-current="page"' : ''}><i>${no}</i>${label}</a></li>`).join('\n      ');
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
  <meta name="theme-color" content="#dcdcda">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Progressive Industries">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/img/facility/cnc-machine-shop.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="${R}assets/img/favicon.png">
  <link rel="preload" href="${R}assets/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${R}assets/css/main.css">
  <script>document.documentElement.classList.add('js')</script>
  <script type="importmap">{"imports":{"three":"${R || './'}assets/vendor/three/build/three.module.min.js","three/addons/":"${R || './'}assets/vendor/three/jsm/"}}</script>
  <script type="module" src="${R}assets/js/app.js"></script>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body data-page="${id}" data-scene="${scene}" data-root="${R}">
  <a class="skip" href="#main">Skip to content</a>
  <canvas id="gl" aria-hidden="true"></canvas>

  <header class="head">
    <a class="logo" href="${R || './'}" aria-label="Progressive Industries — home"><img src="${R}assets/img/logo.svg" width="100" height="42" alt="Progressive Industries"></a>
    <nav class="nav" aria-label="Primary">
      ${nav}
    </nav>
    <a class="head__cta" href="${R}contact-us/"${id === 'contact' ? ' aria-current="page"' : ''}>Contact</a>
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

  <footer class="foot">
    <div class="wrap">
      <div class="foot__top">
        <p class="foot__big">Manufacturer of precision machined components and products.</p>
        <a class="btn btn--accent" href="${R}contact-us/">Get a quote ${arrow}</a>
      </div>
      <div class="foot__grid">
        <div>
          <h4>Reach Us</h4>
          <p>Progressive Industries<br>Unit 44-45, SDF-3, MEPZ-SEZ,<br>Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</p>
        </div>
        <div>
          <h4>Contact Info</h4>
          <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a><br>Phone No: <a href="tel:${TEL}">${PHONE}</a><br>Website: www.progressiveindustries.in</p>
        </div>
        <div>
          <h4>Information</h4>
          <ul class="foot__nav">${foot}</ul>
        </div>
        <div class="foot__iso">
          <img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001" loading="lazy">
          <p>ISO 9001:2015<br>TÜV SÜD</p>
        </div>
      </div>
      <div class="foot__bar">
        <span>© <span data-year>2026</span> Progressive Industries. All rights reserved.</span>
        <a href="#main">Back to the top ↑</a>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

const cta = (R) => `
    <section class="sec cta blue" data-gl="cta">
      <div class="wrap">
        <p class="note" data-reveal>Get in Touch</p>
        <h2 class="display" data-reveal>We are always here to serve you!</h2>
        <div class="cta__row" data-reveal>
          <a class="btn btn--accent" href="mailto:${EMAIL}">Email Us ${arrow}</a>
          <a class="btn" href="tel:${TEL}">Call Us: ${PHONE}</a>
          <a class="btn" href="${R}contact-us/">Get a Quote ${arrow}</a>
        </div>
      </div>
    </section>`;

const crumbs = (R, label) => `<ol class="crumbs" data-reveal><li><a href="${R}">Home</a></li><li aria-current="page">${label}</li></ol>`;

const fig = (R, src, w, h, alt, cap, sub, cls = '', extra = '') =>
  `<figure class="fig ${cls}" data-reveal${extra}><div class="fig__img"><img src="${R}assets/img/${src}" width="${w}" height="${h}" alt="${alt}" loading="lazy"></div><figcaption><span>${cap}</span><span>${sub}</span></figcaption></figure>`;

// accordion of the five capability groups (native <details>, no script needed)
const capList = (R, onPage) => `
        <div class="acc" data-reveal>
${CAPS.map(([no, slug, name, text], i) => `          <details class="acc__item"${i === 1 ? ' open' : ''}>
            <summary><span><i>2.${no}</i>${name}</span>${plus}</summary>
            <div class="acc__body"><p>${text}</p><a class="link" href="${onPage ? '' : `${R}manufacturing/`}#${slug}">See it running in 3D ${arrow}</a></div>
          </details>`).join('\n')}
        </div>`;

const partCard = (R, [slug, name, blurb, w, h], i, big) => {
  const q = `contact-us/?part=${encodeURIComponent(name.replace(/&amp;/g, '&'))}`;
  return `
          <article class="part" data-reveal>
            <a class="part__img" href="${R}${big ? q : 'parts-gallery/'}" aria-label="${name}">
              <img src="${R}assets/img/parts/${slug}.webp" width="${w}" height="${h}" alt="${name} manufactured by Progressive Industries" loading="lazy">
            </a>
            <div class="part__meta">
              <div>
                <span class="note">3.${i + 1}</span>
                <h3>${name}</h3>
                ${big ? `<p>${blurb}</p>` : ''}
              </div>
              ${big ? `<a class="btn btn--sm btn--accent" href="${R}${q}">Send Enquiry ${arrow}</a>` : ''}
            </div>
          </article>`;
};

const boxHead = (no, title, sub = '') => `
        <div class="box-head" data-reveal>
          <h2 class="h1">${title}</h2><span class="num">${no}</span>
          ${sub ? `<p>${sub}</p>` : ''}
        </div>`;

/* -------------------------------------------------------------------------- */
const pages = [
  {
    id: 'home', path: '', scene: 'home',
    title: 'Progressive Industries - Manufacturer of precision machined components and products',
    desc: 'Precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation and LED lighting. CNC machining, surface treatments, plating and marking from Chennai, India.',
    body: (R) => `
    <section class="hero" data-gl="hero">
      <div class="brackets" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="wrap hero__in">
        <h1 class="display">Precision machined<br>components &amp; products</h1>
        <p class="hero__copy">We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
        <a class="down" href="#story" aria-label="Scroll to the next section"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M8 1v13M3 9l5 5 5-5"/></svg></a>
      </div>
      <ul class="hero__tags note"><li>Wireless communication</li><li>Automation</li><li>LED lighting</li></ul>
    </section>

    <section class="story" id="story" data-gl="story" data-pin aria-label="About Progressive Industries">
      <div class="story__pin">
        <article class="story__b story__b--1" data-step><h2 class="note">1.1 In-house capability</h2><p>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p></article>
        <article class="story__b story__b--2" data-step><h2 class="note">1.2 Full service</h2><p>We offer full service for product realization, raw material development, machining, post processing, surface coating, surface plating, painting, printing &amp; marking to giving our customers quality commitment and cost effectiveness.</p></article>
        <article class="story__b story__b--3" data-step><h2 class="note">1.3 Prototype to production</h2><p>We support prototype to production quantity supply and assist our customers in value engineering to improve manufacturability and cost effectiveness.</p></article>
        <article class="story__b story__b--4" data-step><h2 class="note">1.4 Organization</h2><p>We have a robust organization headed by technocrats, engineers, technicians and skilled members working to maintain sustained growth over the years, with focus to supply world class products and services.</p></article>
      </div>
    </section>

    <section class="sec solid statement" data-gl="rest">
      <div class="brackets" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="wrap">
        <p class="statement__p" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks</p>
        <p data-reveal><a class="link" href="${R}about-us/">About us ${arrow}</a></p>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" id="manufacturing">
      <div class="wrap grid-2">
        <div>${boxHead('2.0', 'Manufacturing', 'To support development and supply, prototype to production runs.')}
          <p data-reveal><a class="btn btn--accent" href="${R}manufacturing/">Watch every process in 3D ${arrow}</a></p>
        </div>
        <div>${capList(R, false)}
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" id="parts">
      <div class="wrap grid-2 grid-2--rev">
        <div>${boxHead('3.0', 'Parts<br>gallery', 'We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks')}
          <p data-reveal><a class="btn btn--accent" href="${R}parts-gallery/">View parts gallery ${arrow}</a></p>
        </div>
        <div class="tabs" data-tabs data-reveal>
          <div class="tabs__bar" role="tablist" aria-label="Part families">
${PARTS.map(([slug, name], i) => `            <button role="tab" type="button" aria-selected="${i === 0}" data-tab="${i}">${name.replace(/^(High Precision |Aluminium Extruded |Powder Coated |RF\/MF )/, '')}</button>`).join('\n')}
          </div>
${PARTS.map(([slug, name, blurb, w, h], i) => `          <figure class="tabs__pane${i === 0 ? ' on' : ''}" data-pane="${i}">
            <img src="${R}assets/img/parts/${slug}.webp" width="${w}" height="${h}" alt="${name} manufactured by Progressive Industries" loading="lazy">
            <figcaption><strong>${name}</strong><a class="link" href="${R}contact-us/?part=${encodeURIComponent(name.replace(/&amp;/g, '&'))}">Send Enquiry ${arrow}</a></figcaption>
          </figure>`).join('\n')}
          <div class="tabs__nav"><button type="button" data-prev aria-label="Previous part family"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M15 8H2M7 3L2 8l5 5"/></svg></button><button type="button" data-next aria-label="Next part family">${arrow}</button></div>
        </div>
      </div>
    </section>

    <section class="solid bleed" data-gl="rest">
      <div class="video" data-reveal data-video="${VIDEO_ID}">
        <img src="${R}assets/img/facility/cnc-machine-shop.webp" width="1600" height="557" alt="CNC machining centres on the Progressive Industries shop floor" loading="lazy">
        <button class="video__btn" type="button" aria-label="Play the Progressive Industries facility video">
          <span class="video__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg>Play facility video</span>
        </button>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" id="quality">
      <div class="wrap grid-2">
        <div>${boxHead('4.0', 'Quality', 'Progressive Industries is committed to consistently deliver products that meet Customer’s expectations, cost and delivery.')}
          <p data-reveal><a class="btn btn--accent" href="${R}quality/">Learn more ${arrow}</a></p>
        </div>
        <div class="mosaic" data-reveal>
          <div class="tile tile--accent"><b>1999</b><span>Precision parts manufacturing since</span></div>
          <div class="tile tile--img"><img src="${R}assets/img/facility/quality-inspection.webp" width="1253" height="668" alt="Vision measuring machine inspecting a machined part" loading="lazy"></div>
          <div class="tile tile--img"><img src="${R}assets/img/facility/cnc-machining-centre.webp" width="1400" height="1050" alt="CNC machining centre" loading="lazy"></div>
          <div class="tile"><b>4 &amp; 5</b><span>Axes CNC machining</span></div>
          <div class="tile"><b class="sm">ISO<br>9001:2015</b><span>Quality management system, TÜV SÜD</span></div>
          <div class="tile tile--dark"><span>Prototype to production quantity supply</span></div>
        </div>
      </div>
    </section>
${cta(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'about', path: 'about-us/', scene: 'about',
    title: 'About Us - Progressive Industries',
    desc: 'Progressive Industries has been manufacturing precision parts since 1999, offering full service product realization from raw material development to machining, plating, painting, printing and marking.',
    body: (R) => `
    <section class="phero" data-gl="hero">
      <div class="wrap">
        ${crumbs(R, 'About Us')}
        <h1 class="display" data-reveal>About Us</h1>
        <div class="phero__row">
          <p class="lead" data-reveal>Manufacturer of precision machined components and products.</p>
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest">
      <div class="wrap">
        <div class="split">
          <div class="duo">
            ${fig(R, 'facility/cnc-machining-centre.webp', 1400, 1050, 'CNC machining centre used at Progressive Industries', 'Fig. 1', 'CNC machining centre', 'fig--tall')}
            ${fig(R, 'stock/machine-operator.webp', 1600, 1067, 'Machinist operating equipment', 'Fig. 2', 'Machine building experience', 'fig--sq')}
          </div>
          <div class="split__text">
            <p class="note" data-reveal>Since 1999</p>
            <h2 class="h2" data-reveal>Progressive Industries</h2>
            <p class="lead" data-reveal>We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
            <p class="body" data-reveal>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec blue solid" data-gl="wire">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>General notes</p>
            <h2 class="h2" data-reveal>Full service for product realization</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Quality commitment and cost effectiveness, from prototype to production quantity supply.</p>
        </div>
        <div class="notes">
          <article data-reveal>
            <span class="tag"><b>1</b>Engineering</span>
            <h3>In-house technical capability</h3>
            <p>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p>
          </article>
          <article data-reveal>
            <span class="tag"><b>2</b>Full service</span>
            <h3>Product realization</h3>
            <p>We offer full service for product realization, raw material development, machining, post processing, surface coating, surface plating, painting, printing &amp; marking to giving our customers quality commitment and cost effectiveness.</p>
          </article>
          <article data-reveal>
            <span class="tag"><b>3</b>Scale</span>
            <h3>Prototype to production</h3>
            <p>We support prototype to production quantity supply and assist our customers in value engineering to improve manufacturability and cost effectiveness.</p>
          </article>
          <article data-reveal>
            <span class="tag"><b>4</b>People</span>
            <h3>A robust organization</h3>
            <p>We have a robust organization headed by technocrats, engineers, technicians and skilled members working to maintain sustained growth over the years, with focus to supply world class products and services.</p>
          </article>
        </div>
        <ol class="flow" data-reveal aria-label="Full service product realization steps">
          <li><i>Step 1</i>Raw material development</li>
          <li><i>Step 2</i>Machining</li>
          <li><i>Step 3</i>Post processing</li>
          <li><i>Step 4</i>Surface coating</li>
          <li><i>Step 5</i>Surface plating</li>
          <li><i>Step 6</i>Painting</li>
          <li><i>Step 7</i>Printing</li>
          <li><i>Step 8</i>Marking</li>
        </ol>
      </div>
    </section>

    <section class="sec solid" data-gl="rest">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>Inside the facility</p>
            <h2 class="h2" data-reveal>Technocrats, engineers, technicians</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Working to maintain sustained growth over the years, with focus to supply world class products and services.</p>
        </div>
        <div class="strip">
          ${fig(R, 'facility/cnc-machine-shop.webp', 1600, 557, 'Operators at a row of CNC machining centres', 'Fig. 3', 'CNC machine shop')}
          ${fig(R, 'facility/cad-cam-engineering.webp', 1600, 557, 'Engineer programming a part in CAD/CAM software', 'Fig. 4', 'CAD &amp; CAM')}
          ${fig(R, 'stock/engineering-drawings.webp', 1600, 1067, 'Engineer reviewing technical drawings', 'Fig. 5', 'Process engineering, fixture design')}
          ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting plated parts under a microscope', 'Fig. 6', 'Inspection')}
        </div>
      </div>
    </section>
${cta(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'manufacturing', path: 'manufacturing/', scene: 'process',
    title: 'Manufacturing - Progressive Industries',
    desc: 'Contract manufacturing of customer specific parts: enclosures, housings, filter bodies, switch bodies, brackets, panels and heatsinks. Raw material, CNC 4 & 5 axes machining, surface treatments, coatings and marking.',
    body: (R) => `
    <section class="phero" data-gl="intro">
      <div class="wrap">
        ${crumbs(R, 'Manufacturing')}
        <h1 class="display" data-reveal>Manufacturing</h1>
        <div class="phero__row">
          <div>
            <p class="lead" data-reveal>We contract manufacture customer specific parts</p>
            <ul class="chips" data-reveal>
              <li class="chip">Enclosures</li><li class="chip">Housings</li><li class="chip">Filter Body</li><li class="chip">Switch Body</li><li class="chip">Brackets</li><li class="chip">Panels</li><li class="chip">Heatsinks</li>
            </ul>
            <p class="note hint" data-reveal>Scroll: each process below runs in 3D as you move down the page</p>
          </div>
        </div>
      </div>
    </section>

    <nav class="rail" aria-label="Processes">
      ${PROCS.map((p) => `<a href="#${p.id}" title="${p.title}">${p.no}</a>`).join('')}
    </nav>

    <div class="stages">
${PROCS.map((p) => `      <section class="proc" id="${p.id}" data-gl="${p.key}" data-pin style="--len:${p.len}">
        <div class="proc__pin"><div class="wrap">
          <article class="panel">
            <header class="panel__head"><span class="num">${p.no}</span><span class="note">${p.group}</span></header>
            <h2 class="h2">${p.title}</h2>
            <p class="panel__text">${p.text}</p>
            ${p.opts ? `<div class="opts" role="group" aria-label="${p.group} options">${p.opts.map((o, i) => `<button type="button" data-opt="${p.key}" data-jump="${((i + 0.75) / p.opts.length).toFixed(3)}">${o}</button>`).join('')}</div>` : ''}
            <p class="panel__see"><span class="note">In 3D</span>${p.see}</p>
            <div class="meter" aria-hidden="true"><i></i></div>
          </article>
        </div></div>
      </section>`).join('\n')}
    </div>

    <section class="sec solid" data-gl="rest">
      <div class="wrap grid-2">
        <div>${boxHead('2.0', 'Capabilities', 'To support development and supply, prototype to production runs.')}
          <p data-reveal><a class="btn btn--accent" href="${R}parts-gallery/">See the parts gallery ${arrow}</a></p>
        </div>
        <div>${capList(R, true)}
        </div>
      </div>
    </section>
${cta(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'parts', path: 'parts-gallery/', scene: 'field',
    title: 'Parts Gallery - Progressive Industries',
    desc: 'Parts gallery: brackets and clamps, RF/MF enclosures and covers, aluminium extruded heat sinks, high precision electroplated parts, powder coated enclosures and printed panels.',
    body: (R) => `
    <section class="phero" data-gl="hero">
      <div class="wrap">
        ${crumbs(R, 'Parts Gallery')}
        <h1 class="display" data-reveal>Parts Gallery</h1>
        <div class="phero__row">
          <p class="lead" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks</p>
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" style="padding-top:40px">
      <div class="wrap">
        <div class="parts parts--lg">${PARTS.map((p, i) => partCard(R, p, i, true)).join('')}
        </div>
      </div>
    </section>
${cta(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'quality', path: 'quality/', scene: 'metrology',
    title: 'Quality - Progressive Industries',
    desc: 'Progressive Industries is committed to consistently deliver products that meet customer’s expectations, cost and delivery. ISO 9001:2015 quality management system certified by TÜV SÜD.',
    body: (R) => `
    <section class="phero" data-gl="hero">
      <div class="wrap">
        ${crumbs(R, 'Quality')}
        <h1 class="display" data-reveal>Quality</h1>
        <div class="phero__row">
          <p class="lead" data-reveal>Progressive Industries is committed to consistently deliver products that meet Customer’s expectations, cost and delivery.</p>
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest" style="padding-top:40px">
      <div class="wrap">
        <div class="policy" data-reveal>
          <div class="policy__head"><span>Quality policy</span><span>Progressive Industries</span></div>
          <p>Progressive Industries is committed to consistently deliver products that meet Customer’s expectations, cost and delivery.</p>
        </div>
        <div class="split" style="align-items:start;margin-top:clamp(50px,7vw,100px)">
          <div class="split__text">
            <p class="note" data-reveal>Notes</p>
            <h2 class="h2" data-reveal>We achieve this through:</h2>
            <ol class="commits">
              <li data-reveal>Complying with requirements of Quality Management Systems and continuously improving its effectiveness.</li>
              <li data-reveal>Continuously monitoring product realisation processes for continual improvement and effectiveness through implementations.</li>
              <li data-reveal>Bring and facilitate total employee involvement to achieve and exceed Quality and commitment levels.</li>
            </ol>
            <div class="badge" data-reveal>
              <img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001 mark" loading="lazy">
              <div><b>ISO 9001:2015</b><span>Manufacture of machined metal and plastic components. TÜV SÜD America Inc.</span></div>
            </div>
          </div>
          <figure class="cert" data-reveal>
            <img src="${R}assets/img/facility/iso-9001-2015-certificate.webp" width="1240" height="1755" alt="ISO 9001:2015 certificate issued to Progressive Industries by TÜV SÜD America Inc. for the manufacture of machined metal and plastic components" loading="lazy">
          </figure>
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>Inspection</p>
            <h2 class="h2" data-reveal>Monitoring product realisation</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Continuously monitoring product realisation processes for continual improvement and effectiveness.</p>
        </div>
        <div class="strip">
          ${fig(R, 'facility/quality-inspection.webp', 1253, 668, 'Vision measuring machine inspecting a machined part', 'Fig. 1', 'Vision measuring system')}
          ${fig(R, 'facility/vision-measuring-system.webp', 1600, 557, 'Vision measuring system with illuminated stage', 'Fig. 2', 'Optical measurement')}
          ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting gold plated parts under a microscope', 'Fig. 3', 'Microscope inspection of plated parts')}
          ${fig(R, 'facility/vision-measuring-station.webp', 1600, 557, 'Measurement station with part on the stage and software on screen', 'Fig. 4', 'Measurement station')}
        </div>
      </div>
    </section>
${cta(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'contact', path: 'contact-us/', scene: 'globe',
    title: 'Contact Us - Progressive Industries',
    desc: 'Contact Progressive Industries: Unit 44-45, SDF-3, MEPZ-SEZ, Tambaram, Chennai - 600 045, Tamil Nadu, India. Phone +91-44-2262 3999. Email info@progindmfg.com. Get a quote.',
    body: (R) => `
    <section class="phero" data-gl="hero">
      <div class="wrap">
        ${crumbs(R, 'Contact Us')}
        <h1 class="display" data-reveal>Contact Us</h1>
        <div class="phero__row">
          <p class="lead" data-reveal>We are always here to serve you!</p>
        </div>
      </div>
    </section>

    <section class="sec" data-gl="form" style="padding-top:40px">
      <div class="wrap">
        <div class="contact">
          <div>
            <p class="note" data-reveal>Reach Us</p>
            <h2 class="h2" data-reveal style="margin:16px 0 26px">Progressive Industries</h2>
            <dl class="info" data-reveal>
              <div><dt>Address</dt><dd>Unit 44-45, SDF-3,<br>MEPZ-SEZ, Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</dd></div>
              <div><dt>Phone No</dt><dd><a href="tel:${TEL}">${PHONE}</a></dd></div>
              <div><dt>Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></div>
              <div><dt>Website</dt><dd>www.progressiveindustries.in</dd></div>
            </dl>
            <p data-reveal style="margin-top:24px"><a class="link" href="https://www.google.com/maps/search/?api=1&amp;query=MEPZ-SEZ+Tambaram+Chennai+600045" target="_blank" rel="noopener">Open in Google Maps ${arrow}</a></p>
          </div>
          <form class="form" data-quote data-reveal method="post" action="mailto:${EMAIL}" enctype="text/plain">
            <div class="form__head"><h2>Get a Quote</h2><span>Request for quotation</span></div>
            <div class="form__row">
              <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" placeholder="Name" autocomplete="name" required></div>
              <div class="field"><label for="f-phone">Phone Number</label><input id="f-phone" name="phone" type="tel" placeholder="Phone Number" autocomplete="tel" required></div>
            </div>
            <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" placeholder="Email" autocomplete="email" required></div>
            <div class="field"><label for="f-msg">Your Message</label><textarea id="f-msg" name="your_message" placeholder="Your Message"></textarea></div>
            <div class="form__foot">
              <button class="btn btn--solid" type="submit">Submit ${arrow}</button>
              <p class="form__note" role="status">Submitting opens your email app with the enquiry addressed to ${EMAIL}.</p>
            </div>
          </form>
        </div>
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
    <section class="nf" data-gl="hero">
      <div>
        <p class="note">Error 404</p>
        <h1 class="display">404</h1>
        <p class="lead" style="margin:10px auto 30px;max-width:30ch">This page could not be found.</p>
        <a class="btn btn--solid" href="/">Back to home ${arrow}</a>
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
