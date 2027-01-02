// Parts viewer: one turning 3D model per part family, in its own small canvas.
// The tabs and arrows in the page pick the family; drag turns the model.
// The models are drawn in code to represent each family; the photograph beside
// the viewer shows the real parts.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { metal, paint, box, cyl, mesh } from './gl/core.js';
import { buildPart } from './gl/part.js';

const ALU = () => metal(0xdde1e6, 0.34); const STEEL = () => metal(0xb4bcc5, 0.28); const DARK = () => metal(0x1d2026, 0.5, 0.6);
const hole = (g, r, x, y, z, axis = 'y') => { const m = mesh(g, new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: 0x14161a }), x, y, z); if (axis === 'y') m.rotation.x = -Math.PI / 2; if (axis === 'x') m.rotation.y = Math.PI / 2; m.castShadow = false; return m; };
const extrude = (pts, depth, bevel = 0.015) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); geo.translate(0, 0, -depth / 2); return geo; };
// hex-head screw standing on a surface
const screw = (g, mat, r, x, y, z) => { cyl(g, mat, r, r, r * 0.7, x, y + r * 0.35, z, 6); };
// coaxial connector: flange, threaded barrel, centre pin
function coax(g, mat, x, y, z, dir = 1) {
  const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.z = (-dir * Math.PI) / 2; g.add(c);
  box(c, mat, 0.34, 0.05, 0.34, 0, 0.025, 0); cyl(c, mat, 0.11, 0.11, 0.34, 0, 0.2, 0, 20);
  for (let i = 0; i < 6; i++) cyl(c, mat, 0.122, 0.122, 0.022, 0, 0.1 + i * 0.045, 0, 20);
  cyl(c, mat, 0.15, 0.15, 0.1, 0, 0.09, 0, 6); cyl(c, metal(0xf2f2ee, 0.15), 0.025, 0.025, 0.12, 0, 0.4, 0, 10);
  for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) cyl(c, DARK(), 0.025, 0.025, 0.02, dx, 0.055, dz, 8);
}

function brackets() {
  const g = new THREE.Group(); const alu = ALU(); const zinc = metal(0xc8d0d6, 0.42);
  // angle bracket with gusset and slotted holes
  const L = mesh(g, extrude([[0, 0], [1.9, 0], [1.9, 0.16], [0.2, 0.16], [0.16, 0.2], [0.16, 1.5], [0, 1.5]], 1.5), alu, -1.6, 0, 0);
  mesh(g, extrude([[0, 0], [0.9, 0], [0, 0.9]], 0.1), alu, -1.44, 0.16, 0);
  for (const z of [-0.45, 0.45]) { hole(g, 0.11, -0.2, 0.181, z); hole(g, 0.11, -0.75, 0.181, z); hole(g, 0.1, -1.419, 1.1, z, 'x'); hole(g, 0.1, -1.419, 0.55, z, 'x'); }
  // saddle clamp
  const s = new THREE.Shape(); s.moveTo(-0.95, 0); s.lineTo(-0.5, 0); s.absarc(0, 0, 0.5, Math.PI, 0, true); s.lineTo(0.95, 0); s.lineTo(0.95, 0.12); s.lineTo(0.62, 0.12); s.absarc(0, 0, 0.62, 0, Math.PI, false); s.lineTo(-0.95, 0.12); s.lineTo(-0.95, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }); geo.translate(0, 0, -0.3);
  const clamp = mesh(g, geo, zinc, 1.35, 0, 0.3); clamp.rotation.y = 0.5;
  const tube = cyl(g, metal(0xd98a5f, 0.3), 0.46, 0.46, 1.7, 1.35, 0, 0.3, 32); tube.rotation.x = Math.PI / 2; tube.rotation.z = -0.5;
  return g;
}

function enclosure() {
  const p = buildPart(); p.setExplode(0.42);
  const g = new THREE.Group(); g.add(p.group || p.object); return g;
}

function heatSink() {
  const g = new THREE.Group(); const alu = metal(0xcfd4da, 0.4);
  const pts = [[-1.5, 0], [1.5, 0], [1.5, 0.22]]; const n = 15;
  for (let i = 0; i < n; i++) { const x = 1.5 - (i * 3.0) / (n - 1); const t = 0.045; pts.push([x, 0.22], [x - 0.012, 1.25], [x - t - 0.012, 1.25], [x - t - 0.024, 0.22]); }
  pts.push([-1.5, 0.22]);
  const geo = extrude(pts, 2.3, 0.006); mesh(g, geo, alu, 0, 0, 0);
  for (const x of [-1.25, 1.25]) for (const z of [-0.95, 0.95]) cyl(g, STEEL(), 0.07, 0.07, 0.06, x, 0.25, z, 6);
  return g;
}

