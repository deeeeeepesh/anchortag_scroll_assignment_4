# Progressive Industries — website

Multi-page marketing site for **Progressive Industries** (precision machined components, Chennai, India).
Plain HTML, CSS and JavaScript with real-time 3D (WebGL via three.js). There is no build step and no
server-side code: every file in this repository is served as it is.

## Pages

| URL | File | 3D scene |
| --- | --- | --- |
| `/` | `index.html` | The finished assembly on the studio floor; opens into an exploded assembly view with numbered balloons that match the parts list; line drawing on blueprint |
| `/about-us/` | `about-us/index.html` | Exploded assembly with balloons, then blueprint |
| `/manufacturing/` | `manufacturing/index.html` | One part followed through five work stations: bar rack, machining centre, finishing line, plating line, laser marker |
| `/parts-gallery/` | `parts-gallery/index.html` | Finished parts laid out in rows on the bench, one row per family |
| `/quality/` | `quality/index.html` | The part on a vision measuring machine, stage stepping from feature to feature |
| `/contact-us/` | `contact-us/index.html` | Globe drawn in ink: Chennai and export routes to the United States |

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
  js/app.js               interface: loader, reveals, menu, video, form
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

## Design language

The site borrows from the documents and equipment of a machine shop instead of from web conventions:

- **Drawing sheet:** thin ink border with zone marks, footer laid out as a title block, pages numbered as sheets.
- **Blueprint sections:** white line work on Prussian blue for the closing and overview sections.
- **Lettering:** annotations use osifont (ISO 3098 technical drawing lettering); headings and text use Barlow
  and Barlow Condensed, a DIN-style family of the kind used on nameplates and factory signage.
- **Shop paperwork:** capabilities are a route card (OP 10 to OP 50), the 3D assembly has a parts list with
  matching balloons, the quote form is laid out as a request for quotation.
- **3D:** every scene shows real equipment or a real process step. The filter body model, its parts list and
  the laser-marked text are illustrative, not a customer part.

## Behaviour notes

- **No WebGL / old device:** the page is shown as plain drawing sheets (paper and blueprint sections) without the 3D models; all content stays readable.
- **Slow device:** shadows are switched off and render resolution reduced automatically if the frame rate drops.
- **Reduced motion:** the OS "reduce motion" setting disables smooth scrolling, transitions and most animation.
- **Quote form:** hosting is static, so the form opens the visitor's email app with the enquiry addressed to
  `info@progindmfg.com`. To post to a server instead, point the form's `action` in `tools/build.mjs` at your
  endpoint and remove the `data-quote` attribute.
- **Video:** the YouTube player is only loaded when the visitor presses play.
