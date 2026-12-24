# Progressive Industries — website

A multipage, WebGL-driven website for [Progressive Industries](https://www.progressiveindustries.in),
precision machined components manufacturer, MEPZ-SEZ Chennai. Design direction follows the
full-screen "stage" approach of activetheory.net: one fixed Three.js canvas behind a light,
typographic DOM layer, with the camera and the 3D parts choreographed by scroll.

No build step. Everything is static HTML, CSS and ES modules. Three.js is vendored.

## Pages

| File | Scene | Content |
| --- | --- | --- |
| `index.html` | Full choreography: heat sink + satellite parts, exploded view in the process section | Hero, about, manufacturing steps, parts, industries, quality, location, CTA |
| `about.html` | Radial extruded heat sink and rolled sections | Company profile, location |
| `manufacturing.html` | Heat sink whose material changes with the active step (raw → machined → treated → plated → marked) | Capabilities, process list |
| `parts.html` | Ring of six part types | Industries, six product families with enquiry links |
| `quality.html` | Enclosure under a scanning laser line | ISO 9001:2015 certificate (TÜV SÜD), quality policy |
| `contact.html` | Quiet drift | Contact details, quote form, location |
| `404.html` | — | Not found |

Copy is taken verbatim from the current progressiveindustries.in site.

## Structure

```
index.html … contact.html        pages
assets/css/main.css              design system
assets/js/app.js                 preloader, menu, cursor, reveals, marquee, tilt, step + section tracking, transitions, form
assets/js/state.js               shared state between DOM and WebGL layers
assets/js/gl/main.js             renderer, lights, bloom, particles, per-page scene choreography
assets/js/gl/parts.js            procedural geometry: heat sinks, enclosures, brackets, profiles, panels
assets/vendor/three/             Three.js r170 (module build + the addons used)
assets/img/                      brand and product imagery
deploy/nginx.conf.template       nginx config rendered with $PORT at container start
Dockerfile, docker-compose.yml, railway.json
```

## Run locally

```bash
python3 -m http.server 8080      # or: npm run dev
# open http://localhost:8080
```
ES modules need an HTTP server; opening `index.html` from the file system will not load the 3D layer.

## Deploy

### Railway
1. New project → Deploy from GitHub repo → pick this repository.
2. Railway detects the `Dockerfile` (also pinned in `railway.json`). No variables needed; nginx listens on Railway's `$PORT`.
3. Generate a domain under Settings → Networking.

### Coolify (Hostinger VPS or any server)
1. New Resource → Public/Private Repository → this repo.
2. Build pack: **Dockerfile**. Port: **8080**.
3. Deploy, attach your domain; Coolify handles TLS.

### Docker Compose on a plain VPS
```bash
git clone <repo> && cd <repo>
docker compose up -d --build      # serves on :8080
```
Put Caddy or nginx in front for HTTPS, or change the port mapping in `docker-compose.yml`.

### Plain static hosting (Hostinger shared / any web host)
Upload every file except `Dockerfile`, `deploy/`, `docker-compose.yml`, `railway.json`,
`package.json` to the web root. Nothing else is required.

## Contact form

`contact.html` contains `<form data-enquiry data-to="info@progindmfg.com">`.
Without a backend the form opens the visitor's mail client with the enquiry pre-filled.
To post to a form service or your own API instead, add `data-endpoint="https://…"` to the form;
the script sends JSON `{name, phone, email, message}` and shows the result inline.

## Editing content

Pages are plain HTML. Section cameras and dimming are keyed by `data-stage="…"` on each section
(`hero`, `intro`, `process`, `parts`, `industries`, `quality`, `location`, `cta`); the manufacturing
steps are tracked through `.steps[data-track] > .step`. The 3D scene for a page is chosen by
`<body data-scene="home|about|manufacturing|parts|quality|contact">`.

## Performance and fallbacks

* Device pixel ratio is capped at 1.75; bloom is skipped on touch devices and very large screens.
* `prefers-reduced-motion` renders a static frame and disables animations.
* Without WebGL the stage shows a dimmed product photograph and the page remains fully usable.
