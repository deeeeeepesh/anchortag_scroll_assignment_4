# Progressive Industries — website

Multi-page marketing site for **Progressive Industries** (precision machined components, Chennai, India).
Plain HTML, CSS and JavaScript with real-time 3D (WebGL via three.js). There is no build step and no
server-side code: every file in this repository is served as it is.

## Pages

| URL | File | 3D scene |
| --- | --- | --- |
| `/` | `index.html` | The hero part assembles, turns on a measuring plate, opens into an exploded view, then becomes a blueprint |
| `/about-us/` | `about-us/index.html` | Exploded assembly → blueprint |
| `/manufacturing/` | `manufacturing/index.html` | One part followed through the five capabilities: bar stock, CNC pocketing, surface treatments, coatings, laser marking |
| `/parts-gallery/` | `parts-gallery/index.html` | Field of drifting machined components |
| `/quality/` | `quality/index.html` | Part under inspection: scan line, dimension lines, touch probe |
| `/contact-us/` | `contact-us/index.html` | Dotted globe, Chennai marked, export routes to the United States |
| any unknown URL | `404.html` | Component field |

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
index.html, about-us/, manufacturing/, parts-gallery/, quality/, contact-us/, 404.html
assets/
  css/main.css            all styles
  js/app.js               interface: loader, smooth scroll, reveals, menu, cursor, form
  js/gl/core.js           WebGL stage: renderer, lights, bloom, scroll-state tracking
  js/gl/part.js           the procedural 3D part (RF filter body + heat sink)
  js/gl/scene-*.js        one scene per page
  img/parts/              the company's own product photos
  img/facility/           the company's own facility photos and ISO certificate
  img/stock/              stock photos (see CREDITS.md)
  data/land-mask.png      land/sea mask used to draw the globe
  fonts/, vendor/         self-hosted fonts, three.js and Lenis (no CDN calls)
deploy/                   nginx config used by the Dockerfile
tools/build.mjs           page generator
legacy/                   the file that was in this repository before the site (not deployed)
```

## Behaviour notes

- **No WebGL / old device:** the page falls back to a static gradient backdrop; all content stays readable.
- **Slow device:** bloom is switched off and render resolution reduced automatically if the frame rate drops.
- **Reduced motion:** the OS "reduce motion" setting disables smooth scrolling, transitions and most animation.
- **Quote form:** hosting is static, so the form opens the visitor's email app with the enquiry addressed to
  `info@progindmfg.com`. To post to a server instead, point the form's `action` in `tools/build.mjs` at your
  endpoint and remove the `data-quote` attribute.
- **Video:** the YouTube player is only loaded when the visitor presses play.
