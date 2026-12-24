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

const NAV = [
  ['home', '', 'Home'],
  ['about', 'about-us/', 'About Us'],
  ['manufacturing', 'manufacturing/', 'Manufacturing'],
  ['parts', 'parts-gallery/', 'Parts Gallery'],
  ['quality', 'quality/', 'Quality'],
  ['contact', 'contact-us/', 'Contact Us'],
];

const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg>';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const PARTS = [
  ['brackets-clamps', 'Brackets &amp; Clamps', 'Machined and sheet metal brackets, clamps and mounting hardware.', 619, 424],
  ['rf-mf-enclosures-covers', 'RF/MF Enclosures &amp; Covers', 'Enclosures, housings and covers for RF and microwave assemblies.', 576, 426],
  ['aluminium-extruded-heat-sinks', 'Aluminium Extruded Heat Sinks', 'Extruded aluminium profiles machined into finished heat sinks.', 620, 429],
  ['high-precision-electroplated-parts', 'High Precision Electroplated Parts', 'Filter bodies and switch bodies with gold, silver, tri-metal and nickel plating.', 681, 426],
  ['powder-coated-enclosures', 'Powder Coated Enclosures', 'Enclosures finished with powder coat painting and printed markings.', 638, 410],
  ['printed-panels', 'Printed Panels', 'Front panels with silk screen printing, laser marking and adhesive marking.', 574, 416],
];

