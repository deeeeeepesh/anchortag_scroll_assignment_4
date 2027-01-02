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
  ['manufacturing', 'manufacturing/', 'Manufacturing capabilities'],
  ['industries', 'industries/', 'Industries we serve'],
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
  ['mill', 'machining', 'Machining', 'CNC machining, CNC turning, Drilling, Tapping, De-burring, Vibro polishing, Abrasive grinding. Sheet metal processing, profile machining, bending, riveting inserts.'],
  ['treat', 'surface-treatments', 'Surface Treatments', 'Conversion coatings, Powder coating, Painting, Bead Blasting, Hair Brush finish.'],
  ['coat', 'surface-coatings', 'Surface Coatings', 'Gold plating, Silver plating, Tri-metal, Nickel, Aluminium anodizing.'],
  ['mark', 'surface-marking', 'Surface Marking', 'Silk Screen Printing, Laser Marking, Adhesive Marking.'],
];

// One pinned 3D station per process on the manufacturing page.
// key = scene state, see = what the 3D shows (the scroll drives it), opts = variants stepped through while scrolling
const PROCS = [
  { key: 'raw', id: 'raw-material', group: 'Raw Material', short: 'Raw material', title: 'Extrusions &amp; rolled sections', text: 'Extrusions &amp; Rolled sections in Brass, Aluminum, Copper.', see: 'Bar stock from the rack is sawn into blanks.', len: 220 },
  { key: 'mill', id: 'machining', group: 'Machining', short: 'CNC machining', title: 'Precision CNC machining', text: '3-axis and 3+1-axis vertical machining centres machine precision aluminium and brass components, including parts that require multi-face machining.', see: 'The end mill roughs each cavity pocket in step-downs.', len: 300 },
  { key: 'drill', id: 'drilling-tapping', group: 'Machining', short: 'Drilling, tapping', title: 'Drilling, tapping', text: 'Drilling and Tapping on the machining centre.', see: 'The cover screw holes are drilled one by one.', len: 240 },
  { key: 'vibro', id: 'de-burring-polishing', group: 'Machining', short: 'De-burring, polishing', title: 'De-burring, vibro polishing, abrasive grinding', text: 'De-burring, Vibro polishing, Abrasive grinding.', see: 'Parts tumble with ceramic media in a vibratory bowl and come out bright.', len: 220 },
  { key: 'bend', id: 'sheet-metal', group: 'Machining', short: 'Sheet metal', title: 'Sheet metal processing', text: 'Sheet metal processing, profile machining, bending, riveting inserts.', see: 'A press brake bends the sheet over the V-die.', len: 220 },
  { key: 'treat', id: 'surface-treatments', group: 'Surface Treatments', short: 'Surface treatments', title: 'Surface treatments', text: 'Conversion coatings, Powder coating, Painting, Bead Blasting, Hair Brush finish.', see: 'The part turns on the conveyor hook and takes each finish in turn.', len: 300, opts: ['Conversion coatings', 'Powder coating', 'Bead Blasting', 'Hair Brush finish'] },
  { key: 'coat', id: 'surface-coatings', group: 'Surface Coatings', short: 'Surface coatings', title: 'Surface coatings', text: 'Gold plating, Silver plating, Tri-metal, Nickel, Aluminium anodizing.', see: 'The hoist dips the rack in the plating tank, once per coating.', len: 340, opts: ['Gold', 'Silver', 'Tri-metal', 'Nickel', 'Anodizing'] },
  { key: 'mark', id: 'surface-marking', group: 'Surface Marking', short: 'Surface marking', title: 'Surface marking', text: 'Printing &amp; marking: Silk Screen Printing, Laser Marking, Adhesive Marking.', see: 'The laser writes the marking across the cover.', len: 240 },
];