function plated() {
  const g = new THREE.Group(); const gold = metal(0xf3c56b, 0.2); const silver = metal(0xf4f4f0, 0.12);
  // gold plated filter body with tuning screws and coaxial ports
  box(g, gold, 2.5, 0.62, 1.3, -0.5, 0.31, 0); box(g, gold, 2.58, 0.08, 1.38, -0.5, 0.66, 0);
  for (const x of [-1.5, -1.0, -0.5, 0, 0.5]) for (const z of [-0.36, 0.36]) { cyl(g, gold, 0.07, 0.07, 0.22, x, 0.8, z, 16); cyl(g, gold, 0.12, 0.12, 0.07, x, 0.74, z, 6); }
  for (const x of [-1.72, -0.5, 0.72]) for (const z of [-0.6, 0.6]) screw(g, STEEL(), 0.05, x, 0.7, z);
  coax(g, gold, -1.75, 0.34, 0, -1); coax(g, gold, 0.75, 0.34, 0, 1);
  // silver plated switch body
  const SX = -0.5; const SZ = 1.75;
  cyl(g, silver, 0.55, 0.55, 0.7, SX, 0.35, SZ, 48); cyl(g, silver, 0.68, 0.68, 0.1, SX, 0.05, SZ, 48); cyl(g, silver, 0.3, 0.3, 0.14, SX, 0.77, SZ, 32);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; cyl(g, DARK(), 0.04, 0.04, 0.02, SX + Math.cos(a) * 0.6, 0.11, SZ + Math.sin(a) * 0.6, 10); hole(g, 0.05, SX + Math.cos(a) * 0.42, 0.701, SZ + Math.sin(a) * 0.42); }
  return g;
}

function powderCoated() {
  const g = new THREE.Group(); const coat = new THREE.MeshStandardMaterial({ color: 0x1d4a8f, roughness: 0.62, metalness: 0.05 }); const dark = DARK();
  box(g, coat, 2.6, 1.05, 1.7, 0, 0.6, 0); box(g, coat, 2.72, 0.09, 1.82, 0, 1.17, 0);
  for (const x of [-1.2, 1.2]) for (const z of [-0.76, 0.76]) { screw(g, STEEL(), 0.055, x, 1.215, z); cyl(g, dark, 0.12, 0.14, 0.08, x * 0.9, 0.04, z * 0.85, 16); }
  // front panel openings: connector, round ports, indicator windows
  const f = 0.853;
  box(g, dark, 0.62, 0.26, 0.01, -0.75, 0.6, f); for (const x of [0.05, 0.45]) { const h = hole(g, 0.13, x, 0.62, f + 0.002, 'z'); cyl(g, STEEL(), 0.16, 0.16, 0.03, x, 0.62, f, 24).rotation.x = Math.PI / 2; h.position.z += 0.016; }
  for (let i = 0; i < 3; i++) box(g, new THREE.MeshBasicMaterial({ color: [0x39d98a, 0xe2b100, 0x01b8dd][i] }), 0.08, 0.08, 0.01, 0.85 + i * 0.15, 0.82, f);
  // cooling slots on the side
  for (let i = 0; i < 8; i++) box(g, dark, 0.01, 0.42, 0.06, 1.302, 0.62, -0.5 + i * 0.14);
  return g;
}