// The five capabilities, written as operations on a route card (operation
// numbers step in tens, as they do on a shop traveller).
const OPS = [
  ['10', 'raw-material', 'Raw Material', 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.'],
  ['20', 'machining', 'Machining', 'CNC 4 &amp; 5 Axes Machining, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.'],
  ['30', 'surface-treatments', 'Surface Treatments', 'Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.'],
  ['40', 'surface-coatings', 'Surface Coatings', 'Gold, Silver, Tri-metal, Nickel, Anodizing'],
  ['50', 'surface-marking', 'Surface Marking', 'Silk Screen Printing, Laser Marking, Adhesive Marking.'],
];

const zones = () => {
  const xs = [1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => `<i class="zx" style="left:${(i + 0.5) * 12.5}%">${n}</i>`).join('');
  const ys = ['A', 'B', 'C', 'D'].map((n, i) => `<i class="zy" style="top:${(i + 0.5) * 25}%">${n}</i>`).join('');
  return `<div class="sheet" aria-hidden="true">${ys}</div>`.replace('</div>', `${xs.replace(/class="zx" style="left/g, 'class="zx" style="top:auto;bottom:-7px;left')}</div>`);
};

function layout({ id, path, title, desc, scene, body }) {
  const R = path ? '../' : '';
  const url = `${SITE}/${path}`;
  const href = (p) => `${R}${p || (R ? '' : './')}`;
  const sheet = Math.max(1, NAV.findIndex(([k]) => k === id) + 1);
  const nav = NAV.map(([k, p, label], i) => `<a href="${href(p)}"${k === id ? ' aria-current="page"' : ''}><i>SH. ${i + 1}</i>${label}</a>`).join('\n      ');
  const menu = NAV.map(([k, p, label]) => `<li><a href="${href(p)}"${k === id ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n      ');
  const foot = NAV.map(([, p, label]) => `<a href="${href(p)}">${label}</a>`).join('\n            ');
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
  <meta name="theme-color" content="#e9ebe8">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Progressive Industries">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/img/facility/cnc-machine-shop.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="${R}assets/img/favicon.png">
  <link rel="preload" href="${R}assets/fonts/barlow-condensed-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${R}assets/fonts/osifont-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${R}assets/css/main.css">
  <script>document.documentElement.classList.add('js')</script>
  <noscript><style>.loader{display:none!important}</style></noscript>
  <script type="importmap">{"imports":{"three":"${R || './'}assets/vendor/three/build/three.module.min.js","three/addons/":"${R || './'}assets/vendor/three/jsm/"}}</script>
  <link rel="modulepreload" href="${R}assets/vendor/three/build/three.module.min.js">
  <script type="module" src="${R}assets/js/app.js"></script>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body data-page="${id}" data-scene="${scene}" data-root="${R}">
  <a class="skip" href="#main">Skip to content</a>
  <canvas id="gl" aria-hidden="true"></canvas>
  ${zones()}

  <div class="loader" aria-hidden="true">
    <div class="loader__box">
      <div class="loader__row"><span>Progressive Industries</span><span>Sheet ${sheet} of ${NAV.length}</span></div>
      <div class="loader__track"><i class="loader__bar"></i></div>
    </div>
  </div>
  <div class="wipe" aria-hidden="true"></div>

  <header class="head">
    <a class="logo" href="${R || './'}" aria-label="Progressive Industries — home"><img src="${R}assets/img/logo.svg" width="100" height="42" alt="Progressive Industries"></a>
    <nav class="nav" aria-label="Primary">
      ${nav}
    </nav>
    <div class="head__right">
      <div class="iso"><img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001"><span>ISO 9001:2015<br>TÜV SÜD</span></div>
      <a class="head__cta" href="${R}contact-us/">Get a quote ${arrow}</a>
      <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
    </div>
  </header>

  <div class="menu" id="menu">
    <ol>
      ${menu}
    </ol>
    <div class="menu__foot">
      <span>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></span>
      <span>Phone: <a href="tel:${TEL}">${PHONE}</a></span>
    </div>
  </div>

  <main id="main">
${body(R)}
  </main>

  <footer class="foot">
    <div class="tb">
      <div class="tb__logo">
        <img src="${R}assets/img/logo.svg" width="128" height="54" alt="Progressive Industries" loading="lazy">
        <p>Manufacturer of precision machined components and products.</p>
      </div>
      <div>
        <h4>Reach Us</h4>
        <p><strong>Progressive Industries</strong>Unit 44-45, SDF-3, MEPZ-SEZ,<br>Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</p>
      </div>
      <div>
        <h4>Contact Info</h4>
        <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a><br>Phone No: <a href="tel:${TEL}">${PHONE}</a><br>Website: www.progressiveindustries.in</p>
      </div>
      <div>
        <h4>Information</h4>
        <nav class="tb__nav" aria-label="Footer">
            ${foot}
        </nav>
      </div>
    </div>
    <div class="tb2">
      <span>© <span data-year>2026</span> Progressive Industries. All rights reserved.</span>
      <span><em>Quality system</em> ISO 9001:2015</span>
      <span><em>Sheet</em> ${sheet} of ${NAV.length}</span>
      <a href="#main">Back to top ↑</a>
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
          <a class="btn btn--solid" href="mailto:${EMAIL}">Email Us ${arrow}</a>
          <a class="btn" href="tel:${TEL}">Call Us: ${PHONE}</a>
          <a class="btn" href="${R}contact-us/">Get a Quote ${arrow}</a>
        </div>
      </div>
    </section>`;

const crumbs = (R, label) => `<ol class="crumbs" data-reveal><li><a href="${R}">Home</a></li><li aria-current="page">${label}</li></ol>`;

const fig = (R, src, w, h, alt, cap, sub, cls = '', extra = '') =>
  `<figure class="fig ${cls}" data-reveal${extra}><div class="fig__img"><img src="${R}assets/img/${src}" width="${w}" height="${h}" alt="${alt}" loading="lazy"></div><figcaption><span>${cap}</span><span>${sub}</span></figcaption></figure>`;

const routeCard = (R, linkOps) => `
        <div class="tbl-scroll" data-reveal>
          <table class="tbl">
            <thead><tr><th>Op. no.</th><th>Operation</th><th>Processes</th></tr></thead>
            <tbody>
${OPS.map(([no, slug, name, text]) => `              <tr><td>OP ${no}</td><td>${linkOps ? `<a href="${R}manufacturing/#${slug}"><strong>${name}</strong></a>` : `<a href="#${slug}"><strong>${name}</strong></a>`}</td><td>${text}</td></tr>`).join('\n')}
            </tbody>
          </table>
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
                <span class="note">Family ${i + 1} of 6</span>
                <h3>${name}</h3>
                ${big ? `<p>${blurb}</p>` : ''}
              </div>
              ${big ? `<a class="btn btn--sm" href="${R}${q}">Send Enquiry ${arrow}</a>` : ''}
            </div>
          </article>`;
};

/* -------------------------------------------------------------------------- */
const pages = [
  {
    id: 'home', path: '', scene: 'home',
    title: 'Progressive Industries - Manufacturer of precision machined components and products',
    desc: 'Precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation and LED lighting. CNC machining, surface treatments, plating and marking from Chennai, India.',
    body: (R) => `
    <section class="hero" data-gl="hero">
      <div class="wrap">
        <p class="note" data-reveal>Precision parts manufacturing since 1999</p>
        <h1 class="display" data-reveal>Precision<br>machined<br>components<br>&amp; products</h1>
        <p class="lead hero__copy" data-reveal>We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
        <div class="hero__cta" data-reveal>
          <a class="btn btn--solid" href="${R}manufacturing/">Manufacturing capabilities ${arrow}</a>
          <a class="btn" href="${R}parts-gallery/">Parts gallery</a>
        </div>
      </div>
    </section>

    <section class="sec" data-gl="explode">
      <div class="wrap">
        <div class="split">
          <div class="split__text">
            <p class="note" data-reveal>Progressive Industries</p>
            <h2 class="h2" data-reveal>In-house technical capability</h2>
            <p class="lead" data-reveal>We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
            <p class="body" data-reveal>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p>
            <p data-reveal><a class="link" href="${R}about-us/">Read more ${arrow}</a></p>
            <div class="tbl-scroll" data-reveal style="margin-top:34px">
              <table class="tbl">
                <caption class="note">Parts list: filter body assembly shown at right (illustrative model)</caption>
                <thead><tr><th>Item</th><th>Description</th><th class="hide-m">Process</th><th>Qty</th></tr></thead>
                <tbody>
                  <tr><td>1</td><td>Filter body</td><td class="hide-m">CNC machined</td><td>1</td></tr>
                  <tr><td>2</td><td>Cover</td><td class="hide-m">Machined, laser marked</td><td>1</td></tr>
                  <tr><td>3</td><td>Heat sink</td><td class="hide-m">Aluminium extrusion</td><td>1</td></tr>
                  <tr><td>4</td><td>Resonator</td><td class="hide-m">Silver plated</td><td>6</td></tr>
                  <tr><td>5</td><td>Tuning screw</td><td class="hide-m">Brass</td><td>6</td></tr>
                  <tr><td>6</td><td>Connector</td><td class="hide-m">Gold plated</td><td>2</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <div aria-hidden="true"></div>
        </div>
      </div>
    </section>

    <section class="sec blue solid" data-gl="wire">
      <div class="wrap">
        <dl class="facts" data-reveal>
          <div class="fact"><dt>Precision parts manufacturing since</dt><dd>1999</dd></div>
          <div class="fact"><dt>CNC machining</dt><dd>4 &amp; 5 axes</dd></div>
          <div class="fact"><dt>Quality management system</dt><dd>ISO 9001:2015</dd></div>
          <div class="fact"><dt>Supply</dt><dd>Prototype to production</dd></div>
        </dl>
        <div class="sec-head" style="margin-top:clamp(60px,9vw,120px)">
          <div>
            <p class="note" data-reveal>Industries we export to</p>
            <h2 class="h2" data-reveal>Focused on exports to US industries</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
        </div>
        <div class="inds">
          <article class="fig ind" data-reveal>
            <div class="fig__img"><img src="${R}assets/img/stock/circuit-board.webp" width="1600" height="1067" alt="Close-up of a printed circuit board" loading="lazy"></div>
            <div class="ind__in"><p class="note">Industry 1</p><h3>Wireless Communication</h3><p>RF/MF enclosures and covers, filter bodies, switch bodies and high precision electroplated parts.</p></div>
          </article>
          <article class="fig ind" data-reveal>
            <div class="fig__img"><img src="${R}assets/img/stock/robotic-line.webp" width="1600" height="1067" alt="Industrial robots on an automated production line" loading="lazy"></div>
            <div class="ind__in"><p class="note">Industry 2</p><h3>Automation</h3><p>Housings, brackets, clamps and printed panels machined to customer specific designs.</p></div>
          </article>
          <article class="fig ind" data-reveal>
            <div class="fig__img"><img src="${R}assets/img/stock/heat-sink-pcb.webp" width="1600" height="1142" alt="Aluminium heat sink mounted on an electronics board" loading="lazy"></div>
            <div class="ind__in"><p class="note">Industry 3</p><h3>LED Lighting</h3><p>Aluminium extruded heat sinks, enclosures and covers with surface treatments and coatings.</p></div>
          </article>
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="rest">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>Capabilities: route card</p>
            <h2 class="h2" data-reveal>Raw material to finished, marked part</h2>
          </div>
          <p class="sec-head__aside" data-reveal>To support development and supply, prototype to production runs.</p>
        </div>
${routeCard(R, true)}
        <p data-reveal style="margin-top:26px"><a class="link" href="${R}manufacturing/">Follow a part through each operation ${arrow}</a></p>
      </div>
    </section>

    <section class="sec solid" data-gl="rest">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>Parts Gallery</p>
            <h2 class="h2" data-reveal>Customer specific parts</h2>
          </div>
          <p class="sec-head__aside" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks</p>
        </div>
        <div class="parts">${PARTS.map((p, i) => partCard(R, p, i, false)).join('')}
        </div>
        <p data-reveal style="margin-top:26px"><a class="link" href="${R}parts-gallery/">View the parts gallery ${arrow}</a></p>
      </div>
    </section>

    <section class="sec solid" data-gl="rest">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>Inside the facility</p>
            <h2 class="h2" data-reveal>The shop floor</h2>
          </div>
          <p class="sec-head__aside" data-reveal>A robust organization headed by technocrats, engineers, technicians and skilled members.</p>
        </div>
        <div class="video" data-reveal data-video="${VIDEO_ID}">
          <img src="${R}assets/img/facility/cnc-machine-shop.webp" width="1600" height="557" alt="CNC machining centres on the Progressive Industries shop floor" loading="lazy">
          <button class="video__btn" type="button" aria-label="Play the Progressive Industries facility video">
            <span class="video__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg>Play facility video</span>
          </button>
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
            <ul class="chips" data-reveal style="margin-top:20px">
              <li class="chip">Enclosures</li><li class="chip">Housings</li><li class="chip">Filter Body</li><li class="chip">Switch Body</li><li class="chip">Brackets</li><li class="chip">Panels</li><li class="chip">Heatsinks</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="sec solid" data-gl="intro" style="padding-top:40px">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <p class="note" data-reveal>Route card</p>
            <h2 class="h2" data-reveal>Capabilities</h2>
          </div>
          <p class="sec-head__aside" data-reveal>To support development and supply, prototype to production runs.</p>
        </div>
${routeCard(R, false)}
      </div>
    </section>

    <nav class="rail" aria-label="Operations">
      ${OPS.map(([no, slug, name]) => `<a href="#${slug}" title="${name}">OP ${no}</a>`).join('')}
    </nav>

    <div class="stages">
${OPS.map(([no, slug, name, text], i) => {
    const key = ['raw', 'machining', 'treat', 'coat', 'mark'][i];
    const shown = [
      'Bar stock rack: aluminium extrusion, rolled flat, brass and copper bar',
      'Machining centre: end mill roughing the cavity pockets in step-downs',
      'Finishing line: part on the conveyor hook',
      'Plating line: rack moved by hoist through clean, plate and rinse tanks',
      'Laser marking station: cover marked after assembly',
    ][i];
    const live = key === 'treat' ? '<div><dt>Finish</dt><dd class="live" data-readout="treat">Conversion coating</dd></div>'
      : key === 'coat' ? '<div><dt>Coating</dt><dd class="live" data-readout="coat">Gold</dd></div>' : '';
    return `      <section class="stage" id="${slug}" data-gl="${key}"><div class="wrap">
        <article class="op" data-reveal>
          <div class="op__head"><div class="op__no">OP ${no}</div><div class="op__title"><span class="note">Operation ${i + 1} of 5</span><h3>${name}</h3></div></div>
          <div class="op__body"><p>${text}</p></div>
          <dl class="op__rows"><div><dt>Shown</dt><dd>${shown}</dd></div>${live}</dl>
        </article>
      </div></section>`;
  }).join('\n')}
    </div>

    <section class="sec solid" data-gl="outro">
      <div class="wrap">
        <div class="split split--text-right">
          <div class="split__text">
            <p class="note" data-reveal>Prototype to production</p>
            <h2 class="h2" data-reveal>Development and supply</h2>
            <p class="lead" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks</p>
            <p class="body" data-reveal>To support development and supply, prototype to production runs.</p>
            <p data-reveal><a class="link" href="${R}parts-gallery/">See the parts gallery ${arrow}</a></p>
          </div>
          ${fig(R, 'stock/sparks-grinding.webp', 1600, 1067, 'Sparks from abrasive grinding of a metal part', 'Fig. 1', 'Abrasive grinding', 'fig--wide')}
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
        <p class="note">Error 404: sheet not found</p>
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
