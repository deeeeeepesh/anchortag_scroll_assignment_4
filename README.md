# Progressive Industries — website

Multi-page marketing site for **Progressive Industries** (precision machined components, Chennai, India).
Plain HTML, CSS and JavaScript with real-time 3D (WebGL via three.js). There is no build step and no
server-side code: every file in this repository is served as it is.

## Pages

| URL | File | 3D |
| --- | --- | --- |
| `/` | `index.html` | Fly-through of photographs (CSS 3D); each of the six prototype-to-production steps has its own 3D set piece, driven by the scroll (WebGL) |
| `/about-us/` | `about-us/index.html` | None (photographs only) |
| `/manufacturing/` | `manufacturing/index.html` | Eight pinned process stations driven by the scroll: band saw, CNC milling, drilling, vibratory finishing, press brake, finishing line, plating line, laser marker |
| `/parts-gallery/` | `parts-gallery/index.html` | None (product photographs) |
| `/quality/` | `quality/index.html` | The part on a vision measuring machine |
| `/contact-us/` | `contact-us/index.html` | None |

The URLs are the same as on the previous site, so existing links and search results keep working.

## Run it locally

Any static file server works. For example:

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

Opening the `.html` files directly from disk (`file://`) will not load the 3D layer, because browsers
block JavaScript modules there. Use a local server.

## Deploy

### Railway
1. New Project → Deploy from GitHub repo → pick this repository.
2. Railway finds the `Dockerfile` and builds it. Nothing else to configure: the container listens on the `PORT` Railway provides.
3. Settings → Networking → Generate Domain (or add `progressiveindustries.in`).

### Coolify
1. New Resource → Public/Private Repository → this repository.
2. Build Pack: **Dockerfile**. Port: **80**.
3. Set the domain and deploy. Health check path (optional): `/healthz`.

### Hostinger (shared hosting / hPanel)
1. Upload everything **except** `Dockerfile`, `.dockerignore`, `deploy/`, `tools/`, `legacy/`, `README.md` and `CREDITS.md` into `public_html`
   (File Manager, FTP, or hPanel → Git).
2. Keep `.htaccess`: it sets the 404 page, HTTPS redirect, compression and caching.

### Hostinger VPS / any Docker host
```bash
docker build -t progressive-industries .
docker run -d -p 80:80 --restart unless-stopped progressive-industries
```

## Editing content

The six pages share one header, footer and layout. To keep them in sync they are generated from a single
file, `tools/build.mjs`, which has no dependencies:

```bash
node tools/build.mjs      # rewrites index.html, */index.html, 404.html, sitemap.xml, robots.txt
```

Change text in `tools/build.mjs`, run the command, commit. (For a one-off wording fix you can also edit a
generated `.html` file directly, but the next run of the generator will overwrite it.)

## Structure

```
index.html, about-us/, manufacturing/, industries/, parts-gallery/, quality/, contact-us/, 404.html
assets/
  css/main.css            all styles
  js/app.js               interface: reveals, menu, pinned-section progress, tabs, video, form
  js/gl/core.js           WebGL stage: renderer, studio lights and shadows, scroll-state tracking
  js/gl/part.js           the procedural 3D part (RF filter body + heat sink)
  js/gl/scene-*.js        one scene per page
  img/parts/              the company's own product photos
  img/facility/           the company's own facility photos and ISO certificate
  img/stock/              stock photos (see CREDITS.md)
  data/land-mask.png      land/sea mask used to draw the globe
  fonts/, vendor/         self-hosted fonts and three.js (no CDN calls)
deploy/                   nginx config used by the Dockerfile
tools/build.mjs           page generator
legacy/                   the file that was in this repository before the site (not deployed)
```

## Design and performance

- **Look:** technical sheet theme: light grey ground, large type, boxed cells with numbered sections
  and a numbered navigation bar. The navy and cyan of the company logo are the accent colours, with
  bracketed mono labels and cross marks at the joints of the grid. Text is set in Geist with Geist
  Mono for the labels, both self-hosted.
- **Home:** the "From prototype to production" stages play as the page is scrolled, like the
  processes on the Manufacturing page; clicking a stage name jumps to it.
- **Parts we make** (home page, and after the eight processes on the Manufacturing capabilities
  page): real parts, converted from the customer STEP files into compact meshes
  (`assets/models/*.bin`), turn one at a time under four categories: enclosures, panels, heat
  sinks and complex parts. Which file belongs to which category is the `data-cad` list in
  `partsViewer` in `tools/build.mjs`. The heat sink is drawn in code until a STEP file with
  geometry is supplied. `parts-gallery/` only redirects to the Manufacturing section.
- **Industries we serve** replaces the Quality page (`industries/`). The quality policy and the
  ISO certificate are on About; inspection equipment is on Manufacturing capabilities.
  `quality/` only redirects to About.
- **Content:** taken from the company's existing site and the company profile (PDF); where the two
  overlap, the profile is used as the latest information. The company was started in 1999, so the
  site says "since 1999" instead of the profile's "22 years".
- **Photography:** the company's own facility and product photographs, plus free stock photographs
  listed in `CREDITS.md`.
- **3D where it explains something:** the home page flies through the photographs (plain CSS 3D transforms)
  and then shows each prototype-to-production step as its own 3D set piece; on the manufacturing page each process is a pinned
  section whose machine runs with the scroll (scroll back and it reverses), with option buttons for the
  finishes and coatings; quality shows a vision measuring machine. The about, parts gallery and contact
  pages have no 3D (the scene files `scene-field.js` and `scene-globe.js` are no longer used).
- **Load time:** there is no loading screen. The home page needs about 430 KB before its load event
  (text, styles, fonts, the hero photograph and small greyscale copies for the fly-through). The 3D library
  (about 170 KB gzipped) is fetched after the page has loaded; each process station is built only when the
  page first reaches it, other images are lazy-loaded WebP, and the renderer stops drawing while a solid
  section covers the canvas.
- The filter body model, its callouts and the laser-marked text are illustrative, not a customer part.

## Behaviour notes

- **No WebGL / old device:** the page is shown without the 3D models (dark sections get a solid background); all content stays readable.
- **Slow device:** shadows are switched off and render resolution reduced automatically if the frame rate drops.
- **Reduced motion:** the OS "reduce motion" setting disables smooth scrolling, transitions and most animation.
- **Quote form:** hosting is static, so the form opens the visitor's email app with the enquiry addressed to
  `info@progindmfg.com`. To post to a server instead, point the form's `action` in `tools/build.mjs` at your
  endpoint and remove the `data-quote` attribute.
- **Video:** the YouTube player is only loaded when the visitor presses play.