function printedPanel() {
  const g = new THREE.Group(); const w = 3.2; const h = 1.35;
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * (h / w)); const x = c.getContext('2d');
  x.fillStyle = '#1a1d22'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = x.fillStyle = '#eef1f4'; x.lineWidth = 3;
  x.strokeRect(26, 26, c.width - 52, c.height - 52); x.font = '500 26px monospace'; x.textAlign = 'center';
  for (let i = 0; i < 4; i++) { const px = 170 + i * 150; x.beginPath(); x.arc(px, 190, 52, 0, Math.PI * 2); x.stroke(); x.fillText(`CH ${i + 1}`, px, 290); for (let k = 0; k < 11; k++) { const a = Math.PI * (0.75 + k * 0.15); x.beginPath(); x.moveTo(px + Math.cos(a) * 60, 190 + Math.sin(a) * 60); x.lineTo(px + Math.cos(a) * 70, 190 + Math.sin(a) * 70); x.stroke(); } }
  x.textAlign = 'left'; x.fillText('POWER', 760, 130); x.fillText('STATUS', 760, 200); x.fillText('ALARM', 760, 270);
  x.fillRect(90, 340, 560, 3); for (let i = 0; i <= 20; i++) x.fillRect(90 + i * 28, 340, 3, i % 5 ? 12 : 24);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  mesh(g, new THREE.BoxGeometry(w, h, 0.07), new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.45, metalness: 0.6 }), 0, h / 2, 0);
  const face = mesh(g, new THREE.PlaneGeometry(w - 0.02, h - 0.02), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.3 }), 0, h / 2, 0.037); face.castShadow = false;
  const sx = (px) => (px / 1024 - 0.5) * w; const sy = (py) => h - (py / c.height) * h;
  for (let i = 0; i < 4; i++) { const k = cyl(g, STEEL(), 0.11, 0.13, 0.16, sx(170 + i * 150), sy(190), 0.12, 28); k.rotation.x = Math.PI / 2; }
  [0x39d98a, 0x01b8dd, 0xc0392b].forEach((col, i) => { const l = cyl(g, new THREE.MeshBasicMaterial({ color: col }), 0.035, 0.035, 0.03, sx(725), sy(122 + i * 70), 0.05, 14); l.rotation.x = Math.PI / 2; });
  for (const px of [-w / 2 + 0.1, w / 2 - 0.1]) for (const py of [0.1, h - 0.1]) { const s = cyl(g, STEEL(), 0.045, 0.045, 0.02, px, py, 0.045, 6); s.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) { const hd = mesh(g, new THREE.TorusGeometry(0.3, 0.035, 10, 24, Math.PI), STEEL(), s * (w / 2 - 0.22), h / 2, 0.035); hd.rotation.set(0, Math.PI / 2, Math.PI / 2); }
  // leaned back on a stand so the printed face shows from the front and from above
  g.rotation.x = -0.95;
  const out = new THREE.Group(); out.add(g);
  for (const px of [-1.0, 1.0]) { const leg = box(out, DARK(), 0.07, 0.07, 0.95, px, 0.42, -0.72); leg.rotation.x = 0.75; }
  return out;
}

const BUILD = [brackets, enclosure, heatSink, plated, powderCoated, printedPanel];

// Real parts: meshes converted from the customer STEP files (assets/models/*.bin).
// Layout of a file: vertex count, index count, box min and max (32 bytes), then
// uint16 positions inside the box, int8 normals and uint32 indices.
const MAT = { aluminium: () => metal(0xd9dde3, 0.36), brass: () => metal(0xc8a24c, 0.3) };
async function loadPart(url, mat) {
  const buf = await (await fetch(url)).arrayBuffer(); const dv = new DataView(buf);
  const nv = dv.getUint32(0, true); const ni = dv.getUint32(4, true);
  const min = [0, 1, 2].map((k) => dv.getFloat32(8 + k * 4, true)); const max = [0, 1, 2].map((k) => dv.getFloat32(20 + k * 4, true));
  const pl = nv * 6 + ((nv * 6) % 4); const nl = nv * 3 + ((4 - ((nv * 3) % 4)) % 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Uint16Array(buf, 32, nv * 3), 3, true));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, 32 + pl, nv * 3), 3, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, 32 + pl + nl, ni), 1));
  const size = max.map((v, k) => v - min[k]);
  const m = new THREE.Mesh(g, MAT[mat]()); m.scale.set(size[0], size[1], size[2]); m.position.set(-size[0] / 2, -size[1] / 2, -size[2] / 2); m.castShadow = true;
  // lay the part on its largest face, longest side across, then lean it towards the viewer
  const flat = new THREE.Group(); flat.add(m);
  const thin = size.indexOf(Math.min(...size));
  if (thin === 0) flat.rotation.z = Math.PI / 2; else if (thin === 2) flat.rotation.x = -Math.PI / 2;
  const turn = new THREE.Group(); turn.add(flat);
  const rest = [0, 1, 2].filter((k) => k !== thin); const longAxis = size[rest[0]] >= size[rest[1]] ? rest[0] : rest[1];
  if ((thin === 1 && longAxis === 2) || (thin === 0 && longAxis === 2) || (thin === 2 && longAxis === 1)) turn.rotation.y = Math.PI / 2;
  const lean = new THREE.Group(); lean.add(turn); lean.rotation.x = 0.5;
  return lean;
}