// Company profile: the six steps from a drawing to production supply (home page, around the 3D assembly).
const STEPS = [
  ['Customer requirements', 'Understanding &amp; reviewing customer requirements', 'Every project begins with a thorough understanding of the customer\'s product requirements. Our engineering team reviews technical drawings, 3D models, material specifications, dimensional tolerances and application requirements to establish manufacturing feasibility. We work closely with customers to clarify technical details, identify potential challenges and ensure that all critical requirements are understood before moving into the engineering and manufacturing stages.'],
  ['Material selection', 'Material selection &amp; development', 'Material selection plays an important role in determining component performance, durability and overall manufacturing cost. We support customers in identifying suitable raw materials based on application requirements, mechanical properties and industry specifications. Our team also assists with material development, evaluating alternative materials and coordinating reliable sourcing to achieve the required balance of quality, performance and cost-effectiveness.'],
  ['Engineering preparation', 'Engineering &amp; manufacturing preparation', 'Our in-house New Product Development (NPD) team translates customer designs into practical and efficient manufacturing processes. This includes manufacturing feasibility studies, CAD/CAM programming, machining strategy development, tool selection and custom fixture design. By evaluating each component before production, we aim to improve manufacturability, optimise machining operations and establish processes that deliver consistent quality and production efficiency.'],
  ['Prototype and machining', 'Prototype development &amp; precision machining', 'We transform engineering designs into precision-manufactured components through our in-house CNC machining capabilities. Equipped with 3-axis and 3+1-axis VMCs and CNC turning facilities, we manufacture precision aluminium and brass components to customer drawings and specifications. From initial prototypes and development samples to production-ready components, our engineering and manufacturing teams focus on dimensional accuracy, process consistency and reliable results. We also support the transition from prototype development to repeat production.'],
  ['Finishing and inspection', 'Surface finishing &amp; quality inspection', 'Quality and precision are maintained throughout our manufacturing process, extending beyond machining to final finishing and inspection. We coordinate a range of post-processing services, including plating, anodising, powder coating, painting, printing and marking, to meet specific customer requirements. Our dedicated quality team carries out dimensional and visual inspections using multiple Vision Measuring Machines (VMMs), precision quality gauges and high-magnification cameras with up to 100× zoom for detailed visual verification. Every component undergoes inspection before dispatch to ensure it conforms to customer drawings, dimensional tolerances and specified quality standards.'],
  ['Production supply', 'Production supply &amp; continuous improvement', 'We support customers with reliable production supply, ensuring consistent quality and repeatability across manufacturing batches. Our engineering and production teams work together to maintain established manufacturing processes, meet production quantity requirements and support ongoing customer demands. Beyond production, we continuously explore opportunities for value engineering, process optimisation and cost reduction through design improvements, material alternatives and machining efficiencies. Our focus is on building long-term manufacturing partnerships by delivering dependable quality, competitive solutions and consistent supply to meet evolving customer requirements.'],
];

// Home page: the four statements under the opening photograph.
const PILLARS = [
  ['Manufacturing', 'Precision Engineering &amp; Manufacturing', 'Manufacturing complex components demands engineering expertise, advanced machining capabilities and uncompromising attention to detail. At Progressive Industries, we combine modern CNC machining technology with in-house engineering capabilities to manufacture intricate geometries and high-precision components for the aerospace, defence and telecommunications sectors, ensuring accuracy, consistency and reliable quality.'],
  ['Industries', 'Engineering for critical industries', 'We specialise in the manufacture of complex, high-precision components for demanding applications across the aerospace, defence and telecommunications sectors. Combining advanced CNC machining capabilities with strong in-house engineering expertise, we deliver components that meet stringent dimensional, quality and performance requirements. From intricate geometries to critical precision-machined parts, we support customers from prototype development through production with a focus on accuracy, reliability and consistent quality.'],
  ['Engineering', 'Engineering &amp; New Product Development', 'Our 10-member in-house NPD team transforms customer designs into manufacturing-ready components through drawing evaluation, manufacturing feasibility studies, process planning, CAD/CAM programming and custom fixture development. Combining strong technical expertise with prototype machining and process validation, we focus on improving manufacturability, machining efficiency, dimensional accuracy and cost-effectiveness. With four engineers holding international master\'s degrees from the UK, USA and Canada, our team works closely with manufacturing and quality departments to deliver practical, reliable solutions from initial design through production readiness.'],
  ['Quality', 'Quality Assurance &amp; Precision Inspection', 'Maintaining consistent quality requires rigorous inspection processes, reliable measurement systems and attention to every detail. At Progressive Industries, our dedicated quality team uses multiple Vision Measuring Machines (VMMs), precision gauges and high-magnification cameras to verify component dimensions and visual characteristics. With 100% inspection before dispatch, we ensure that every component meets customer drawings, dimensional tolerances and specified quality requirements.'],
];

