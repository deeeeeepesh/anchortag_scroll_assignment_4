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

const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 8h13M9 3l5 5-5 5"/></svg>';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const PARTS = [
  ['brackets-clamps', 'Brackets &amp; Clamps', 'Machined and sheet metal brackets, clamps and mounting hardware.', 619, 424],
  ['rf-mf-enclosures-covers', 'RF/MF Enclosures &amp; Covers', 'Enclosures, housings and covers for RF and microwave assemblies.', 576, 426],
  ['aluminium-extruded-heat-sinks', 'Aluminium Extruded Heat Sinks', 'Extruded aluminium profiles machined into finished heat sinks.', 620, 429],
  ['high-precision-electroplated-parts', 'High Precision Electroplated Parts', 'Filter bodies and switch bodies with gold, silver, tri-metal and nickel plating.', 681, 426],
  ['powder-coated-enclosures', 'Powder Coated Enclosures', 'Enclosures finished with powder coat painting and printed markings.', 638, 410],
  ['printed-panels', 'Printed Panels', 'Front panels with silk screen printing, laser marking and adhesive marking.', 574, 416],
];

function layout({ id, path, title, desc, scene, body }) {
  const R = path ? '../' : '';
  const url = `${SITE}/${path}`;
  const nav = NAV.map(([k, p, label], i) =>
    `<a href="${R}${p || (R ? '' : './')}"${k === id ? ' aria-current="page"' : ''}><i>0${i + 1}</i>${label}</a>`).join('\n        ');
  const menu = NAV.map(([k, p, label]) =>
    `<li><a href="${R}${p || (R ? '' : './')}"${k === id ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n        ');
  const foot = NAV.map(([, p, label]) => `<li><a href="${R}${p || (R ? '' : './')}">${label}</a></li>`).join('\n            ');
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
  <meta name="theme-color" content="#05070b">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Progressive Industries">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/img/facility/cnc-machine-shop.webp">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="${R}assets/img/favicon.png">
  <link rel="preload" href="${R}assets/fonts/archivo-latin-wdth-normal.woff2" as="font" type="font/woff2" crossorigin>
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
  <div class="backdrop" aria-hidden="true"></div>
  <canvas id="gl" aria-hidden="true"></canvas>
  <div class="grain" aria-hidden="true"></div>

  <div class="loader" aria-hidden="true">
    <i class="loader__bar"></i>
    <div class="loader__count">000</div>
    <div class="loader__meta"><span>Progressive Industries</span><span>Calibrating axes</span></div>
  </div>
  <div class="wipe" aria-hidden="true"></div>
  <div class="cursor" aria-hidden="true"></div>
  <div class="progress" aria-hidden="true"><i></i></div>
  <div class="hud" aria-hidden="true"><span><b>X</b><i data-hud="x">+000.000</i></span><span><b>Y</b><i data-hud="y">+000.000</i></span><span><b>Z</b><i data-hud="z">+000.000</i></span></div>

  <header class="head">
    <a class="logo" href="${R || './'}" aria-label="Progressive Industries — home"><img src="${R}assets/img/logo-light.svg" width="104" height="44" alt="Progressive Industries"></a>
    <nav class="nav" aria-label="Primary">
        ${nav}
    </nav>
    <div class="head__right">
      <div class="iso"><img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001"><span>ISO 9001:2015<br>TÜV SÜD</span></div>
      <a class="btn btn--sm btn--solid" href="${R}contact-us/">Get a quote ${arrow}</a>
      <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
    </div>
  </header>

  <div class="menu" id="menu">
    <ol>
        ${menu}
    </ol>
    <div class="menu__foot">
      <span>Email — <a href="mailto:${EMAIL}">${EMAIL}</a></span>
      <span>Call — <a href="tel:${TEL}">${PHONE}</a></span>
    </div>
  </div>

  <main id="main">
${body(R)}
  </main>

  <footer class="foot">
    <div class="wrap">
      <div class="foot__grid">
        <div class="foot__logo">
          <img src="${R}assets/img/logo-light.svg" width="146" height="62" alt="Progressive Industries" loading="lazy">
          <p>Manufacturer of precision machined components and products. Precision parts manufacturing since 1999.</p>
        </div>
        <div>
          <h4>Information</h4>
          <ul>
            ${foot}
          </ul>
        </div>
        <div>
          <h4>Reach Us</h4>
          <p><strong>Progressive Industries</strong>Unit 44-45, SDF-3, MEPZ-SEZ,<br>Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</p>
        </div>
        <div>
          <h4>Contact Info</h4>
          <p><strong>Email</strong><a href="mailto:${EMAIL}">${EMAIL}</a></p>
          <p style="margin-top:14px"><strong>Phone No</strong><a href="tel:${TEL}">${PHONE}</a></p>
          <p style="margin-top:14px"><strong>Website</strong>www.progressiveindustries.in</p>
        </div>
      </div>
      <div class="foot__big" aria-hidden="true">Progressive</div>
      <div class="foot__bot">
        <span>© <span data-year>2026</span> Progressive Industries. All rights reserved.</span>
        <a href="#main">Back to top ↑</a>
      </div>
    </div>
  </footer>
</body>
</html>
`;
}

const cta = (R) => `
    <section class="sec cta" data-gl="cta">
      <div class="wrap">
        <span class="eyebrow" data-reveal>Get in Touch</span>
        <h2 class="display" data-split>We are always here to serve you!</h2>
        <div class="cta__row" data-reveal>
          <a class="btn btn--solid" href="mailto:${EMAIL}">Email Us ${arrow}</a>
          <a class="btn" href="tel:${TEL}">Call Us — ${PHONE}</a>
          <a class="btn" href="${R}contact-us/">Get a Quote ${arrow}</a>
        </div>
      </div>
    </section>`;

const ticker = () => {
  const items = ['Enclosures', 'Housings', 'Filter Body', 'Switch Body', 'Brackets', 'Panels', 'Heatsinks'];
  const run = items.map((t) => `<span>${t}</span>`).join('');
  return `
    <div class="ticker" aria-label="We contract manufacture: ${items.join(', ')}">
      <div class="ticker__track" aria-hidden="true">${run}${run}${run}${run}</div>
    </div>`;
};

const crumbs = (R, label) => `<ol class="crumbs" data-reveal><li><a href="${R}">Home</a></li><li aria-current="page">${label}</li></ol>`;

const partCard = (R, [slug, name, blurb, w, h], i, big) => `
          <article class="part" data-tilt data-reveal style="--d:${(i % 3) * 0.08}s">
            <div class="part__grid" aria-hidden="true"></div>
            <a class="part__img" href="${R}${big ? `contact-us/?part=${encodeURIComponent(name.replace(/&amp;/g, '&'))}` : 'parts-gallery/'}" aria-label="${name}">
              <img src="${R}assets/img/parts/${slug}.webp" width="${w}" height="${h}" alt="${name} manufactured by Progressive Industries" loading="lazy">
            </a>
            <div class="part__meta">
              <div>
                <span class="part__n">0${i + 1} / 06</span>
                <h3>${name}</h3>
                ${big ? `<p>${blurb}</p>` : ''}
              </div>
              ${big
    ? `<a class="btn btn--sm" href="${R}contact-us/?part=${encodeURIComponent(name.replace(/&amp;/g, '&'))}">Send Enquiry ${arrow}</a>`
    : `<a class="part__arrow" href="${R}parts-gallery/" aria-label="View ${name} in the parts gallery">${arrow}</a>`}
            </div>
          </article>`;

/* -------------------------------------------------------------------------- */
const pages = [
  {
    id: 'home', path: '', scene: 'home',
    title: 'Progressive Industries - Manufacturer of precision machined components and products',
    desc: 'Precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation and LED lighting. CNC machining, surface treatments, plating and marking from Chennai, India.',
    body: (R) => `
    <section class="hero" data-gl="hero">
      <div class="wrap">
        <div class="hero__grid">
          <div>
            <span class="eyebrow" data-reveal>Precision parts manufacturing — since 1999</span>
            <h1 class="display" data-split>Precision<br>machined<br><span class="cy">components</span><br>&amp; products</h1>
            <p class="lead hero__copy" data-reveal style="--d:.25s">We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
            <div class="hero__cta" data-reveal style="--d:.35s">
              <a class="btn btn--solid" href="${R}manufacturing/">Explore capabilities ${arrow}</a>
              <a class="btn" href="${R}parts-gallery/">Parts gallery</a>
            </div>
          </div>
          <ul class="hero__tags" data-reveal style="--d:.5s">
            <li><b>CNC 4 &amp; 5 Axes</b> Machining</li>
            <li><b>Prototype</b> to production</li>
            <li><b>ISO 9001:2015</b> TÜV SÜD</li>
            <li><b>MEPZ-SEZ</b> Chennai, India</li>
          </ul>
        </div>
      </div>
      <div class="scrollcue" aria-hidden="true">Scroll</div>
    </section>
${ticker()}

    <section class="sec" data-gl="explode">
      <div class="wrap">
        <div class="split">
          <div class="split__text">
            <span class="eyebrow" data-reveal>Progressive Industries</span>
            <h2 class="h2" data-split>In-house technical capability</h2>
            <p class="lead" data-reveal>We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
            <p class="body" data-reveal>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p>
            <p data-reveal><a class="link" href="${R}about-us/">Read more ${arrow}</a></p>
          </div>
          <div aria-hidden="true"></div>
        </div>
      </div>
    </section>

    <section class="sec veil" data-gl="wire">
      <div class="wrap">
        <div class="stats" data-reveal>
          <div class="stat"><b>1999</b><span>Precision parts manufacturing since</span></div>
          <div class="stat"><b>4 &amp; 5<small>axes</small></b><span>CNC machining</span></div>
          <div class="stat"><b>ISO<small>9001:2015</small></b><span>Quality management system, TÜV SÜD</span></div>
          <div class="stat"><b>IN → US</b><span>Focused on exports to US industries</span></div>
        </div>

        <div class="sec-head" style="margin-top:clamp(70px,10vw,140px)">
          <div>
            <span class="eyebrow" data-reveal>Industries we export to</span>
            <h2 class="h2" data-split>Built for demanding US industries</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
        </div>
        <div class="inds">
          <article class="ind" data-reveal>
            <img src="${R}assets/img/stock/circuit-board.webp" width="1600" height="1067" alt="Close-up of a printed circuit board" loading="lazy">
            <div class="ind__in"><span class="ind__n">01</span><h3>Wireless Communication</h3><p>RF/MF enclosures and covers, filter bodies, switch bodies and high precision electroplated parts.</p></div>
          </article>
          <article class="ind" data-reveal style="--d:.1s">
            <img src="${R}assets/img/stock/robotic-line.webp" width="1600" height="1067" alt="Industrial robots on an automated production line" loading="lazy">
            <div class="ind__in"><span class="ind__n">02</span><h3>Automation</h3><p>Housings, brackets, clamps and printed panels machined to customer specific designs.</p></div>
          </article>
          <article class="ind" data-reveal style="--d:.2s">
            <img src="${R}assets/img/stock/heat-sink-pcb.webp" width="1600" height="1142" alt="Aluminium heat sink mounted on an electronics board" loading="lazy">
            <div class="ind__in"><span class="ind__n">03</span><h3>LED Lighting</h3><p>Aluminium extruded heat sinks, enclosures and covers with surface treatments and coatings.</p></div>
          </article>
        </div>
      </div>
    </section>

    <section class="sec veil--solid" data-gl="wire">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <span class="eyebrow" data-reveal>Capabilities</span>
            <h2 class="h2" data-split>Raw material to finished, marked part</h2>
          </div>
          <p class="sec-head__aside" data-reveal>To support development and supply, prototype to production runs.</p>
        </div>
        <div class="steps">
          <a class="step" href="${R}manufacturing/#raw-material" data-reveal><h3>Raw Material</h3><p>Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.</p>${arrow}</a>
          <a class="step" href="${R}manufacturing/#machining" data-reveal><h3>Machining</h3><p>CNC 4 &amp; 5 Axes Machining, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.</p>${arrow}</a>
          <a class="step" href="${R}manufacturing/#surface-treatments" data-reveal><h3>Surface Treatments</h3><p>Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.</p>${arrow}</a>
          <a class="step" href="${R}manufacturing/#surface-coatings" data-reveal><h3>Surface Coatings</h3><p>Gold, Silver, Tri-metal, Nickel, Anodizing</p>${arrow}</a>
          <a class="step" href="${R}manufacturing/#surface-marking" data-reveal><h3>Surface Marking</h3><p>Silk Screen Printing, Laser Marking, Adhesive Marking.</p>${arrow}</a>
        </div>
      </div>
    </section>

    <section class="sec veil--solid" data-gl="wire">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <span class="eyebrow" data-reveal>Parts Gallery</span>
            <h2 class="h2" data-split>What leaves our floor</h2>
          </div>
          <p class="sec-head__aside" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks. <a class="link" href="${R}parts-gallery/" style="margin-top:14px">View all parts ${arrow}</a></p>
        </div>
        <div class="parts">${PARTS.map((p, i) => partCard(R, p, i, false)).join('')}
        </div>
      </div>
    </section>

    <section class="sec veil--solid" data-gl="wire">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <span class="eyebrow" data-reveal>Inside the facility</span>
            <h2 class="h2" data-split>See the shop floor</h2>
          </div>
          <p class="sec-head__aside" data-reveal>A robust organization headed by technocrats, engineers, technicians and skilled members.</p>
        </div>
        <div class="video frame" data-reveal data-video="${VIDEO_ID}">
          <img src="${R}assets/img/facility/cnc-machine-shop.webp" width="1600" height="557" alt="CNC machining centres on the Progressive Industries shop floor" loading="lazy">
          <button class="video__btn" type="button" aria-label="Play the Progressive Industries facility video">
            <span class="video__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.5z"/></svg></span>
          </button>
          <div class="video__label"><span>Progressive Industries — facility film</span><span>Play</span></div>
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
        <h1 class="display" data-split>About <span class="out">Us</span></h1>
        <div class="phero__row">
          <p class="lead" data-reveal style="--d:.2s">Manufacturer of precision machined components and products.</p>
          <p class="body" data-reveal style="--d:.3s"><span class="eyebrow">Progressive Industries</span></p>
        </div>
      </div>
    </section>

    <section class="sec veil" data-gl="wire">
      <div class="wrap">
        <div class="split">
          <div class="duo">
            <figure class="media media--tall frame" data-reveal="clip" data-parallax>
              <img src="${R}assets/img/facility/cnc-machining-centre.webp" width="1400" height="1050" alt="CNC machining centre used at Progressive Industries" loading="lazy">
              <figcaption><span>CNC machining centre</span><span>01</span></figcaption>
            </figure>
            <figure class="media media--sq" data-reveal="clip" data-parallax style="--d:.15s">
              <img src="${R}assets/img/stock/machine-operator.webp" width="1600" height="1067" alt="Machinist operating equipment" loading="lazy">
              <figcaption><span>Machine building experience</span><span>02</span></figcaption>
            </figure>
          </div>
          <div class="split__text">
            <span class="eyebrow" data-reveal>Since 1999</span>
            <h2 class="h2" data-split>Progressive Industries</h2>
            <p class="lead" data-reveal>We are into precision parts manufacturing since 1999, focused on exports to US industries involved in wireless communication, automation, LED lighting.</p>
            <p class="body" data-reveal>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" data-gl="explode">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <span class="eyebrow" data-reveal>How we work</span>
            <h2 class="h2" data-split>Full service for product realization</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Quality commitment and cost effectiveness, from the first prototype to production quantity supply.</p>
        </div>
        <div class="pillars">
          <article class="pillar" data-reveal>
            <span class="pillar__n">01 — Engineering</span>
            <h3>In-house technical capability</h3>
            <p>Promoted by technical entrepreneur with machine building experience, has given us in-house technical capability in process engineering, fixture design, supported by CAD &amp; CAM soft skills.</p>
          </article>
          <article class="pillar" data-reveal style="--d:.08s">
            <span class="pillar__n">02 — Full service</span>
            <h3>Product realization, end to end</h3>
            <p>We offer full service for product realization, raw material development, machining, post processing, surface coating, surface plating, painting, printing &amp; marking to giving our customers quality commitment and cost effectiveness.</p>
          </article>
          <article class="pillar" data-reveal>
            <span class="pillar__n">03 — Scale</span>
            <h3>Prototype to production</h3>
            <p>We support prototype to production quantity supply and assist our customers in value engineering to improve manufacturability and cost effectiveness.</p>
          </article>
          <article class="pillar" data-reveal style="--d:.08s">
            <span class="pillar__n">04 — People</span>
            <h3>A robust organization</h3>
            <p>We have a robust organization headed by technocrats, engineers, technicians and skilled members working to maintain sustained growth over the years, with focus to supply world class products and services.</p>
          </article>
        </div>
        <ol class="flow" data-reveal aria-label="Full service product realization steps">
          <li><i>01</i>Raw material development</li>
          <li><i>02</i>Machining</li>
          <li><i>03</i>Post processing</li>
          <li><i>04</i>Surface coating</li>
          <li><i>05</i>Surface plating</li>
          <li><i>06</i>Painting</li>
          <li><i>07</i>Printing</li>
          <li><i>08</i>Marking</li>
        </ol>
      </div>
    </section>

    <section class="sec veil--solid" data-gl="wire">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <span class="eyebrow" data-reveal>Inside the facility</span>
            <h2 class="h2" data-split>Technocrats, engineers, technicians</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Working to maintain sustained growth over the years, with focus to supply world class products and services.</p>
        </div>
        <div class="strip">
          <figure class="media" data-reveal="clip" data-parallax><img src="${R}assets/img/facility/cnc-machine-shop.webp" width="1600" height="557" alt="Operators at a row of CNC machining centres" loading="lazy"><figcaption><span>CNC machine shop</span><span>Machining</span></figcaption></figure>
          <figure class="media" data-reveal="clip" data-parallax style="--d:.1s"><img src="${R}assets/img/facility/cad-cam-engineering.webp" width="1600" height="557" alt="Engineer programming a part in CAD/CAM software" loading="lazy"><figcaption><span>CAD &amp; CAM</span><span>Process engineering</span></figcaption></figure>
          <figure class="media" data-reveal="clip" data-parallax><img src="${R}assets/img/stock/engineering-drawings.webp" width="1600" height="1067" alt="Engineer reviewing technical drawings" loading="lazy"><figcaption><span>Fixture design</span><span>Value engineering</span></figcaption></figure>
          <figure class="media" data-reveal="clip" data-parallax style="--d:.1s"><img src="${R}assets/img/facility/microscope-inspection.webp" width="1600" height="557" alt="Technician inspecting plated parts under a microscope" loading="lazy"><figcaption><span>Inspection</span><span>Quality commitment</span></figcaption></figure>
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
        <h1 class="display" data-split>Manufacturing</h1>
        <div class="phero__row">
          <div>
            <p class="lead" data-reveal style="--d:.2s;max-width:30ch">We contract manufacture customer specific parts</p>
            <ul class="chips" data-reveal style="--d:.3s;margin-top:24px">
              <li class="chip">Enclosures</li><li class="chip">Housings</li><li class="chip">Filter Body</li><li class="chip">Switch Body</li><li class="chip">Brackets</li><li class="chip">Panels</li><li class="chip">Heatsinks</li>
            </ul>
          </div>
          <div class="body" data-reveal style="--d:.35s">
            <span class="eyebrow">Capabilities</span>
            <p style="margin-top:14px">To support development and supply, prototype to production runs.</p>
          </div>
        </div>
      </div>
    </section>

    <nav class="rail" aria-label="Capabilities">
      <a href="#raw-material"><span>Raw Material</span></a>
      <a href="#machining"><span>Machining</span></a>
      <a href="#surface-treatments"><span>Surface Treatments</span></a>
      <a href="#surface-coatings"><span>Surface Coatings</span></a>
      <a href="#surface-marking"><span>Surface Marking</span></a>
    </nav>

    <div class="stages">
      <section class="stage" id="raw-material" data-gl="raw"><div class="wrap">
        <article class="stage__card" data-reveal>
          <div class="stage__n"><span>01 / 05</span><span>Capability</span></div>
          <h3>Raw Material</h3>
          <p>Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.</p>
          <ul class="tags"><li>Extrusions</li><li>Rolled sections</li><li>Brass</li><li>Aluminum</li><li>Copper</li></ul>
          <div class="readout"><span>On screen</span><b>Aluminum · Brass · Copper stock</b></div>
        </article>
      </div></section>

      <section class="stage" id="machining" data-gl="machining"><div class="wrap">
        <article class="stage__card" data-reveal>
          <div class="stage__n"><span>02 / 05</span><span>Capability</span></div>
          <h3>Machining</h3>
          <p>CNC 4 &amp; 5 Axes Machining, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.</p>
          <ul class="tags"><li>CNC 4 &amp; 5 Axes Machining</li><li>Drilling</li><li>Tapping</li><li>De-burring</li><li>Vibro polishing</li><li>Abrasive grinding</li><li>Sheet metal processing</li><li>Profile machining</li><li>Bending</li><li>Riveting inserts</li></ul>
          <div class="readout"><span>On screen</span><b>End mill cutting filter body pockets</b></div>
        </article>
      </div></section>

      <section class="stage" id="surface-treatments" data-gl="treat"><div class="wrap">
        <article class="stage__card" data-reveal>
          <div class="stage__n"><span>03 / 05</span><span>Capability</span></div>
          <h3>Surface Treatments</h3>
          <p>Conversion coatings, Powder Coat Painting, Bead Blasting, Hair Brush finish.</p>
          <ul class="tags"><li>Conversion coatings</li><li>Powder Coat Painting</li><li>Bead Blasting</li><li>Hair Brush finish</li></ul>
          <div class="readout"><span>Finish on screen</span><b data-readout="treat">Conversion coating</b></div>
        </article>
      </div></section>

      <section class="stage" id="surface-coatings" data-gl="coat"><div class="wrap">
        <article class="stage__card" data-reveal>
          <div class="stage__n"><span>04 / 05</span><span>Capability</span></div>
          <h3>Surface Coatings</h3>
          <p>Gold, Silver, Tri-metal, Nickel, Anodizing</p>
          <ul class="tags"><li>Gold</li><li>Silver</li><li>Tri-metal</li><li>Nickel</li><li>Anodizing</li></ul>
          <div class="readout"><span>Coating on screen</span><b data-readout="coat">Gold</b></div>
        </article>
      </div></section>

      <section class="stage" id="surface-marking" data-gl="mark"><div class="wrap">
        <article class="stage__card" data-reveal>
          <div class="stage__n"><span>05 / 05</span><span>Capability</span></div>
          <h3>Surface Marking</h3>
          <p>Silk Screen Printing, Laser Marking, Adhesive Marking.</p>
          <ul class="tags"><li>Silk Screen Printing</li><li>Laser Marking</li><li>Adhesive Marking</li></ul>
          <div class="readout"><span>On screen</span><b>Laser marking the cover</b></div>
        </article>
      </div></section>
    </div>

    <section class="sec veil--solid" data-gl="outro">
      <div class="wrap">
        <div class="split split--text-right">
          <div class="split__text">
            <span class="eyebrow" data-reveal>Prototype to production</span>
            <h2 class="h2" data-split>One source, raw stock to finished part</h2>
            <p class="lead" data-reveal>We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks</p>
            <p class="body" data-reveal>To support development and supply, prototype to production runs.</p>
            <p data-reveal><a class="link" href="${R}parts-gallery/">See the parts gallery ${arrow}</a></p>
          </div>
          <figure class="media media--wide frame" data-reveal="clip" data-parallax>
            <img src="${R}assets/img/stock/sparks-grinding.webp" width="1600" height="1067" alt="Sparks from abrasive grinding of a metal part" loading="lazy">
            <figcaption><span>Abrasive grinding</span><span>Machining</span></figcaption>
          </figure>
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
        <h1 class="display" data-split>Parts <span class="out">Gallery</span></h1>
        <div class="phero__row">
          <p class="lead" data-reveal style="--d:.2s">We contract manufacture customer specific parts - Enclosures, Housings, Filter Body, Switch Body, Brackets, Panels, Heatsinks</p>
          <p class="body" data-reveal style="--d:.3s"><span class="eyebrow">06 product families</span></p>
        </div>
      </div>
    </section>

    <section class="sec veil" data-gl="deep" style="padding-top:40px">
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
        <h1 class="display" data-split>Quality</h1>
        <div class="phero__row">
          <p class="lead" data-reveal style="--d:.2s">Progressive Industries is committed to consistently deliver products that meet Customer’s expectations, cost and delivery.</p>
          <p class="body" data-reveal style="--d:.3s"><span class="eyebrow">ISO 9001:2015 · TÜV SÜD</span></p>
        </div>
      </div>
    </section>

    <section class="sec veil" data-gl="scan">
      <div class="wrap">
        <span class="eyebrow" data-reveal>Quality policy</span>
        <p class="policy" data-reveal style="margin-top:24px;max-width:22ch">Progressive Industries is committed to consistently deliver products that meet <em>Customer’s expectations, cost and delivery.</em></p>
      </div>
    </section>

    <section class="sec veil--solid" data-gl="probe">
      <div class="wrap">
        <div class="split" style="align-items:start">
          <div class="split__text">
            <span class="eyebrow" data-reveal>Our commitment</span>
            <h2 class="h2" data-split>We achieve this through:</h2>
            <ol class="commits">
              <li data-reveal>Complying with requirements of Quality Management Systems and continuously improving its effectiveness.</li>
              <li data-reveal>Continuously monitoring product realisation processes for continual improvement and effectiveness through implementations.</li>
              <li data-reveal>Bring and facilitate total employee involvement to achieve and exceed Quality and commitment levels.</li>
            </ol>
            <div class="badge" data-reveal>
              <img src="${R}assets/img/tuv-sud-iso-9001.png" width="84" height="80" alt="TÜV SÜD ISO 9001 mark" loading="lazy">
              <div><b>ISO 9001:2015</b><span>Manufacture of machined metal and plastic components · TÜV SÜD America Inc.</span></div>
            </div>
          </div>
          <figure class="cert" data-reveal>
            <img src="${R}assets/img/facility/iso-9001-2015-certificate.webp" width="1240" height="1755" alt="ISO 9001:2015 certificate issued to Progressive Industries by TÜV SÜD America Inc. for the manufacture of machined metal and plastic components" loading="lazy">
          </figure>
        </div>
      </div>
    </section>

    <section class="sec veil--solid" data-gl="probe">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <span class="eyebrow" data-reveal>Inspection</span>
            <h2 class="h2" data-split>Measured, then shipped</h2>
          </div>
          <p class="sec-head__aside" data-reveal>Continuously monitoring product realisation processes for continual improvement and effectiveness.</p>
        </div>
        <div class="strip">
          <figure class="media" data-reveal="clip" data-parallax><img src="${R}assets/img/facility/quality-inspection.webp" width="1253" height="668" alt="Vision measuring machine inspecting a machined part" loading="lazy"><figcaption><span>Vision measuring system</span><span>Dimensional inspection</span></figcaption></figure>
          <figure class="media" data-reveal="clip" data-parallax style="--d:.1s"><img src="${R}assets/img/facility/vision-measuring-system.webp" width="1600" height="557" alt="Vision measuring system with illuminated stage" loading="lazy"><figcaption><span>Optical measurement</span><span>Process monitoring</span></figcaption></figure>
          <figure class="media" data-reveal="clip" data-parallax><img src="${R}assets/img/facility/microscope-inspection.webp" width="1600" height="557" alt="Technician inspecting gold plated parts under a microscope" loading="lazy"><figcaption><span>Microscope inspection</span><span>Plated parts</span></figcaption></figure>
          <figure class="media" data-reveal="clip" data-parallax style="--d:.1s"><img src="${R}assets/img/facility/vision-measuring-station.webp" width="1600" height="557" alt="Measurement station with part on the stage and software on screen" loading="lazy"><figcaption><span>Measurement station</span><span>Continual improvement</span></figcaption></figure>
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
        <h1 class="display" data-split>Contact <span class="out">Us</span></h1>
        <div class="phero__row">
          <p class="lead" data-reveal style="--d:.2s">We are always here to serve you!</p>
          <p class="body" data-reveal style="--d:.3s"><span class="eyebrow">Chennai, India → United States</span></p>
        </div>
      </div>
    </section>

    <section class="sec veil" data-gl="form" style="padding-top:40px">
      <div class="wrap">
        <div class="contact">
          <div>
            <span class="eyebrow" data-reveal>Reach Us</span>
            <h2 class="h2" data-split style="margin:18px 0 34px">Progressive Industries</h2>
            <dl class="info" data-reveal>
              <div><dt>Address</dt><dd>Unit 44-45, SDF-3,<br>MEPZ-SEZ, Tambaram, Chennai - 600 045.<br>Tamil Nadu, India.</dd></div>
              <div><dt>Phone No</dt><dd><a href="tel:${TEL}">${PHONE}</a></dd></div>
              <div><dt>Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></div>
              <div><dt>Website</dt><dd>www.progressiveindustries.in</dd></div>
            </dl>
            <p data-reveal style="margin-top:28px"><a class="link" href="https://www.google.com/maps/search/?api=1&amp;query=MEPZ-SEZ+Tambaram+Chennai+600045" target="_blank" rel="noopener">Open in Google Maps ${arrow}</a></p>
          </div>
          <form class="form" data-quote data-reveal method="post" action="mailto:${EMAIL}" enctype="text/plain">
            <h2 class="h3" style="text-transform:uppercase;font-stretch:122%;font-weight:800">Get a Quote</h2>
            <div class="form__row">
              <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" placeholder="Name" autocomplete="name" required></div>
              <div class="field"><label for="f-phone">Phone Number</label><input id="f-phone" name="phone" type="tel" placeholder="Phone Number" autocomplete="tel" required></div>
            </div>
            <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" placeholder="Email" autocomplete="email" required></div>
            <div class="field"><label for="f-msg">Your Message</label><textarea id="f-msg" name="your_message" placeholder="Your Message"></textarea></div>
            <button class="btn btn--solid" type="submit">Submit ${arrow}</button>
            <p class="form__note" role="status">Submitting opens your email app with the enquiry addressed to ${EMAIL}.</p>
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
        <span class="eyebrow">Error 404 — out of tolerance</span>
        <h1 class="display out">404</h1>
        <p class="lead" style="margin:10px auto 34px;max-width:30ch">This page could not be found.</p>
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