export function start(canvas, host) {
  // data-cad: "group:file file ...;group:..." - a file name starts with its material; @heat-sink is the model drawn in code
  const cad = host.dataset.cad ? host.dataset.cad.split(';').flatMap((e) => { const [grp, list] = e.split(':'); return list.split(' ').map((f) => (f[0] === '@' ? { grp, build: heatSink } : { grp, mat: f.split('-')[0], url: `${host.dataset.models}${f}.bin` })); }) : null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60); camera.position.set(0, 3.3, 10.5); camera.lookAt(0, 0.35, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9bcb6, 0.45));
  const key = new THREE.DirectionalLight(0xfffaf0, 2.3); key.position.set(-4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(5, 5, -7); scene.add(key, rim);
  const FLOOR = -0.9;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 })); ground.rotation.x = -Math.PI / 2; ground.position.y = FLOOR; ground.receiveShadow = true; scene.add(ground);
  const pivot = new THREE.Group(); scene.add(pivot);

  // each family is built the first time it is shown, centred and scaled to the same footprint
  const made = [];
  const place = (i, inner) => {
    {
      const wrap = new THREE.Group(); wrap.add(inner);
      const b = new THREE.Box3().setFromObject(inner); const size = b.getSize(new THREE.Vector3()); const c = b.getCenter(new THREE.Vector3());
      const k = Math.min(4.3 / Math.hypot(size.x, size.z), 2.7 / size.y);
      inner.position.set(-c.x, -b.min.y, -c.z); wrap.scale.setScalar(k); wrap.position.y = FLOOR; wrap.userData.k = k; wrap.visible = false;
      wrap.traverse((o) => { if (o.isMesh && o.castShadow !== false) o.receiveShadow = true; });
      pivot.add(wrap); made[i] = wrap;
    }
  };
  // a real part is fetched the first time it is wanted; until it arrives there is nothing to show
  const get = (i) => {
    if (!made[i]) { if (cad && cad[i].build) place(i, cad[i].build()); else if (cad) { made[i] = 'wait'; loadPart(cad[i].url, cad[i].mat).then((o) => place(i, o)).catch(() => { made[i] = null; }); } else place(i, BUILD[i]()); }
    return made[i] && made[i] !== 'wait' ? made[i] : null;
  };
  let cur = 0; let shown = 0; let fade = 1;
  let drag = null; let idle = 9;
  // free rotation: drags turn the part about the screen axes, so it can be viewed from every side
  const AX = new THREE.Vector3(1, 0, 0); const AY = new THREE.Vector3(0, 1, 0); const qd = new THREE.Quaternion();
  const turn = (axis, a) => { qd.setFromAxisAngle(axis, a); pivot.quaternion.premultiply(qd); };
  const home = () => { pivot.quaternion.setFromAxisAngle(AY, -0.6); }; home();
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; turn(AY, (e.clientX - drag.x) * 0.01); turn(AX, (e.clientY - drag.y) * 0.01); drag = { x: e.clientX, y: e.clientY }; idle = 0; });
  const end = () => { drag = null; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  host.addEventListener('tabchange', (e) => { cur = e.detail; home(); idle = 9; });
  cur = Math.max(0, [...host.querySelectorAll('[data-tab]')].findIndex((t) => t.getAttribute('aria-selected') === 'true')); shown = cur;
  if (cad) {
    // arrows step through every part; the category buttons jump to the first part of that category
    const mats = [...host.querySelectorAll('[data-grp]')]; const count = host.querySelector('[data-count]'); const two = (n) => String(n).padStart(2, '0');
    const go = (i) => { cur = (i + cad.length) % cad.length; home(); idle = 9; mats.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.grp === cad[cur].grp))); if (count) count.textContent = `${two(cur + 1)} / ${two(cad.length)}`; get((cur + 1) % cad.length); };
    mats.forEach((b) => b.addEventListener('click', () => go(cad.findIndex((c) => c.grp === b.dataset.grp))));
    host.querySelector('[data-prev]')?.addEventListener('click', () => go(cur - 1)); host.querySelector('[data-next]')?.addEventListener('click', () => go(cur + 1));
    cur = 0; shown = 0; go(0);
  }

  const fit = () => { const r = canvas.parentElement.getBoundingClientRect(); const w = Math.max(1, r.width); const h = Math.max(1, r.height); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = w / h < 1 ? 14.5 : 10.5; camera.updateProjectionMatrix(); };
  new ResizeObserver(fit).observe(canvas.parentElement); fit();
  let seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(canvas);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!seen || document.hidden) return;
    // the outgoing model shrinks away, then the new one grows in
    if (shown !== cur) { fade -= dt * 5; if (fade <= 0) { const o = get(shown); if (o) o.visible = false; shown = cur; fade = 0; } } else if (get(shown)) fade = Math.min(1, fade + dt * 4);
    const m = get(shown); if (!m) { renderer.render(scene, camera); return; } m.visible = true; const e = fade * fade * (3 - 2 * fade); m.scale.setScalar(m.userData.k * (0.82 + 0.18 * e));
    idle += dt; if (!drag && idle > 1.5 && !still) turn(AY, dt * 0.3);
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
}