const INDUSTRIES = [
  ['aerospace', 'Aerospace', 1600, 1205, 'Fan blades of an aircraft jet engine'],
  ['defence', 'Defence', 1600, 1067, 'Military jet aircraft on a runway'],
  ['telecommunications', 'Telecommunications', 1600, 1067, 'Mobile network antennas on a mast'],
  ['medical-equipment', 'Medical Equipment', 1600, 1067, 'CT scanner in a hospital room'],
  ['pharmaceutical', 'Pharmaceutical', 1600, 1067, 'Ampoules on a pharmaceutical filling line'],
  ['led-lighting-electronics', 'LED Lighting &amp; Electronics', 1600, 1142, 'Aluminium heat sinks on an electronics board'],
  ['general-engineering', 'General Engineering', 1680, 1120, 'Gears and shaft of an industrial machine'],
];
const industries = (R) => `      <div class="figs figs--ind">
${INDUSTRIES.map(([slug, name, w, h, alt], i) => `        <figure data-reveal><img src="${R}assets/img/industries/${slug}.webp" width="${w}" height="${h}" alt="${alt}" loading="lazy"><figcaption class="mono"><span>0${i + 1}</span><span>${name}</span></figcaption></figure>`).join('\n')}
      </div>`;

const ENG = [
  ['Design &amp; Drawing Evaluation', 'Reviewing 2D drawings, 3D models, material specifications and dimensional tolerances to assess manufacturing feasibility and identify potential challenges.'],
  ['Manufacturing Process Engineering', 'Developing machining strategies, process sequences, tool selection and manufacturing plans for complex precision components.'],
  ['CAD/CAM &amp; CNC Programming', 'Developing CNC programs and optimised machining toolpaths to achieve complex geometries, dimensional accuracy and consistent machining results.'],
  ['Fixture Design &amp; Development', 'Designing custom work holding solutions to ensure component stability, machining precision and repeatability throughout production.'],
  ['Prototype &amp; Product Development', 'Supporting prototype machining, process trials and component validation before transitioning designs into production.'],
  ['Value Engineering &amp; Optimisation', 'Identifying opportunities to improve manufacturability, simplify machining operations, explore alternatives and optimise production costs.'],
];

// Company profile: about texts (about page).
const ABOUT = [
  ['Technical foundation', 'Process engineering, fixture design and CAD/CAM', 'Promoted by a technical entrepreneur with machine-building experience, the company has developed strong in-house capabilities in process engineering, fixture design and CAD/CAM-supported manufacturing. This technical foundation enables us to understand component requirements, develop practical manufacturing processes and support customers from early-stage prototypes through production quantities.'],
  ['Integrated service', 'Integrated product-realisation service', 'We offer an integrated product-realisation service covering raw material development, precision machining, post-processing, surface coating, plating, painting, printing and marking. Our approach is centred on quality, cost effectiveness and dependable customer support.'],
  ['Design support', 'Optimized designs and processes', 'We work closely with customers to optimize component designs and manufacturing processes, improving manufacturability, production efficiency and cost effectiveness while maintaining required quality and specifications.'],
  ['Our positioning', 'Prototype development to production', 'Delivering high-precision CNC machining and engineering solutions, combining advanced manufacturing capabilities and product development expertise to support global OEMs from prototype development to production.'],
];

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

// real parts, converted from the customer STEP files: one turning model, material buttons and arrows
const partsViewer = (R) => `
      <div class="pv pv--cad x" data-viewer data-cad="enclosures:aluminium-01 aluminium-02 aluminium-03 aluminium-08 brass-02 brass-03;panels:aluminium-04 aluminium-06 aluminium-07 brass-07 brass-09;heat-sinks:@heat-sink;complex:aluminium-05 aluminium-09 brass-01 brass-04 brass-05 brass-06 brass-08 brass-10" data-models="${R}assets/models/">
        <div class="pv__main">
          <div class="pv__head">
            <h2 class="pv__title" data-reveal>Parts<br>we make</h2>
            <p class="small" data-reveal>From precision brackets and communication enclosures to complex multi-face machined components, we manufacture a diverse range of engineered parts to meet demanding customer specifications. Our capabilities span a wide variety of component geometries and applications, supporting customers across aerospace, defence, telecommunications, automation and other industrial sectors.</p>
          </div>
        </div>
        <div class="pv__stage">
          <div class="pv__tabs" role="group" aria-label="Part category">
            <button type="button" data-grp="enclosures" aria-selected="true">Enclosures</button><button type="button" data-grp="panels" aria-selected="false">Panels</button><button type="button" data-grp="heat-sinks" aria-selected="false">Heat sinks</button><button type="button" data-grp="complex" aria-selected="false">Complex parts</button>
          </div>
          <div class="pv__view"><canvas data-pv aria-hidden="true"></canvas></div>
          <div class="pv__nav">
            <button type="button" data-prev aria-label="Previous part">${arrow}</button>
            <button type="button" data-next aria-label="Next part">${arrow}</button>
            <span class="pv__count mono" data-count>01 / 20</span>
          </div>
        </div>
      </div>`;

const tlStep = ({ tag, title, text, see, opts, key, no, step, long }) => `
          <article class="tl__step${long ? ' tl__step--long' : ''}${step === undefined ? ' cur' : step === 0 ? ' cur' : ''}"${step === undefined ? '' : ' data-step'}>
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
      btns: `<a class="btn" href="${R}manufacturing/">Manufacturing capabilities ${arrow}</a><a class="btn btn--ghost" href="${R}manufacturing/#parts">Parts we make ${arrow}</a>`,
      strip: [['Machining', 'CNC machining'], ['Inspection', '100% of parts inspected<br>before dispatch'], ['Certification', 'ISO 9001:2015<br>TÜV SÜD']],
    })}

    <section class="solid" data-gl="rest" id="manufacturing" aria-label="What we do">
      <div class="cells cells--2 x">
${PILLARS.map(([short, title, text], i) => `        <article class="cell" data-reveal><span class="mono">0${i + 1} · ${short}</span><h3>${title}</h3><p class="small">${text}</p></article>`).join('\n')}
      </div>
    </section>

    <section class="tl" id="story" data-gl="story" data-pin style="--len:620" aria-label="Our process flow">
      <div class="tl__pin">
        <div class="tl__view">
          <ol class="tl__list">
${STEPS.map(([short], i) => `            <li data-mark${i === 0 ? ' class="cur"' : ''}><button type="button" data-jump="${((i + 0.5) / STEPS.length).toFixed(3)}"><i>0${i + 1}</i>${short}</button></li>`).join('\n')}
          </ol>
        </div>
        <div class="tl__text x">${STEPS.map(([, title, text], i) => tlStep({ tag: 'Our process flow', title, text, no: `0${i + 1}`, step: i, long: true })).join('')}
          <div class="meter" aria-hidden="true"><i></i></div>
        </div>
      </div>
    </section>

    <section class="solid" data-gl="rest" id="parts">
${partsViewer(R)}
    </section>

    <section class="sec solid" data-gl="rest" id="about">
      <figure class="bleed video" data-video="${VIDEO_ID}">
        <img src="${R}assets/img/facility/cad-cam-engineering.webp" width="1600" height="557" alt="Engineer programming a part in CAD/CAM software" loading="lazy">
        <button class="video__btn" type="button" aria-label="Play the Progressive Industries facility video">
          <span class="video__play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5v17l14-8.500z"/></svg>Play facility video</span>
        </button>
      </figure>
      <div class="policy x">
        <div class="policy__main">
          <span class="tag" data-reveal>About us</span>
          <h2 class="h2" data-reveal>Precision parts manufacturing since 1999.</h2>
          <a class="btn" href="${R}about-us/" data-reveal>About us ${arrow}</a>
        </div>
        <div>
          <ol class="commits">
            ${li(['Over 25 years of manufacturing experience.', 'In-house NPD team of 10 engineers.', 'Advanced CNC machining infrastructure.', 'Expertise in complex precision components.', 'Integrated finishing and inspection capabilities.'])}
          </ol>
        </div>
      </div>
      <div class="intro x" style="border-bottom:0" id="industries">
        <span class="tag" data-reveal>Industries we serve</span>
        <h2 class="h2" data-reveal>Components for aerospace, defence, telecommunications and other demanding sectors.</h2>
        <a class="btn" href="${R}industries/" data-reveal>Industries we serve ${arrow}</a>
      </div>
${industries(R)}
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

      <div class="intro x" id="engineering">
        <span class="tag" data-reveal>Engineering &amp; new product development</span>
        <h2 class="h2" data-reveal>Engineering Expertise. Manufacturing Excellence.</h2>
        <p class="small" data-reveal style="max-width:70ch">At Progressive Industries, engineering is at the core of everything we manufacture. Our in-house New Product Development (NPD) team of 10 engineers works closely with customers to transform complex designs into practical manufacturing solutions. Combining CAD/CAM capabilities, process engineering and fixture development, we support the complete product development journey, from initial drawing evaluation and manufacturing feasibility to prototype validation and production readiness.</p>
      </div>
      <div class="eng x">
        <p class="eng__head mono">Our engineering capabilities</p>
${ENG.map(([title, text], i) => `        <article data-reveal><span class="eng__no">0${i + 1}</span><h3>${title}</h3><p class="small">${text}</p></article>`).join('\n')}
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

    <section class="solid" id="quality">
      <div class="policy x" style="border-top:1px solid var(--line)">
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
    </section>
${next(R, 'manufacturing/', 'Manufacturing capabilities', 'Our infrastructure, the eight processes and the parts we make.')}
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'manufacturing', path: 'manufacturing/', scene: 'process', preload: 'stock/cnc-milling-coolant.webp',
    title: 'Manufacturing Capabilities - Progressive Industries',
    desc: 'Contract manufacturing of customer specific parts: enclosures, panels, heat sinks and complex components. 3-axis and 3+1-axis CNC machining centres, CNC turning, vision measuring inspection, plating, anodising, powder coating, printing and marking.',
    body: (R) => `${hero(R, {
      sub: true, img: 'stock/cnc-milling-coolant.webp', alt: 'CNC milling cutter machining a part under coolant', tag: 'Capabilities',
      h1: 'Manufacturing capabilities.', lead: 'We contract manufacture customer specific parts.',
      btns: `<a class="btn" href="#raw-material">Our processes ${arrow}</a>`,
      strip: [['Parts', 'Enclosures, panels, heat sinks and complex parts'], ['Supply', 'To support development and supply, prototype to production runs.'], ['Materials', 'Precision aluminium<br>and brass components']],
    })}

    <section class="solid" data-gl="rest" id="infrastructure">
      <div class="policy x">
        <div class="policy__main">
          <span class="tag" data-reveal>Infrastructure</span>
          <h2 class="h2" data-reveal>Our Manufacturing Infrastructure</h2>
          <p class="small" data-reveal>Our manufacturing facility is equipped with CNC machining technology and precision inspection equipment to support the production of complex, high-accuracy components. With a combination of 3-axis and 3+1-axis machining centres, CNC turning capabilities and advanced measurement systems, we support diverse component geometries and demanding manufacturing requirements.</p>
        </div>
        <div>
          <p class="commits__head mono">CNC machining centres</p>
          <ol class="commits">
            ${li(['3-Axis Vertical Machining Centres (VMCs)', '3+1-Axis Vertical Machining Centres (VMCs)', 'CNC Turning Centre'])}
          </ol>
        </div>
      </div>
      <div class="figs" style="padding-top:8px">
        ${fig(R, 'facility/cnc-machine-shop.webp', 1600, 557, 'CNC machining centres on the Progressive Industries shop floor', '01', 'Machine shop')}
        ${fig(R, 'facility/cnc-machining-centre.webp', 1400, 1050, 'CNC machining centre used at Progressive Industries', '02', 'CNC machining centre')}
      </div>

      <div class="intro x" style="border-bottom:0" id="inspection">
        <span class="tag" data-reveal>Quality &amp; measurement equipment</span>
        <h2 class="h2" data-reveal>100% inspection before dispatch.</h2>
        <p class="small" data-reveal style="max-width:70ch">Quality is maintained throughout our manufacturing process through dedicated dimensional and visual inspection. Our inspection facilities include multiple Vision Measuring Machines (VMMs), precision measuring gauges and high-magnification cameras with up to 100× zoom for detailed visual verification. Supported by a dedicated visual inspection team, we carry out 100% inspection before dispatch to ensure components conform to customer drawings, dimensional tolerances and specified quality requirements.</p>
      </div>
      <div class="figs">
        ${fig(R, 'facility/quality-inspection.webp', 1253, 668, 'Vision measuring machine inspecting a machined part', '01', 'Vision measuring machine')}
        ${fig(R, 'facility/vision-measuring-system.webp', 1600, 557, 'Vision measuring system with illuminated stage', '02', 'Optical measurement')}
        ${fig(R, 'facility/microscope-inspection.webp', 1600, 557, 'Technician inspecting gold plated parts under a microscope', '03', 'Visual inspection of plated parts')}
        ${fig(R, 'facility/vision-measuring-station.webp', 1600, 557, 'Measurement station with part on the stage and software on screen', '04', 'Measurement station')}
      </div>

      <div class="policy x" id="finishing" style="border-top:1px solid var(--line);margin-top:clamp(50px, 6vw, 100px)">
        <div class="policy__main">
          <span class="tag" data-reveal>Finishing capabilities</span>
          <h2 class="h2" data-reveal>Surface treatment and finishing.</h2>
          <p class="small" data-reveal>We provide a range of surface treatment and finishing solutions to meet functional, protective and aesthetic requirements. We coordinate these specialised finishing processes as part of our integrated manufacturing and supply chain, ensuring components meet the specified finishing requirements.</p>
        </div>
        <div>
          <ol class="commits">
            ${li(['Gold Plating', 'Silver Plating', 'Aluminium Anodising', 'Powder Coating', 'Industrial Painting', 'Printing &amp; Marking'])}
          </ol>
        </div>
      </div>
      <div class="policy x" id="assembly">
        <div class="policy__main">
          <span class="tag" data-reveal>Assembly &amp; finalisation</span>
          <h2 class="h2" data-reveal>Finished components and assemblies.</h2>
        </div>
        <div class="policy__note"><p class="small" data-reveal>Beyond individual component manufacturing, we support customer-specific assembly and finalisation requirements. This enables us to supply finished components and assemblies in accordance with customer drawings, specifications and delivery requirements.</p></div>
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

    <section class="solid" data-gl="rest" id="parts">
${partsViewer(R)}
    </section>
${next(R, 'industries/', 'Industries we serve', 'The sectors we supply components to.')}
${cbox(R)}`,
  },

  /* ------------------------------------------------------------------------ */
  {
    id: 'industries', path: 'industries/', scene: '', preload: 'industries/aerospace.webp',
    title: 'Industries We Serve - Progressive Industries',
    desc: 'Progressive Industries manufactures complex, high-precision components for aerospace, defence, telecommunications, medical equipment, pharmaceutical, LED lighting and electronics, and general engineering customers.',
    body: (R) => `${hero(R, {
      sub: true, img: 'industries/aerospace.webp', alt: 'Fan blades of an aircraft jet engine', tag: 'Industries', w: 1600, h: 1205,
      h1: 'Industries we serve.',
      strip: [['Sectors', 'Aerospace, defence and<br>telecommunications'], ['Supply', 'Prototype development<br>through production'], ['Focus', 'Accuracy, reliability and<br>consistent quality']],
    })}

    <section class="solid">
      <div class="intro x" style="border-bottom:0">
        <span class="tag" data-reveal>Engineering for critical industries</span>
        <h2 class="h2" data-reveal>Complex, high-precision components for demanding applications.</h2>
        <p class="small" data-reveal style="max-width:70ch">We specialise in the manufacture of complex, high-precision components for demanding applications across the aerospace, defence and telecommunications sectors. Combining advanced CNC machining capabilities with strong in-house engineering expertise, we deliver components that meet stringent dimensional, quality and performance requirements. From intricate geometries to critical precision-machined parts, we support customers from prototype development through production with a focus on accuracy, reliability and consistent quality.</p>
      </div>
${industries(R)}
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
  .replace(/href="(about-us|manufacturing|industries|contact-us)\//g, 'href="/$1/')
  .replace('data-root=""', 'data-root="/"')
  .replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex">\n');
writeFileSync(join(ROOT, '404.html'), nf);

// the quality page is gone: its policy and certificate are on About, inspection is on Manufacturing capabilities
writeFileSync(join(ROOT, 'quality', 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Quality - Progressive Industries</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE}/about-us/">
<meta http-equiv="refresh" content="0; url=../about-us/#quality">
<script>location.replace('../about-us/#quality');</script>
</head>
<body><p><a href="../about-us/#quality">Quality</a></p></body>
</html>
`);

// the parts page is now a section of Manufacturing: old links are sent on, keeping the part they named
writeFileSync(join(ROOT, 'parts-gallery', 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Parts We Make - Progressive Industries</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE}/manufacturing/">
<meta http-equiv="refresh" content="0; url=../manufacturing/#parts">
<script>location.replace('../manufacturing/#parts');</script>
</head>
<body><p><a href="../manufacturing/#parts">Parts we make</a></p></body>
</html>
`);
console.log('wrote 404.html');

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE}/${p.path}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /legacy/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('wrote sitemap.xml, robots.txt');
