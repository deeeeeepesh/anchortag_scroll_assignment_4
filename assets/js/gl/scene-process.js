// Manufacturing page: every process has its own work station, modelled on the
// real equipment, and the page scroll drives the work: scroll forward and the
// saw cuts, the end mill roughs the pockets, the drill makes the screw holes,
// the press brake bends the sheet. Scroll back and it runs in reverse.
// Stations are built the first time they are needed.

import * as THREE from 'three';
import { damp, smooth, lerp, metal, paint, box, cyl, mesh, particles, MACHINE_GREY } from './core.js';
import { buildPart, L, W, H, TOP, CAV_X, CAV_Z, SCREW_X, SCREW_Z, POCKET } from './part.js';

const S = (x, y, s, yaw) => ({ x, y, s, yaw });
// where the active station sits: always on the right, beside the text panel
const DESK = {
  intro: S(-2.15, -1.5, 0.67, -0.5),
  raw:   S(-2.15, -1.7, 0.713, -0.55),
  mill:  S(-2.15, -1.7, 0.44, -0.6),
  drill: S(-2.15, -1.7, 0.44, -0.6),
  vibro: S(-2.35, -1.5, 0.86, -0.4),
  bend:  S(-2.15, -1.9, 0.842, -0.42),
  treat: S(-2.15, -1.9, 0.67, 0.5),
  coat:  S(-2.15, -1.7, 0.594, -0.3),
  mark:  S(-2.15, -1.7, 0.756, -0.45),
  rest:  S(-2.15, -1.2, 0.756, -0.5),
  cta:   S(-2.15, -1.2, 0.756, -0.5),
};
const MOB = Object.fromEntries(Object.entries(DESK).map(([k, v]) => [k, { ...v, x: 0, y: 1.0, s: v.s * 0.52 }]));
for (const [k, y, f] of [['bend', 0.55, 0.9], ['treat', 0.45, 0.88], ['mark', 0.6, 0.9], ['coat', 0.85, 1], ['vibro', 0.9, 0.8]]) { MOB[k].y = y; MOB[k].s *= f; }
MOB.mill.y = MOB.drill.y = 0.8; MOB.mill.s = MOB.drill.s = 0.25;   // the enclosed machining centre is the widest station

const F = (hex, m, r) => ({ c: new THREE.Color(hex), m, r });
const ALU = F(0xdde1e6, 1, 0.38);
const TREATS = [
  ['Conversion coating', F(0xd7cc8c, 0.9, 0.42), null],
  ['Powder coat painting', F(0x1b55d6, 0.0, 0.5), 0x2a62e0],
  ['Bead blasting', F(0xc0c5ca, 1, 0.8), 0xe8eaec],
  ['Hair brush finish', F(0xdde2e8, 1, 0.3), null],
];
const COATS = [
  ['Gold', F(0xf3c56b, 1, 0.18), 0xc8a63c],
  ['Silver', F(0xf6f6f2, 1, 0.1), 0xb9c4cc],
  ['Tri-metal', F(0xcfd0cb, 1, 0.24), 0xa9b3ae],
  ['Nickel', F(0xcbbfa6, 1, 0.2), 0x7fae8c],
  ['Anodizing', F(0x16191e, 0.75, 0.42), 0x8a94c0],
];
const BLACK = COATS[4][1];
const BOTTOM = 0.63;
const QZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
const UP = new THREE.Vector3(0, 1, 0);

/* ---------- fittings shared by the stations ---------- */
const RED = () => paint(0xc0392b, 0.4);
function screen(lines, accent = '#39d98a') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#0d1a22'; g.fillRect(0, 0, 256, 200); g.fillStyle = accent; g.font = 'bold 22px monospace';
  lines.forEach((t, i) => g.fillText(t, 14, 36 + i * 34)); g.fillStyle = '#ffa23a'; g.fillRect(14, 172, 150, 9);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
}
// operator panel: screen, key rows and an emergency stop; on a floor post when post > 0
function pendant(parent, x, y, z, yaw, lines, post = 0, k = 1) {
  const grey = paint(MACHINE_GREY, 0.5); const dark = metal(0x23272d, 0.45);
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = yaw; p.scale.setScalar(k); parent.add(p);
  box(p, grey, 0.8, 1.15, 0.16, 0, 0, 0);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), screen(lines)); sc.position.set(0, 0.24, 0.082); p.add(sc);
  for (let i = 0; i < 10; i++) box(p, dark, 0.09, 0.06, 0.02, -0.26 + (i % 5) * 0.105, -0.14 - Math.floor(i / 5) * 0.11, 0.085);
  const stop = cyl(p, RED(), 0.06, 0.06, 0.05, 0.28, -0.4, 0.1, 16); stop.rotation.x = Math.PI / 2;
  if (post) { cyl(p, dark, 0.05, 0.05, post, 0, -0.55 - post / 2, -0.03, 12); cyl(p, dark, 0.26, 0.3, 0.06, 0, -0.55 - post + 0.03, -0.03, 20); }
  return p;
}
// stack light: green running lamp over an amber one
function tower(parent, x, y, z) {
  cyl(parent, metal(0x23272d, 0.45), 0.03, 0.03, 0.4, x, y + 0.2, z, 10);
  cyl(parent, new THREE.MeshBasicMaterial({ color: 0x6b5a18 }), 0.075, 0.075, 0.14, x, y + 0.47, z, 16);
  cyl(parent, new THREE.MeshBasicMaterial({ color: 0x39d98a }), 0.075, 0.075, 0.14, x, y + 0.62, z, 16);
}
// levelling feet under a machine base
function feet(parent, pts) { const m = metal(0x23272d, 0.45); for (const [x, z] of pts) cyl(parent, m, 0.14, 0.17, 0.08, x, 0.04, z, 16); }
// segmented coolant hose from a to b, sagging slightly
function hose(parent, a, b, n = 8, color = 0x2a62e0, r = 0.045) {
  const m = paint(color, 0.5);
  for (let i = 0; i <= n; i++) { const k = i / n; mesh(parent, new THREE.SphereGeometry(r, 10, 8), m, lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 0.12, lerp(a[2], b[2], k)); }
}

/* ---------- machine-building parts: glazing, fasteners, motors, pipework ---------- */
const GLASS = () => new THREE.MeshPhysicalMaterial({ color: 0xbcd3db, transparent: true, opacity: 0.15, roughness: 0.05, depthWrite: false });
function pane(parent, w, h, d, x, y, z) { const m = mesh(parent, new THREE.BoxGeometry(w, h, d), GLASS(), x, y, z); m.castShadow = false; return m; }
// framed, glazed panel standing in the XY plane; yaw turns it into a side wall
function glazed(parent, mat, w, h, x, y, z, yaw = 0, t = 0.08) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = yaw; parent.add(f);
  box(f, mat, w, t, t, 0, h / 2 - t / 2, 0); box(f, mat, w, t, t, 0, -h / 2 + t / 2, 0); box(f, mat, t, h, t, -w / 2 + t / 2, 0, 0); box(f, mat, t, h, t, w / 2 - t / 2, 0, 0);
  pane(f, w - t, h - t, 0.02, 0, 0, 0); return f;
}
function bolts(parent, mat, pts, axis = 'y', r = 0.03) {
  for (const [x, y, z] of pts) { const b = cyl(parent, mat, r, r, 0.035, x, y, z, 6); if (axis === 'z') b.rotation.x = Math.PI / 2; if (axis === 'x') b.rotation.z = Math.PI / 2; b.castShadow = false; }
}
// finned electric motor with shaft, fan cowl and terminal box
function motor(parent, r, len, x, y, z, axis = 'y') {
  const m = new THREE.Group(); m.position.set(x, y, z); if (axis === 'x') m.rotation.z = Math.PI / 2; if (axis === 'z') m.rotation.x = Math.PI / 2; parent.add(m);
  const d = metal(0x2b3037, 0.5);
  cyl(m, d, r, r, len, 0, 0, 0, 24); for (let i = 0; i < 7; i++) cyl(m, d, r * 1.12, r * 1.12, len * 0.035, 0, -len * 0.32 + i * len * 0.107, 0, 24);
  cyl(m, metal(0xb4bcc5, 0.3), r * 0.3, r * 0.3, len * 0.16, 0, len * 0.56, 0, 14); cyl(m, d, r * 1.05, r * 0.85, len * 0.14, 0, -len * 0.57, 0, 24); box(m, d, r * 0.9, len * 0.3, r * 0.7, r * 1.05, 0, 0);
  return m;
}
function chain(parent, a, b, n, sx, sy, sz) { const m = metal(0x1c1f24, 0.6, 0.3); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; box(parent, m, sx, sy, sz, lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); } }
function louvres(parent, mat, w, h, n, x, y, z, axis = 'z') { for (let i = 0; i < n; i++) { const yy = y - h / 2 + ((i + 0.5) * h) / n; if (axis === 'z') box(parent, mat, w, 0.025, 0.025, x, yy, z); else box(parent, mat, 0.025, 0.025, w, x, yy, z); } }
function handwheel(parent, r, x, y, z, axis = 'z') {
  const h = new THREE.Group(); h.position.set(x, y, z); if (axis === 'x') h.rotation.y = Math.PI / 2; if (axis === 'y') h.rotation.x = Math.PI / 2; parent.add(h);
  const d = metal(0x23272d, 0.45); const st = metal(0xb4bcc5, 0.3);
  mesh(h, new THREE.TorusGeometry(r, r * 0.12, 8, 28), d); for (let i = 0; i < 3; i++) box(h, st, r * 2, r * 0.1, r * 0.1).rotation.z = (i * Math.PI) / 3;
  cyl(h, st, r * 0.22, r * 0.22, r * 0.4, 0, 0, 0, 14).rotation.x = Math.PI / 2; cyl(h, d, r * 0.1, r * 0.1, r * 0.6, r * 0.95, 0, r * 0.3, 10).rotation.x = Math.PI / 2;
  return h;
}
function gauge(parent, r, x, y, z, axis = 'z') {
  const g = new THREE.Group(); g.position.set(x, y, z); if (axis === 'x') g.rotation.y = Math.PI / 2; parent.add(g);
  cyl(g, metal(0x23272d, 0.45), r, r, 0.05, 0, 0, 0, 20).rotation.x = Math.PI / 2; cyl(g, paint(0xf2f2ee, 0.6), r * 0.85, r * 0.85, 0.054, 0, 0, 0, 20).rotation.x = Math.PI / 2;
  const n = mesh(g, new THREE.BoxGeometry(r * 0.08, r * 0.7, 0.01), new THREE.MeshBasicMaterial({ color: 0xc0392b }), r * 0.18, r * 0.2, 0.03); n.rotation.z = -0.6; n.castShadow = false;
}
let HZ;
function stripe(parent, w, h, d, x, y, z) {
  if (!HZ) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#e2b100'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#17191c';
    for (let i = -1; i < 17; i++) { g.beginPath(); g.moveTo(i * 16, 32); g.lineTo(i * 16 + 8, 32); g.lineTo(i * 16 + 24, 0); g.lineTo(i * 16 + 16, 0); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; HZ = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  }
  const m = mesh(parent, new THREE.BoxGeometry(w, h, d), HZ, x, y, z); m.castShadow = false; return m;
}
function pipe(parent, mat, pts, r = 0.03) { return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.25), pts.length * 8, r, 8), mat); }
function spring(parent, mat, r, h, x, y, z, turns = 5) {
  const pts = []; const n = turns * 12; for (let i = 0; i <= n; i++) { const a = (i / 12) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, (i / n) * h - h / 2, Math.sin(a) * r)); }
  return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r * 0.24, 6), mat, x, y, z);
}
const LAMP = () => new THREE.MeshBasicMaterial({ color: 0xffffff });

/* ---------- OP 10: bar rack ---------- */
function buildRaw() {
  const g = new THREE.Group();
  const rack = paint(0x1d4f91, 0.5); const alu = metal(0xc9ced4, 0.36); const brass = metal(0xd8b064, 0.28); const copper = metal(0xd98a5f, 0.26);
  const len = 3.6;
  for (const x of [-1.25, 1.25]) {
    box(g, rack, 0.14, 3.1, 0.14, x, 1.55, -0.55);
    box(g, rack, 0.14, 0.1, 1.5, x, 0.05, 0);
    for (const y of [0.7, 1.55, 2.4]) { box(g, rack, 0.1, 0.09, 1.15, x, y, 0.02); box(g, rack, 0.1, 0.16, 0.06, x, y + 0.1, 0.57); }
  }
  // level 1: extruded aluminium heat-sink profile + rolled flat
  const s = new THREE.Shape();
  s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.3, 0.07);
  for (let i = 0; i < 6; i++) { const x = 0.3 - i * (0.6 / 5.5); s.lineTo(x, 0.07); s.lineTo(x, 0.34); s.lineTo(x - 0.035, 0.34); s.lineTo(x - 0.035, 0.07); }
  s.lineTo(-0.3, 0.07); s.lineTo(-0.3, 0);
  const ext = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); ext.translate(0, 0, -len / 2); ext.rotateY(Math.PI / 2);
  mesh(g, ext, alu, 0, 0.745, 0.18); mesh(g, ext, alu, 0.1, 0.745, -0.3).rotation.y = Math.PI;
  box(g, alu, len, 0.1, 0.55, -0.1, 1.09, 0.2);
  // level 2: brass hex and rectangular bar
  for (const [z, x] of [[-0.3, 0.1], [0.02, -0.1], [0.34, 0.05]]) cyl(g, brass, 0.15, 0.15, len, x, 1.75, z, 6).rotation.z = Math.PI / 2;
  // level 3: copper round bar
  for (const [z, x] of [[-0.28, 0], [0.0, 0.15], [0.28, -0.1]]) cyl(g, copper, 0.13, 0.13, len, x, 2.575, z, 32).rotation.z = Math.PI / 2;
  // cross braces, colour-coded stock tags and a floor plate
  box(g, rack, 2.5, 0.1, 0.1, 0, 3.0, -0.55); box(g, rack, 2.5, 0.1, 0.1, 0, 0.35, -0.55);
  const brace = box(g, rack, 3.5, 0.07, 0.05, 0, 1.7, -0.6); brace.rotation.z = 0.86;
  [[0.7, 0xdfe3e8], [1.55, 0xd8b064], [2.4, 0xd98a5f]].forEach(([y, c]) => box(g, paint(c, 0.5), 0.12, 0.18, 0.02, 1.25, y - 0.2, 0.63));
  // anchor plates, bundle straps, arm end caps and stock cards
  const dkR = metal(0x23272d, 0.5); const stR = metal(0xb4bcc5, 0.3);
  for (const x of [-1.25, 1.25]) { box(g, dkR, 0.4, 0.03, 0.4, x, 0.015, -0.55); bolts(g, stR, [[x - 0.14, 0.04, -0.69], [x + 0.14, 0.04, -0.69], [x - 0.14, 0.04, -0.41], [x + 0.14, 0.04, -0.41]]);
    for (const y of [0.7, 1.55, 2.4]) { box(g, RED(), 0.12, 0.05, 0.08, x, y + 0.2, 0.57); const gus = box(g, rack, 0.08, 0.5, 0.07, x, y - 0.2, -0.32); gus.rotation.x = -0.8; } }
  for (const x of [-0.85, 0.85]) { box(g, dkR, 0.05, 0.36, 1.0, x, 1.75, 0.02); box(g, dkR, 0.05, 0.32, 0.88, x, 2.575, 0); box(g, dkR, 0.05, 0.14, 0.6, x - 0.1, 1.09, 0.2); }
  for (const y of [1.75, 2.575]) { box(g, paint(0xf2f2ee, 0.7), 0.02, 0.2, 0.14, 1.86, y - 0.05, 0.3); }
  return g;
}

/* ---------- OP 20: vertical machining centre ---------- */
function buildMachine() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const iron = metal(0x6a7077, 0.55, 0.7); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25);
  const viseBlue = paint(0x2c4f7a, 0.45);
  box(g, grey, 3.2, 0.9, 2.6, 0, 0.45, -0.2);                       // base
  box(g, grey, 1.7, 4.4, 1.0, 0, 2.2, -2.0);                        // column
  box(g, dark, 0.5, 3.0, 0.06, 0, 2.9, -1.48);                      // Z way cover
  // table assembly: moves in X and Z under the spindle, as on a real VMC
  const table = new THREE.Group(); g.add(table);
  box(table, iron, 3.7, 0.3, 2.3, 0, 1.05, 0);
  for (const z of [-0.95, -0.55, 0.55, 0.95]) box(table, dark, 3.7, 0.02, 0.07, 0, 1.205, z);   // T-slots
  box(table, viseBlue, 1.7, 0.22, 2.9, 0, 1.31, 0);                 // vise bed
  box(table, viseBlue, 1.9, 0.62, 0.32, 0, 1.73, -W / 2 - 0.16);    // fixed jaw
  box(table, viseBlue, 1.9, 0.62, 0.32, 0, 1.73, W / 2 + 0.16);     // moving jaw
  box(table, steel, 1.9, 0.5, 0.03, 0, 1.73, -W / 2 - 0.005); box(table, steel, 1.9, 0.5, 0.03, 0, 1.73, W / 2 + 0.005);   // hardened jaw plates
  cyl(table, steel, 0.07, 0.07, 0.3, 0, 1.6, W / 2 + 0.45, 16).rotation.x = Math.PI / 2; cyl(table, dark, 0.1, 0.1, 0.1, 0, 1.6, W / 2 + 0.62, 6).rotation.x = Math.PI / 2;        // vise screw
  // spindle head: moves in Y only
  const head = new THREE.Group(); g.add(head);
  box(head, grey, 1.25, 1.5, 1.9, 0, 2.1, -0.75);
  cyl(head, dark, 0.4, 0.4, 0.55, 0, 1.2, 0);
  cyl(head, steel, 0.3, 0.17, 0.4, 0, 0.75, 0);                     // taper tool holder
  cyl(head, dark, 0.19, 0.16, 0.2, 0, 0.47, 0);                     // collet nut
  const cutter = cyl(head, steel, 0.075, 0.075, 0.66, 0, 0.05, 0, 6);
  // coolant line and nozzle
  const nozzle = cyl(head, dark, 0.035, 0.02, 0.5, 0.42, 0.75, 0.2, 10); nozzle.rotation.z = -0.55; nozzle.rotation.x = 0.25;
  const coolant = mesh(head, new THREE.CylinderGeometry(0.014, 0.02, 1, 8), new THREE.MeshStandardMaterial({ color: 0xcfeaf2, transparent: true, opacity: 0.75, roughness: 0.1 }), 0, 0, 0);
  coolant.castShadow = false;
  const from = new THREE.Vector3(0.3, 0.53, 0.13); const to = new THREE.Vector3(0.02, -0.26, 0);
  coolant.position.copy(from).add(to).multiplyScalar(0.5); coolant.scale.y = from.distanceTo(to);
  coolant.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
  // --- fittings: way-cover bellows, tool changer, spindle motor, electrical cabinet, operator panel
  for (let i = 0; i < 12; i++) box(g, dark, 0.58, 0.035, 0.09, 0, 1.55 + i * 0.235, -1.47);
  box(g, viseBlue, 1.72, 0.14, 0.03, 0, 4.2, -1.49);
  const atc = new THREE.Group(); atc.position.set(-1.45, 3.55, -1.75); g.add(atc);
  cyl(atc, grey, 0.72, 0.72, 0.16, 0, 0.3, 0, 32); cyl(atc, dark, 0.2, 0.2, 0.3, 0, 0.42, 0, 20); box(atc, grey, 0.9, 0.2, 0.5, 0.6, 0.3, 0);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; cyl(atc, steel, 0.11, 0.07, 0.26, Math.cos(a) * 0.56, 0.1, Math.sin(a) * 0.56, 14); cyl(atc, i % 3 ? steel : dark, 0.035, 0.035, 0.3, Math.cos(a) * 0.56, -0.16, Math.sin(a) * 0.56, 8); }
  cyl(head, dark, 0.34, 0.34, 0.62, 0, 3.16, -0.85, 24); cyl(head, grey, 0.2, 0.2, 0.14, 0, 3.54, -0.85, 20);
  box(head, dark, 1.27, 0.06, 1.92, 0, 2.5, -0.75);
  hose(head, [-0.5, 1.5, 0.22], [-0.2, 0.62, 0.16], 7);
  box(g, grey, 1.5, 3.4, 0.6, 0, 1.7, -2.85);
  for (let i = 0; i < 5; i++) box(g, dark, 0.9, 0.03, 0.02, 0, 0.5 + i * 0.1, -3.16);
  box(g, dark, 3.3, 0.1, 2.7, 0, 0.05, -0.2);
  // --- enclosure: chip pan, glazed side walls, sliding front doors (open), work lights
  const EX = 3.5; const EZ0 = -1.5; const EZ1 = 2.6; const EC = (EZ0 + EZ1) / 2; const ED = EZ1 - EZ0;
  box(g, grey, EX * 2 + 0.1, 0.7, ED + 0.1, 0, 0.35, EC); box(g, dark, EX * 2 + 0.16, 0.12, ED + 0.16, 0, 0.06, EC); box(g, dark, EX * 2 - 0.3, 0.02, ED - 0.3, 0, 0.705, EC);
  box(g, grey, EX - 0.85, 3.2, 0.08, (EX + 0.85) / 2, 2.3, EZ0); box(g, grey, EX - 0.85, 2.3, 0.08, -(EX + 0.85) / 2, 1.85, EZ0);
  for (const sd of [-1, 1]) {
    box(g, grey, 0.08, 0.9, ED, sd * EX, 1.15, EC); glazed(g, grey, ED, 2.3, sd * EX, 2.75, EC, Math.PI / 2, 0.1);
    box(g, grey, 0.14, 3.2, 0.14, sd * EX, 2.3, EZ1); box(g, grey, 0.14, 3.2, 0.14, sd * EX, 2.3, EZ0);
    glazed(g, grey, 1.65, 2.2, sd * 2.62, 2.46, EZ1 + 0.08, 0, 0.11); box(g, steel, 0.05, 0.7, 0.05, sd * 1.92, 2.3, EZ1 + 0.17);
    for (const y of [2.0, 2.6]) cyl(g, steel, 0.025, 0.025, 0.1, sd * 1.92, y, EZ1 + 0.13, 8).rotation.x = Math.PI / 2;
    const wl = mesh(g, new THREE.BoxGeometry(0.04, 0.05, 2.6), LAMP(), sd * (EX - 0.12), 3.72, EC); wl.castShadow = false;
    bolts(g, steel, [0.9, 1.7, 2.5, 3.3].map((x) => [sd * x, 1.0, EZ1 + 0.05]), 'z');
  }
  box(g, grey, EX * 2, 0.6, 0.08, 0, 1.0, EZ1); box(g, grey, EX * 2, 0.3, 0.12, 0, 3.75, EZ1); box(g, dark, EX * 2, 0.05, 0.13, 0, 3.6, EZ1);
  box(g, steel, EX * 2, 0.04, 0.05, 0, 1.33, EZ1 + 0.07); box(g, steel, EX * 2, 0.04, 0.05, 0, 3.57, EZ1 + 0.09);
  stripe(g, EX * 2, 0.08, 0.02, 0, 0.76, EZ1 + 0.05);
  // --- chip conveyor with collection bin, coolant tank and pump
  const conv = box(g, grey, 1.5, 0.28, 0.7, -4.05, 1.0, 1.5); conv.rotation.z = -0.65; const hoodC = box(g, dark, 0.5, 0.36, 0.76, -4.62, 1.5, 1.5); hoodC.rotation.z = -0.65;
  motor(g, 0.13, 0.4, -4.55, 1.55, 1.0, 'z');
  for (const [w, h, d, x, y, z] of [[0.9, 0.06, 0.8, -4.95, 0.13, 1.5], [0.9, 0.6, 0.05, -4.95, 0.4, 1.12], [0.9, 0.6, 0.05, -4.95, 0.4, 1.88], [0.05, 0.6, 0.8, -5.38, 0.4, 1.5], [0.05, 0.6, 0.8, -4.52, 0.4, 1.5]]) box(g, viseBlue, w, h, d, x, y, z);
  for (const [x, z] of [[-5.3, 1.2], [-4.6, 1.2], [-5.3, 1.8], [-4.6, 1.8]]) cyl(g, dark, 0.07, 0.07, 0.05, x, 0.07, z, 12).rotation.x = Math.PI / 2;
  box(g, grey, 1.9, 0.6, 1.1, 2.45, 0.3, -2.15); box(g, dark, 1.94, 0.04, 1.14, 2.45, 0.62, -2.15); motor(g, 0.15, 0.5, 2.9, 0.95, -2.15);
  pipe(g, paint(0x2a62e0, 0.5), [[2.9, 1.25, -2.15], [2.6, 2.4, -1.9], [1.3, 3.5, -1.75], [0.72, 3.95, -1.35]], 0.04);
  gauge(g, 0.1, 1.9, 0.95, -1.6);
  // --- column: guide rails, cable carrier; cabinet door furniture
  for (const x of [-0.45, 0.45]) { box(g, steel, 0.09, 3.0, 0.05, x, 2.9, -1.46); }
  chain(g, [0.76, 2.5, -1.4], [0.76, 4.35, -1.4], 15, 0.18, 0.1, 0.09);
  box(g, dark, 0.012, 3.2, 0.02, 0, 1.75, -3.155); box(g, steel, 0.04, 0.4, 0.04, 0.12, 1.9, -3.17);
  const sw = cyl(g, RED(), 0.09, 0.09, 0.05, -0.4, 2.6, -3.16, 16); sw.rotation.x = Math.PI / 2; box(g, paint(0xe2b100, 0.5), 0.3, 0.3, 0.02, -0.4, 2.6, -3.155);
  // --- spindle head: nose ring, tool flange, cover vents, work lamp, second coolant nozzle
  cyl(head, steel, 0.43, 0.43, 0.05, 0, 0.94, 0); cyl(head, steel, 0.25, 0.25, 0.045, 0, 0.58, 0); box(head, dark, 0.08, 0.07, 0.1, 0.24, 0.6, 0); box(head, dark, 0.08, 0.07, 0.1, -0.24, 0.6, 0);
  louvres(head, dark, 0.8, 0.45, 6, 0, 2.45, 0.205); bolts(head, steel, [[-0.55, 1.45, 0.2], [0.55, 1.45, 0.2], [-0.55, 2.75, 0.2], [0.55, 2.75, 0.2]], 'z');
  const lampH = cyl(head, LAMP(), 0.08, 0.08, 0.03, -0.45, 1.34, 0.0, 14); lampH.castShadow = false;
  const nz2 = cyl(head, dark, 0.035, 0.02, 0.5, -0.42, 0.75, 0.2, 10); nz2.rotation.z = 0.55; nz2.rotation.x = 0.25;
  // --- vise: jaw bolts, parallels handle; table end caps
  bolts(table, steel, [-0.7, -0.25, 0.25, 0.7].flatMap((x) => [[x, 2.045, -W / 2 - 0.16], [x, 2.045, W / 2 + 0.16]]));
  for (const x of [-1.86, 1.86]) box(table, dark, 0.04, 0.26, 2.2, x, 1.05, 0);
  feet(g, [[-3.3, -1.3], [3.3, -1.3], [-3.3, 2.4], [3.3, 2.4], [0, -1.3], [0, 2.4]]);
  box(g, dark, 0.6, 0.07, 0.07, EX + 0.3, 2.85, EZ1 + 0.12);
  pendant(g, EX + 0.58, 2.38, EZ1 + 0.22, -0.5, ['X  -124.500', 'Y    62.250', 'Z   -18.000', 'S12000 F1800']);
  tower(g, EX - 0.3, 3.9, EZ0);
  return { g, table, head, cutter, coolant, seatY: 1.42 + BOTTOM, tipY: 0.05 - 0.33 };
}

/* ---------- OP 30: finishing line ---------- */
function buildFinishing() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const dark = metal(0x2b3037, 0.5); const steel = metal(0xb4bcc5, 0.3); const yellow = paint(0xe2b100, 0.5);
  box(g, dark, 5.2, 0.16, 0.2, 0, 4.2, 0);                          // overhead conveyor rail
  for (const x of [-2.5, 2.5]) { box(g, grey, 0.16, 4.2, 0.16, x, 2.1, 0); box(g, grey, 0.5, 0.06, 0.9, x, 0.03, 0); }
  box(g, yellow, 0.3, 0.14, 0.26, 0, 4.06, 0);                      // trolley
  cyl(g, steel, 0.018, 0.018, 0.72, 0, 3.64, 0, 8);                 // hook rod
  box(g, paint(0xb4bbb8, 0.7), 4.4, 3.6, 0.08, 0, 1.8, -1.5);       // booth back panel
  // spray / blast gun on a stand
  const gun = new THREE.Group(); g.add(gun); gun.position.set(2.0, 1.95, 0.9);
  cyl(g, grey, 0.05, 0.05, 1.95, 2.25, 0.975, 0.9, 12); box(g, grey, 0.5, 0.05, 0.5, 2.25, 0.025, 0.9);
  box(gun, dark, 0.5, 0.2, 0.16, 0.1, 0, 0); cyl(gun, steel, 0.05, 0.07, 0.3, -0.28, 0, 0, 14).rotation.z = Math.PI / 2;
  box(gun, dark, 0.14, 0.36, 0.12, 0.26, -0.22, 0);
  gun.lookAt(0, 1.9, 0); gun.rotateY(Math.PI / 2);
  // --- booth: side walls, canopy with lighting, extraction filters, floor grating, powder unit
  const panel = paint(0xb4bbb8, 0.7);
  for (const x of [-2.2, 2.2]) box(g, panel, 0.08, 3.6, 1.1, x, 1.8, -0.95);
  box(g, panel, 4.4, 0.08, 1.1, 0, 3.64, -0.95);
  const lampB = box(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), 3.4, 0.03, 0.12, 0, 3.58, -0.8); lampB.castShadow = false;
  box(g, dark, 3.2, 1.3, 0.04, 0, 0.95, -1.44);
  for (let i = 0; i < 9; i++) box(g, steel, 3.2, 0.03, 0.03, 0, 0.36 + i * 0.148, -1.41);
  box(g, dark, 4.4, 0.05, 1.9, 0, 0.025, -0.55);
  for (let i = 0; i < 11; i++) box(g, steel, 0.03, 0.02, 1.9, -2.0 + i * 0.4, 0.06, -0.55);
  cyl(g, grey, 0.36, 0.26, 0.85, 2.95, 0.63, 0.9, 24); cyl(g, dark, 0.38, 0.38, 0.06, 2.95, 1.08, 0.9, 24); cyl(g, dark, 0.2, 0.3, 0.2, 2.95, 0.1, 0.9, 16);
  hose(g, [2.95, 1.1, 0.9], [2.35, 1.75, 0.9], 8, 0x23272d, 0.04);
  pendant(g, 2.95, 1.75, 0.9, -0.5, ['GUN  65 kV', 'FLOW  42 %', 'AIR 4.2 bar'], 0, 0.55);
  for (const x of [-0.9, 0.9]) cyl(g, steel, 0.05, 0.05, 0.14, x, 4.07, 0, 12);             // conveyor trolleys
  // --- extraction fan and stack, cartridge filters, panel seams, I-beam flanges, control cabinet, air set
  box(g, panel, 1.3, 0.5, 0.9, 0, 3.93, -0.95); cyl(g, steel, 0.3, 0.3, 1.1, 0, 4.7, -1.05, 24); cyl(g, dark, 0.34, 0.34, 0.05, 0, 5.2, -1.05, 24); motor(g, 0.16, 0.45, 0.95, 3.9, -0.95, 'x');
  for (const x of [-1.35, -0.45, 0.45, 1.35]) { cyl(g, paint(0xe9e4d4, 0.85), 0.2, 0.2, 0.95, x, 2.55, -1.2, 20); cyl(g, dark, 0.21, 0.21, 0.05, x, 2.05, -1.2, 20); cyl(g, dark, 0.21, 0.21, 0.05, x, 3.05, -1.2, 20); }
  for (const x of [-1.47, -0.73, 0.73, 1.47]) box(g, dark, 0.015, 1.9, 0.02, x, 2.65, -1.455);
  bolts(g, steel, [-2.0, -1.0, 1.0, 2.0].flatMap((x) => [[x, 3.5, -1.45], [x, 1.75, -1.45]]), 'z');
  box(g, dark, 5.2, 0.03, 0.34, 0, 4.29, 0); box(g, dark, 5.2, 0.03, 0.34, 0, 4.11, 0);
  chain(g, [-2.3, 4.05, 0], [2.3, 4.05, 0], 30, 0.09, 0.04, 0.05);
  for (const x of [-0.9, 0, 0.9]) for (const z of [-0.1, 0.1]) cyl(g, steel, 0.06, 0.06, 0.04, x, 4.17, z, 12).rotation.x = Math.PI / 2;
  box(g, grey, 0.75, 1.9, 0.5, -2.85, 0.95, -0.85); louvres(g, dark, 0.5, 0.3, 5, -2.85, 0.4, -0.595); box(g, dark, 0.012, 1.8, 0.02, -2.85, 1.0, -0.595);
  pendant(g, -2.85, 1.45, -0.59, 0, ['FAN  ON', 'dP 0.8 kPa', 'T  24 C'], 0, 0.42);
  cyl(g, new THREE.MeshBasicMaterial({ color: 0x39d98a }), 0.05, 0.05, 0.04, -3.05, 1.8, -0.59, 12).rotation.x = Math.PI / 2;
  box(g, dark, 0.2, 0.3, 0.12, 2.5, 1.5, 0.12); gauge(g, 0.09, 2.42, 1.75, 0.14); gauge(g, 0.09, 2.6, 1.75, 0.14);
  pipe(g, paint(0x2a62e0, 0.5), [[2.5, 1.35, 0.14], [2.6, 0.5, 0.4], [2.75, 0.3, 0.8], [2.95, 0.5, 0.9]], 0.025);
  for (const a of [0, 2.1, 4.2]) cyl(g, dark, 0.07, 0.07, 0.05, 2.95 + Math.cos(a) * 0.26, 0.07, 0.9 + Math.sin(a) * 0.26, 12).rotation.x = Math.PI / 2;
  stripe(g, 4.4, 0.03, 0.1, 0, 0.065, 0.42);
  box(gun, steel, 0.03, 0.14, 0.03, 0.2, -0.12, 0); cyl(gun, steel, 0.035, 0.035, 0.06, -0.45, 0, 0, 12).rotation.z = Math.PI / 2;
  return { g, gun, hangY: 3.28 };
}

/* ---------- OP 40: plating line ---------- */
function buildPlating() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const pp = paint(0xaab3b0, 0.6); const dark = metal(0x2b3037, 0.5); const steel = metal(0xb4bcc5, 0.3); const yellow = paint(0xe2b100, 0.5);
  const xs = [-1.75, 0, 1.75]; const liquids = [];
  const tints = [0x9fc9d9, 0xc8a63c, 0xb9dcea];
  xs.forEach((x, i) => {
    box(g, pp, 1.5, 1.5, 0.07, x, 0.75, -0.85); box(g, pp, 1.5, 1.5, 0.07, x, 0.75, 0.85);
    box(g, pp, 0.07, 1.5, 1.77, x - 0.75, 0.75, 0); box(g, pp, 0.07, 1.5, 1.77, x + 0.75, 0.75, 0);
    const liq = mesh(g, new THREE.BoxGeometry(1.42, 1.2, 1.62), new THREE.MeshStandardMaterial({ color: tints[i], transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.1 }), x, 0.66, 0);
    liq.castShadow = false; liquids.push(liq);
  });
  box(g, dark, 6.2, 0.16, 0.2, 0, 4.4, 0);                          // hoist rail
  for (const x of [-3.0, 3.0]) { box(g, grey, 0.16, 4.4, 0.16, x, 2.2, 0); box(g, grey, 0.5, 0.06, 1.0, x, 0.03, 0); }
  const hoist = new THREE.Group(); g.add(hoist);
  box(hoist, yellow, 0.5, 0.22, 0.34, 0, 4.22, 0);
  const cable = cyl(hoist, steel, 0.014, 0.014, 1, 0, 0, 0, 6);
  const bar = box(hoist, steel, 1.0, 0.05, 0.05, 0, 0, 0);          // flight bar
  // --- tank rims, anode bars and plates, supply pipe with valves, rectifier cabinet
  const copper = metal(0xd98a5f, 0.3);
  xs.forEach((x, i) => {
    box(g, dark, 1.62, 0.06, 0.12, x, 1.53, -0.85); box(g, dark, 1.62, 0.06, 0.12, x, 1.53, 0.85); box(g, dark, 0.12, 0.06, 1.82, x - 0.75, 1.53, 0); box(g, dark, 0.12, 0.06, 1.82, x + 0.75, 1.53, 0);
    for (const sx of [-0.55, 0.55]) { cyl(g, copper, 0.03, 0.03, 1.9, x + sx, 1.6, 0, 10).rotation.x = Math.PI / 2; if (i === 1) for (const z of [-0.4, 0.4]) box(g, copper, 0.03, 0.8, 0.42, x + sx, 1.15, z); }
    box(g, paint(0xf2f2ee, 0.7), 0.5, 0.26, 0.02, x, 1.05, 0.89);
    cyl(g, RED(), 0.05, 0.05, 0.16, x, 0.42, 1.02, 12); cyl(g, steel, 0.035, 0.035, 0.3, x, 0.3, 0.95, 10).rotation.x = Math.PI / 2;
  });
  cyl(g, steel, 0.05, 0.05, 5.3, 0, 0.3, 1.05, 12).rotation.z = Math.PI / 2;
  box(g, grey, 1.1, 2.0, 0.55, 2.25, 1.0, -1.6);
  for (const dx of [-0.25, 0.25]) { const d = cyl(g, paint(0xf2f2ee, 0.5), 0.13, 0.13, 0.03, 2.25 + dx, 1.6, -1.31, 20); d.rotation.x = Math.PI / 2; }
  pendant(g, 2.25, 1.05, -1.3, 0, ['24.0 V', '180 A', 'T  52 C'], 0, 0.5);
  for (const x of [-3.0, 3.0]) box(g, dark, 0.3, 0.3, 0.3, x, 4.4, 0);
  box(hoist, dark, 0.3, 0.3, 0.5, 0.34, 4.26, 0);                                             // hoist motor
  // --- tank ribs, fume extraction hood and stack, heaters, drip trays, step platform, cables, dosing drums
  xs.forEach((x) => {
    for (const y of [0.45, 0.95]) { box(g, pp, 1.6, 0.08, 0.04, x, y, 0.9); box(g, pp, 1.6, 0.08, 0.04, x, y, -0.9); }
    for (const dx of [-0.45, 0.45]) box(g, pp, 0.07, 1.4, 0.04, x + dx, 0.72, 0.905);
    cyl(g, steel, 0.025, 0.025, 1.0, x + 0.62, 1.2, -0.7, 8); box(g, dark, 0.12, 0.1, 0.1, x + 0.62, 1.72, -0.7);
    cyl(g, steel, 0.02, 0.02, 1.1, x - 0.62, 1.15, -0.7, 8);
    bolts(g, steel, [[x - 0.68, 1.565, 0.85], [x + 0.68, 1.565, 0.85], [x - 0.68, 1.565, -0.85], [x + 0.68, 1.565, -0.85]]);
  });
  for (const x of [-0.875, 0.875]) box(g, pp, 0.22, 0.04, 1.7, x, 1.5, 0);
  box(g, pp, 5.1, 0.34, 0.3, 0, 1.76, -1.05); louvres(g, dark, 4.9, 0.2, 3, 0, 1.76, -0.895);
  cyl(g, pp, 0.24, 0.24, 2.3, -2.35, 3.0, -1.15, 20); cyl(g, dark, 0.26, 0.26, 0.05, -2.35, 2.2, -1.15, 20); cyl(g, dark, 0.26, 0.26, 0.05, -2.35, 3.4, -1.15, 20);
  box(g, dark, 5.6, 0.06, 0.8, 0, 0.2, 1.65); for (let i = 0; i < 14; i++) box(g, steel, 0.03, 0.02, 0.8, -2.6 + i * 0.4, 0.24, 1.65);
  for (const x of [-2.7, 0, 2.7]) box(g, dark, 0.07, 0.2, 0.7, x, 0.1, 1.65);
  stripe(g, 5.6, 0.07, 0.02, 0, 0.2, 2.06);
  pipe(g, RED(), [[2.05, 2.0, -1.5], [1.6, 2.3, -1.2], [0.75, 1.95, -0.95], [0.55, 1.62, -0.9]], 0.03);
  pipe(g, dark, [[2.4, 2.0, -1.5], [2.3, 2.5, -1.0], [0.4, 2.1, -1.0], [-0.55, 1.62, -0.9]], 0.03);
  louvres(g, dark, 0.8, 0.35, 6, 2.25, 0.35, -1.32); box(g, dark, 0.012, 1.9, 0.02, 2.25, 1.0, -1.32);
  for (const z of [1.1, 0.5]) { cyl(g, paint(0x2c4f7a, 0.45), 0.24, 0.24, 0.7, -3.45, 0.35, z, 20); cyl(g, dark, 0.25, 0.25, 0.04, -3.45, 0.72, z, 20); cyl(g, paint(0xf2f2ee, 0.6), 0.06, 0.06, 0.06, -3.38, 0.76, z + 0.1, 10); }
  pipe(g, steel, [[-3.45, 0.75, 1.1], [-3.2, 1.3, 1.0], [-2.7, 1.62, 0.6], [-2.4, 1.56, 0.4]], 0.02);
  for (const x of [-3.0, 3.0]) { bolts(g, steel, [[x - 0.18, 0.07, -0.4], [x + 0.18, 0.07, -0.4], [x - 0.18, 0.07, 0.4], [x + 0.18, 0.07, 0.4]]); const br = box(g, grey, 0.08, 0.9, 0.08, x * 0.9, 4.05, 0); br.rotation.z = x > 0 ? 0.75 : -0.75; }
  for (const dx of [-0.18, 0.18]) for (const z of [-0.12, 0.12]) cyl(hoist, steel, 0.07, 0.07, 0.04, dx, 4.36, z, 12).rotation.x = Math.PI / 2;
  cyl(hoist, dark, 0.012, 0.012, 1.3, 0.2, 3.5, 0.2, 6); box(hoist, yellow, 0.11, 0.24, 0.07, 0.2, 2.78, 0.2);
  for (let i = 0; i < 2; i++) { const b = cyl(hoist, i ? RED() : dark, 0.025, 0.025, 0.02, 0.2, 2.74 + i * 0.09, 0.24, 10); b.rotation.x = Math.PI / 2; }
  return { g, xs, liquids, hoist, cable, bar };
}

/* ---------- OP 50: laser marking station ---------- */
function buildLaser() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25);
  box(g, grey, 4.0, 0.8, 2.8, 0, 0.4, 0);
  box(g, dark, 3.8, 0.1, 2.6, 0, 0.85, 0);                          // work table
  box(g, grey, 0.4, 2.9, 0.4, 0, 2.35, -1.5);                       // column
  box(g, grey, 0.55, 0.5, 1.9, 0, 3.55, -0.75);                     // laser source + galvo head
  cyl(g, dark, 0.2, 0.16, 0.22, 0, 3.2, 0, 24);                     // f-theta lens
  cyl(g, steel, 0.21, 0.21, 0.04, 0, 3.32, 0, 24);
  // --- fixture stops around the part, fume extraction, height scale, operator panel, beacon
  for (const [x, z, w, d] of [[-L / 2 - 0.1, 0, 0.12, 0.7], [0, -W / 2 - 0.1, 0.9, 0.12], [L / 2 + 0.1, 0.25, 0.12, 0.3]]) box(g, steel, w, 0.16, d, x, 0.98, z);
  for (const [x, z] of [[-1.6, -1.0], [1.6, -1.0], [-1.6, 1.0], [1.6, 1.0]]) cyl(g, steel, 0.05, 0.05, 0.03, x, 0.915, z, 12);
  const duct = cyl(g, dark, 0.13, 0.13, 1.5, -1.0, 1.75, -1.05, 16); duct.rotation.z = 0.5; duct.rotation.x = -0.25;
  cyl(g, dark, 0.13, 0.26, 0.3, -0.62, 1.12, -0.86, 16).rotation.z = 0.5;
  box(g, steel, 0.06, 2.3, 0.02, 0.21, 2.4, -1.5);
  box(g, steel, 0.6, 0.12, 1.0, 0, 3.86, -0.75); for (let i = 0; i < 6; i++) box(g, dark, 0.5, 0.02, 0.03, 0, 3.6 + (i % 2) * 0.1, -1.4 + i * 0.22);
  const estop = cyl(g, RED(), 0.09, 0.09, 0.07, 1.6, 0.55, 1.42, 16); estop.rotation.x = Math.PI / 2;
  box(g, dark, 1.6, 0.5, 0.02, -0.6, 0.4, 1.41);
  feet(g, [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]]);
  pendant(g, 1.55, 2.0, -1.2, -0.4, ['FIBER 20 W', 'F 2000 mm/s', 'JOB  0012'], 0, 0.8); cyl(g, dark, 0.05, 0.05, 0.6, 1.55, 1.2, -1.25, 10);
  cyl(g, new THREE.MeshBasicMaterial({ color: 0xff8a1f }), 0.09, 0.09, 0.14, 0, 3.99, -1.4, 16);
  // --- T-slot table, column slide, pointer diodes, armoured fibre, source rack doors, fume extractor, foot switch
  const slotM = metal(0x565d66, 0.5);
  for (const z of [-0.9, -0.45, 0, 0.45, 0.9]) box(g, slotM, 3.8, 0.012, 0.05, 0, 0.902, z);
  for (const x of [-0.12, 0.12]) box(g, steel, 0.06, 2.6, 0.03, x, 2.3, -1.29);
  cyl(g, steel, 0.03, 0.03, 2.6, 0, 2.3, -1.27, 10); handwheel(g, 0.17, 0.3, 3.3, -1.5, 'x');
  box(g, dark, 0.5, 0.3, 0.2, 0, 3.0, -1.3);
  for (const x of [-0.28, 0.28]) { const d = cyl(g, RED(), 0.025, 0.025, 0.16, x, 3.24, 0, 10); d.rotation.z = x > 0 ? 0.35 : -0.35; }
  pipe(g, paint(0xe2b100, 0.5), [[0, 3.75, -1.72], [0.45, 3.5, -2.0], [0.8, 1.8, -1.9], [1.1, 0.75, -1.45], [1.2, 0.45, -1.41]], 0.035);
  box(g, dark, 1.4, 0.5, 0.02, 1.0, 0.4, 1.41); louvres(g, slotM, 1.4, 0.4, 7, -0.6, 0.4, 1.425); box(g, steel, 0.3, 0.035, 0.04, 1.0, 0.56, 1.44);
  cyl(g, steel, 0.045, 0.045, 0.05, 0.1, 0.55, 1.42, 12).rotation.x = Math.PI / 2;
  [0x39d98a, 0xe2b100, 0xc0392b].forEach((c, i) => { cyl(g, new THREE.MeshBasicMaterial({ color: c }), 0.035, 0.035, 0.04, 0.1 + i * 0.0, 0.42 - i * 0.1, 1.42, 12).rotation.x = Math.PI / 2; });
  stripe(g, 4.0, 0.06, 0.02, 0, 0.77, 1.41);
  box(g, grey, 0.85, 1.15, 0.85, -2.85, 0.575, -0.8); louvres(g, dark, 0.6, 0.4, 6, -2.85, 0.4, -0.37); box(g, dark, 0.87, 0.04, 0.87, -2.85, 1.16, -0.8);
  for (const [x, z] of [[-3.2, -1.15], [-2.5, -1.15], [-3.2, -0.45], [-2.5, -0.45]]) cyl(g, dark, 0.07, 0.07, 0.05, x, 0.04, z, 12).rotation.x = Math.PI / 2;
  pipe(g, dark, [[-1.38, 2.4, -1.24], [-2.1, 2.5, -1.2], [-2.8, 1.9, -0.9], [-2.85, 1.18, -0.8]], 0.12);
  box(g, dark, 0.36, 0.05, 0.44, 0.5, 0.025, 2.1); box(g, paint(0xe2b100, 0.5), 0.3, 0.1, 0.28, 0.5, 0.1, 2.05);
  pipe(g, dark, [[0.5, 0.04, 1.9], [0.3, 0.03, 1.7], [0.4, 0.05, 1.45]], 0.02);
  bolts(g, steel, [[-1.9, 0.6, 1.41], [1.9, 0.6, 1.41], [-1.9, 0.2, 1.41], [1.9, 0.2, 1.41]], 'z');
  return { g, tableY: 0.9, lensY: 3.09 };
}

/* ---------- laser marking artwork (revealed as the beam scans) ---------- */
function buildMarking() {
  const w = 1024; const h = Math.round(w * (W / L));
  const full = document.createElement('canvas'); full.width = w; full.height = h;
  const g = full.getContext('2d');
  g.strokeStyle = g.fillStyle = '#eef1f4'; g.lineWidth = 3; g.textBaseline = 'middle';
  g.strokeRect(34, 34, w - 68, h - 68);
  g.font = '600 56px Inter, Arial, sans-serif'; g.textAlign = 'left';
  g.fillText('PROGRESSIVE INDUSTRIES', 70, 122);
  g.font = '400 26px "Space Mono", monospace';
  g.fillText('PRECISION MACHINED COMPONENTS', 72, 180);
  g.fillText('CHENNAI - INDIA', 72, h - 80);
  g.textAlign = 'right'; g.fillText('ISO 9001:2015', w - 70, h - 80);
  g.textAlign = 'center';
  CAV_X.forEach((cx, i) => CAV_Z.forEach((cz, j) => {
    const px = (cx / L + 0.5) * w; const py = (cz / W + 0.5) * h;
    if (py < 230) return;
    g.beginPath(); g.arc(px, py, 44, 0, Math.PI * 2); g.stroke(); g.fillText(`T${i + 1 + j * 3}`, px, py + 68);
  }));
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L, W), mat); m.rotation.x = -Math.PI / 2;
  let last = -1;
  return { mesh: m, mat, draw(p) { const px = Math.round(p * w); if (px === last) return; last = px; ctx.clearRect(0, 0, w, h); if (px > 0) ctx.drawImage(full, 0, 0, px, h, 0, 0, px, h); tex.needsUpdate = true; } };
}

/* ---------- band saw: cuts the bar into blanks ---------- */
function buildSaw() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const body = paint(0x2c4f7a, 0.45); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25); const alu = metal(0xdde1e6, 0.36);
  box(g, grey, 3.6, 0.7, 1.3, 0, 0.35, 0);                          // base
  box(g, dark, 3.6, 0.06, 1.0, 0, 0.73, 0);                         // bed
  box(g, body, 0.5, 0.5, 0.16, -0.3, 1.0, -0.33); box(g, body, 0.5, 0.5, 0.16, -0.3, 1.0, 0.33);   // vise jaws
  const bar = box(g, alu, 2.4, 0.4, 0.42, -1.1, 0.96, 0);           // stock
  const blank = box(g, alu, 0.74, 0.4, 0.42, 0.49, 0.96, 0);        // the piece being cut off
  // saw bow hinged at the back
  const bow = new THREE.Group(); bow.position.set(0.1, 0.95, -0.75); g.add(bow);
  box(bow, body, 0.3, 0.34, 2.3, 0, 0.75, 0.95);
  box(bow, body, 0.3, 0.75, 0.3, 0, 0.4, 0.0); box(bow, body, 0.3, 0.75, 0.3, 0, 0.4, 1.9);
  cyl(bow, dark, 0.3, 0.3, 0.12, 0.2, 0.75, 0.05, 24).rotation.z = Math.PI / 2;
  cyl(bow, dark, 0.3, 0.3, 0.12, 0.2, 0.75, 1.85, 24).rotation.z = Math.PI / 2;
  const blade = box(bow, steel, 0.012, 0.09, 1.7, 0.02, 0.2, 0.95);
  // finished blanks stacked on the out-feed side
  for (const [x, y, z] of [[1.45, 0.96, -0.2], [1.45, 0.96, 0.26], [1.5, 1.36, 0.02]]) box(g, alu, 0.42, 0.4, 0.74, x, y, z).rotation.y = Math.PI / 2;
  // --- drive motor, blade guards, in-feed rollers, coolant line, controls, chip tray
  const guard = paint(0xe2b100, 0.5);
  const drive = cyl(bow, dark, 0.2, 0.2, 0.5, -0.3, 0.75, 1.85, 20); drive.rotation.z = Math.PI / 2;
  box(bow, guard, 0.1, 0.3, 0.22, 0.02, 0.26, 0.2); box(bow, guard, 0.1, 0.3, 0.22, 0.02, 0.26, 1.7);
  cyl(bow, dark, 0.05, 0.05, 0.5, 0, 1.05, 0.95, 12).rotation.x = Math.PI / 2;               // lifting handle
  for (let i = 0; i < 4; i++) { cyl(g, steel, 0.07, 0.07, 0.9, -2.05 - i * 0.3, 0.72, 0, 14).rotation.x = Math.PI / 2; }
  box(g, grey, 1.25, 0.06, 0.08, -2.5, 0.66, -0.47); box(g, grey, 1.25, 0.06, 0.08, -2.5, 0.66, 0.47);
  for (const x of [-2.0, -3.05]) for (const z of [-0.47, 0.47]) box(g, grey, 0.07, 0.66, 0.07, x, 0.33, z);
  hose(g, [-0.75, 1.5, -0.55], [-0.05, 1.3, 0.05], 7);
  box(g, dark, 1.2, 0.1, 1.5, 0.3, 0.05, 0);
  box(g, grey, 0.5, 0.42, 0.1, 1.2, 0.42, 0.66);
  for (let i = 0; i < 3; i++) { const b = cyl(g, i === 2 ? RED() : dark, 0.045, 0.045, 0.04, 1.06 + i * 0.14, 0.45, 0.72, 12); b.rotation.x = Math.PI / 2; }
  feet(g, [[-1.6, -0.5], [1.6, -0.5], [-1.6, 0.5], [1.6, 0.5]]);
  // --- wheel covers, blade guide arms, tension wheel, down-feed cylinder, vise screw, coolant tank, console
  for (const z of [0.05, 1.85]) { box(bow, body, 0.1, 0.74, 0.74, 0.3, 0.75, z); bolts(bow, steel, [[0.36, 1.04, z - 0.29], [0.36, 1.04, z + 0.29], [0.36, 0.46, z - 0.29], [0.36, 0.46, z + 0.29]], 'x', 0.025); box(bow, dark, 0.03, 0.2, 0.05, 0.36, 0.75, z); }
  for (const z of [0.55, 1.35]) { box(bow, dark, 0.09, 0.5, 0.1, 0.04, 0.42, z); box(bow, steel, 0.11, 0.1, 0.13, 0.04, 0.17, z); cyl(bow, steel, 0.035, 0.035, 0.05, 0.1, 0.24, z, 10).rotation.z = Math.PI / 2; }
  handwheel(bow, 0.17, 0, 0.75, 2.2); cyl(bow, steel, 0.03, 0.03, 0.16, 0, 0.75, 2.12, 10).rotation.x = Math.PI / 2;
  cyl(bow, steel, 0.035, 0.035, 0.95, -0.28, 0.2, 1.7, 12);
  cyl(g, dark, 0.07, 0.07, 0.62, -0.18, 1.04, 0.95, 16); box(g, dark, 0.2, 0.06, 0.2, -0.18, 0.74, 0.95);
  pipe(g, dark, [[-0.18, 1.3, 0.95], [-0.5, 1.2, 0.8], [-0.8, 0.8, 0.7], [-0.9, 0.5, 0.67]], 0.018);
  cyl(g, steel, 0.035, 0.035, 0.5, -0.3, 1.0, 0.62, 12).rotation.x = Math.PI / 2; handwheel(g, 0.14, -0.3, 1.0, 0.9);
  box(g, grey, 0.8, 0.45, 0.5, -1.2, 0.225, -0.92); box(g, dark, 0.82, 0.03, 0.52, -1.2, 0.46, -0.92); motor(g, 0.09, 0.3, -1.0, 0.68, -0.92);
  louvres(g, dark, 0.7, 0.3, 6, -1.0, 0.36, 0.66); box(g, dark, 0.012, 0.6, 0.02, -0.2, 0.36, 0.655); box(g, dark, 0.012, 0.6, 0.02, 0.7, 0.36, 0.655); box(g, steel, 0.2, 0.03, 0.04, 0.25, 0.5, 0.67);
  stripe(g, 3.6, 0.06, 0.02, 0, 0.67, 0.66);
  cyl(g, steel, 0.025, 0.025, 1.5, 1.2, 0.84, -0.45, 10).rotation.z = Math.PI / 2; box(g, RED(), 0.08, 0.3, 0.2, 1.85, 0.92, -0.35);
  bolts(g, steel, [[-0.5, 1.26, -0.33], [-0.1, 1.26, -0.33], [-0.5, 1.26, 0.33], [-0.1, 1.26, 0.33]]);
  pendant(g, 2.25, 1.5, 0.75, -0.55, ['CUT   042', 'FEED  35', 'BLADE 68'], 1.95, 0.6);
  for (let i = 0; i < 3; i++) cyl(g, steel, 0.06, 0.06, 0.9, 2.0 + i * 0.3, 0.72, 0, 14).rotation.x = Math.PI / 2;
  box(g, grey, 0.95, 0.06, 0.08, 2.3, 0.66, -0.47); box(g, grey, 0.95, 0.06, 0.08, 2.3, 0.66, 0.47); for (const z of [-0.47, 0.47]) box(g, grey, 0.07, 0.66, 0.07, 2.72, 0.33, z);
  return { g, bow, blade, blank, bar };
}

/* ---------- vibratory finishing bowl: de-burring and polishing ---------- */
function buildVibro() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const pu = paint(0x2f6f8f, 0.6); const steel = metal(0xb4bcc5, 0.3);
  cyl(g, grey, 1.2, 1.35, 0.7, 0, 0.35, 0, 40);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; spring(g, steel, 0.11, 0.34, Math.cos(a) * 1.25, 0.86, Math.sin(a) * 1.25, 4); cyl(g, grey, 0.15, 0.15, 0.03, Math.cos(a) * 1.25, 0.69, Math.sin(a) * 1.25, 14); }   // coil springs
  const bowl = new THREE.Group(); bowl.position.y = 1.0; g.add(bowl);
  const prof = [[0.3, 0.95], [0.62, 0.2], [0.8, 0.08], [1.45, 0.08], [1.7, 0.25], [1.82, 0.95], [1.9, 0.95], [1.9, 0], [0.3, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = mesh(bowl, new THREE.LatheGeometry(prof, 56), pu); shell.material.side = THREE.DoubleSide;
  cyl(bowl, grey, 0.32, 0.32, 0.12, 0, 1.0, 0, 28);
  // --- rim ring, drive housing, base bolts, compound drum with dosing line, controls
  const ringV = mesh(bowl, new THREE.TorusGeometry(1.86, 0.05, 10, 64), steel, 0, 0.95, 0); ringV.rotation.x = Math.PI / 2;
  const dkV = metal(0x23272d, 0.45);
  cyl(g, dkV, 0.5, 0.5, 0.5, 0, 0.75, 0, 24);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; cyl(g, steel, 0.045, 0.045, 0.05, Math.cos(a) * 1.28, 0.06, Math.sin(a) * 1.28, 6); }
  cyl(g, paint(0x2c4f7a, 0.45), 0.24, 0.24, 0.62, -1.75, 0.31, 1.15, 20); cyl(g, dkV, 0.25, 0.25, 0.04, -1.75, 0.64, 1.15, 20);
  hose(g, [-1.75, 0.68, 1.15], [-1.35, 1.95, 0.95], 9, 0x23272d, 0.035);
  box(g, grey, 0.56, 0.44, 0.1, 0.2, 0.36, 1.33);
  for (let i = 0; i < 3; i++) { const b = cyl(g, i === 2 ? RED() : i ? dkV : new THREE.MeshBasicMaterial({ color: 0x39d98a }), 0.045, 0.045, 0.04, 0.05 + i * 0.15, 0.4, 1.39, 12); b.rotation.x = Math.PI / 2; }
  // --- bowl ribs and band bolts, discharge chute with screen and parts bin, hatch, drain, control cabinet
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const r = box(bowl, pu, 0.08, 0.86, 0.07, Math.cos(a) * 1.92, 0.48, Math.sin(a) * 1.92); r.rotation.y = -a; cyl(bowl, steel, 0.03, 0.03, 0.05, Math.cos(a + 0.22) * 1.86, 1.0, Math.sin(a + 0.22) * 1.86, 6); }
  const chute = new THREE.Group(); chute.position.set(2.25, 0.78, 0.2); chute.rotation.z = -0.32; bowl.add(chute);
  box(chute, steel, 1.0, 0.03, 0.62, 0, 0, 0); box(chute, steel, 1.0, 0.14, 0.03, 0, 0.07, -0.31); box(chute, steel, 1.0, 0.14, 0.03, 0, 0.07, 0.31);
  for (let i = 0; i < 9; i++) box(chute, dkV, 0.02, 0.02, 0.6, -0.4 + i * 0.1, 0.03, 0);
  const blueV = paint(0x2c4f7a, 0.45);
  for (const [w, h, d, x, y, z] of [[0.85, 0.05, 0.75, 3.05, 0.1, 0.2], [0.85, 0.5, 0.04, 3.05, 0.33, -0.17], [0.85, 0.5, 0.04, 3.05, 0.33, 0.57], [0.04, 0.5, 0.75, 2.63, 0.33, 0.2], [0.04, 0.5, 0.75, 3.47, 0.33, 0.2]]) box(g, blueV, w, h, d, x, y, z);
  for (const [x, z, r] of [[2.9, 0.1, 0.3], [3.15, 0.3, 1.1], [3.0, 0.4, 2.0], [3.25, 0.05, 0.6]]) box(g, metal(0xdde1e6, 0.25), 0.3, 0.06, 0.18, x, 0.17, z).rotation.y = r;
  box(g, dkV, 0.5, 0.34, 0.04, -0.75, 0.36, 1.1).rotation.y = -0.6; bolts(g, steel, [[-0.95, 0.5, 0.97], [-0.56, 0.5, 1.23], [-0.95, 0.22, 0.99], [-0.56, 0.22, 1.25]], 'z', 0.025);
  pipe(g, dkV, [[1.0, 1.1, -1.75], [1.3, 0.6, -2.0], [1.6, 0.1, -2.2], [2.1, 0.06, -2.3]], 0.05);
  box(g, grey, 0.7, 1.7, 0.45, -2.6, 0.85, -0.6); louvres(g, dkV, 0.5, 0.3, 5, -2.6, 0.35, -0.37); pendant(g, -2.6, 1.3, -0.36, 0, ['TIME 12:40', 'RPM  1450', 'DOSE  ON'], 0, 0.42);
  pipe(g, paint(0x2a62e0, 0.5), [[-2.3, 1.0, -0.6], [-1.9, 1.6, -0.2], [-1.55, 2.0, 0.4]], 0.02);
  const N = 320;
  const media = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.085), paint(0xb9a98c, 0.85), N); media.castShadow = true; media.frustumCulled = false; bowl.add(media);
  const seeds = []; for (let i = 0; i < N; i++) seeds.push([Math.random() * 6.283, Math.random() * 6.283, 0.35 + Math.random() * 0.65, Math.random() * 6.283]);
  const partMat = metal(0xc9ced4, 0.8);
  const parts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.07, 0.22), partMat, 9); parts.castShadow = true; parts.frustumCulled = false; bowl.add(parts);
  const d = new THREE.Object3D();
  const place = (inst, i, th, ph, rr, spin) => {
    const r = 1.13 + 0.36 * rr * Math.cos(ph); const y = 0.52 + 0.3 * rr * Math.sin(ph);
    d.position.set(Math.cos(th) * r, y, Math.sin(th) * r); d.rotation.set(spin + ph, th, spin * 0.7); d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
  };
  return {
    g, bowl, partMat,
    update(t, p) {
      const A = t * 0.25 + p * 5; const B = t * 0.9 + p * 16;        // travel round the bowl + rolling of the mass
      for (let i = 0; i < N; i++) { const s = seeds[i]; place(media, i, s[0] + A, s[1] + B, s[2], s[3] + B); }
      for (let i = 0; i < 9; i++) place(parts, i, i * 0.7 + A, i * 1.3 + B, 0.9, i + B * 0.5);
      media.instanceMatrix.needsUpdate = true; parts.instanceMatrix.needsUpdate = true;
      bowl.position.x = Math.sin(t * 70) * 0.006; bowl.position.z = Math.cos(t * 63) * 0.006;
      partMat.roughness = lerp(0.8, 0.22, p);                          // dull → bright as it polishes
    },
  };
}

/* ---------- press brake: bends sheet metal ---------- */
function buildBrake() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const body = paint(0x2c4f7a, 0.45); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25); const alu = metal(0xdde1e6, 0.34);
  const LEN = 3.0; const dieTop = 1.5;
  box(g, body, 1.5, 3.3, 0.25, 0, 1.65, -LEN / 2 - 0.13);          // rear frame (the near one is left out so the bend can be seen)
  box(g, grey, 0.5, 1.2, LEN, 0, 0.6, 0);                           // bed
  // V-die: two sloped faces
  for (const s of [-1, 1]) { const m = box(g, dark, 0.3, 0.3, LEN, s * 0.24, dieTop - 0.17, 0); m.rotation.z = s * 0.5; }
  box(g, dark, 0.6, 0.12, LEN, 0, 1.2, 0);
  const ram = new THREE.Group(); g.add(ram);
  box(ram, grey, 0.22, 1.1, LEN, 0, 0.95, 0);
  const tip = mesh(ram, new THREE.CylinderGeometry(0.16, 0.16, LEN, 3), steel, 0, 0.16, 0); tip.rotation.x = Math.PI / 2; tip.rotation.y = Math.PI;   // punch nose, pointing down
  box(ram, steel, 0.2, 0.3, LEN, 0, 0.38, 0);
  // the sheet: two halves hinged on the bend line
  const sheet = new THREE.Group(); g.add(sheet);
  const halves = [-1, 1].map((s) => { const h = new THREE.Group(); sheet.add(h); box(h, alu, 1.0, 0.035, 1.9, s * 0.5, 0, 0); return h; });
  // --- hydraulic cylinders, back gauge, operator panel on its arm, foot pedal, light-curtain post
  const yel = paint(0xe2b100, 0.5);
  for (const z of [-1.05, 1.05]) { cyl(ram, dark, 0.17, 0.17, 0.7, 0, 1.85, z, 20); cyl(ram, steel, 0.08, 0.08, 0.2, 0, 1.52, z, 14); }
  box(ram, body, 0.3, 0.16, LEN, 0, 1.46, 0);
  box(g, dark, 0.1, 0.1, 2.7, -1.15, dieTop - 0.08, 0);
  for (const z of [-1.2, 1.2]) box(g, dark, 0.08, dieTop - 0.1, 0.08, -1.15, (dieTop - 0.1) / 2, z);
  for (const z of [-0.7, 0, 0.7]) box(g, steel, 0.34, 0.06, 0.12, -0.98, dieTop, z);
  box(g, dark, 1.9, 0.07, 0.07, 0.95, 3.1, -LEN / 2 - 0.13);
  cyl(g, dark, 0.035, 0.035, 0.5, 1.85, 2.85, -LEN / 2 - 0.13, 10);
  pendant(g, 1.85, 2.2, -LEN / 2 - 0.05, -0.35, ['ANGLE 90.0', 'Y1  124.30', 'X   86.00'], 0, 0.75);
  box(g, dark, 0.34, 0.06, 0.42, 1.2, 0.03, 0.7); box(g, yel, 0.3, 0.12, 0.26, 1.2, 0.12, 0.62);
  box(g, yel, 0.07, 1.5, 0.07, 0.55, dieTop + 0.75, LEN / 2 + 0.12);
  box(g, dark, 0.9, 0.08, LEN + 0.2, 0, 0.04, 0);
  // --- upper beam with oil tank and pump, tool clamps, sheet supports, back-gauge drives, cabinet, guards
  box(g, body, 0.5, 0.95, LEN, -0.42, 2.95, 0); box(g, grey, 0.8, 0.4, 1.3, -0.45, 3.62, 0); motor(g, 0.14, 0.4, -0.45, 3.95, 0.3); cyl(g, dark, 0.06, 0.06, 0.1, -0.45, 3.87, -0.4, 12);
  gauge(g, 0.09, -0.04, 3.62, 0.3, 'x');
  for (const z of [-1.05, 1.05]) pipe(g, dark, [[-0.3, 3.5, z * 0.5], [-0.1, 3.7, z * 0.8], [0, 3.6, z]], 0.025);
  for (let i = 0; i < 7; i++) { const z = -1.26 + i * 0.42; box(ram, dark, 0.27, 0.16, 0.3, 0, 0.5, z); cyl(ram, steel, 0.035, 0.035, 0.04, 0.14, 0.5, z, 6).rotation.z = Math.PI / 2; }
  stripe(ram, 0.02, 0.09, LEN, 0.115, 1.3, 0); for (const z of [-1.4, 1.4]) box(ram, steel, 0.26, 1.0, 0.05, 0, 0.95, z);
  for (const z of [-0.8, 0.8]) { box(g, dark, 0.75, 0.06, 0.1, 0.62, dieTop - 0.28, z); box(g, dark, 0.08, 0.5, 0.1, 0.3, dieTop - 0.5, z); for (const x of [0.45, 0.75, 0.95]) cyl(g, steel, 0.035, 0.035, 0.12, x, dieTop - 0.22, z, 10).rotation.x = Math.PI / 2; }
  box(g, steel, 0.05, 0.05, LEN, 0.27, 0.95, 0);
  for (const z of [-1.2, 1.2]) { box(g, steel, 0.9, 0.05, 0.06, -0.7, dieTop - 0.3, z); box(g, dark, 0.2, 0.16, 0.2, -1.15, dieTop - 0.2, z); }
  motor(g, 0.08, 0.26, -1.15, dieTop - 0.25, 1.48, 'z');
  for (const z of [-0.7, 0, 0.7]) { box(g, dark, 0.16, 0.12, 0.16, -1.15, dieTop - 0.02, z); }
  box(g, grey, 0.9, 2.3, 0.5, -0.35, 1.15, -LEN / 2 - 0.55); louvres(g, dark, 0.6, 0.35, 6, -0.35, 0.45, -LEN / 2 - 0.3, 'z');
  bolts(g, steel, [-1.2, -0.6, 0, 0.6, 1.2].map((z) => [0.26, 0.8, z]), 'x'); stripe(g, 0.02, 0.1, LEN, 0.26, 0.22, 0);
  box(g, yel, 0.07, 1.5, 0.07, 0.55, dieTop + 0.75, -LEN / 2 + 0.05);
  pipe(g, dark, [[1.2, 0.05, 0.5], [0.9, 0.03, 0.25], [0.5, 0.03, 0.2], [0.27, 0.1, 0.15]], 0.02);
  bolts(g, steel, [[0.74, 3.0, -LEN / 2], [0.74, 0.4, -LEN / 2], [-0.74, 3.0, -LEN / 2], [-0.74, 0.4, -LEN / 2]], 'z');
  return { g, ram, sheet, halves, dieTop };
}

/* ------------------------------------------------------------------------ */
export function create(stage) {
  const rig = new THREE.Group(); stage.scene.add(rig);
  const ground = stage.addGround(0);
  const part = buildPart(); rig.add(part.object);
  const finish = part.mats.alu;                 // body, cover and heat sink share it: retint = refinish
  const target = { c: new THREE.Color(), m: 1, r: 0.4 };

  // stations are built the first time the page gets near them, so the first screen starts fast
  const made = {};
  const station = (key, build) => { if (!made[key]) { made[key] = build(); rig.add(made[key].g || made[key]); (made[key].g || made[key]).visible = false; } return made[key]; };

  // uncut material left in each pocket; lowered pass by pass
  const plugs = [];
  for (const cz of CAV_Z) for (const cx of CAV_X) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(POCKET.x, H, POCKET.z), finish); p.geometry.translate(0, H / 2, 0);
    p.position.set(cx, 0, -cz); p.castShadow = true; part.byName.body.obj.add(p); plugs.push(p);
  }
  // tapped holes for the cover screws, drilled one by one
  const holes = []; const holeMat = new THREE.MeshBasicMaterial({ color: 0x15171a });
  for (const z of SCREW_Z) for (const x of SCREW_X) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), holeMat); m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + 0.003, z); m.visible = false;
    part.byName.body.obj.add(m); holes.push(m);
  }
  const chips = particles(rig, 140, new THREE.BoxGeometry(0.05, 0.014, 0.03), metal(0xdfe3e8, 0.3));
  const media = particles(rig, 200, new THREE.SphereGeometry(0.022, 6, 5), paint(0x2a62e0, 0.6));
  const marking = buildMarking(); marking.mesh.position.y = part.lidTopY + 0.006; part.lid.add(marking.mesh);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xe0260a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 6), beamMat); rig.add(beam);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd9c0, transparent: true, opacity: 0, toneMapped: false })); rig.add(spot);

  // option chips in the page: the scene marks the one currently shown
  const optEls = { treat: [...document.querySelectorAll('[data-opt="treat"]')], coat: [...document.querySelectorAll('[data-opt="coat"]')] };
  const shown = { treat: -1, coat: -1 };
  const mark = (key, i) => { if (shown[key] !== i) { shown[key] = i; optEls[key].forEach((el, k) => el.classList.toggle('on', k === i)); } };

  const s = {}; const cur = {}; let first = true;
  const hidden = ['lid', 'screws', 'tuners', 'posts', 'connIn', 'connOut'];
  const P = {}; for (const k of Object.keys(DESK)) P[k] = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
  const qy = new THREE.Quaternion(); const v = new THREE.Vector3(); const a = new THREE.Vector3(); const b = new THREE.Vector3();
  const millOff = new THREE.Vector3(); const drillOff = new THREE.Vector3(); let spin = 0; let coatNow = ALU;
  const tri = (x) => 1 - 4 * Math.abs(Math.round(x - 0.25) - (x - 0.25));   // triangle wave -1..1
  const show = (g, k) => { g.visible = k > 0.01; if (g.visible) g.scale.setScalar(smooth(k)); };

  return {
    update(st, dt, t) {
      st.blend(st.mobile ? MOB : DESK, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k in s) cur[k] = damp(cur[k], s[k], 6, dt);
      const w = (n) => st.weight(n); const pr = (n) => st.progress(n);
      const wIntro = w('intro'); const wRaw = w('raw'); const wMill = w('mill'); const wDrill = w('drill'); const wVibro = w('vibro'); const wBend = w('bend');
      const wTreat = w('treat'); const wCoat = w('coat'); const wMark = w('mark'); const wCta = w('cta'); const wRest = w('rest');
      const wMach = wMill + wDrill;

      st.setBlue(wCta);
      rig.position.set(cur.x, cur.y, 0); rig.scale.setScalar(cur.s);
      rig.rotation.y = cur.yaw + st.pointer.x * 0.15;
      ground.position.y = cur.y; ground.material.opacity = 0.22 * (1 - wCta) * (1 - wRest);

      /* ---- raw material: rack and saw ---- */
      if (wRaw > 0) {
        const rack = station('rack', buildRaw); const saw = station('saw', buildSaw); const p = pr('raw');
        show(rack, wRaw); show(saw.g, wRaw);
        rack.position.set(-0.3, 0, -1.5); saw.g.position.set(0, 0, 1.1);
        const cut = smooth(p / 0.8);
        saw.bow.rotation.x = lerp(-0.42, 0.0, cut);
        saw.blade.position.x = 0.02 + Math.sin(t * 40) * 0.004;
        saw.blank.position.x = 0.49 + smooth((p - 0.82) / 0.18) * 0.5;
        if (cut > 0.3 && cut < 1 && wRaw > 0.5) chips.emit(0.12, 1.15, 1.1 + (Math.random() - 0.5) * 0.3, 0.5 + Math.random(), 0.6 + Math.random(), (Math.random() - 0.5) * 1.2, 0.7);
      } else { if (made.rack) made.rack.visible = false; if (made.saw) made.saw.g.visible = false; }

      /* ---- machining centre: milling, then drilling ---- */
      const pm = pr('mill'); const pd = pr('drill');
      const q = Math.min(5.999, pm * 6); const pocket = Math.floor(q); const u = q % 1;
      const PASSES = 4; const pass = Math.min(PASSES - 1, Math.floor(u * PASSES)); const f = (u * PASSES) % 1;
      plugs.forEach((p, i) => { const h = pm >= 1 || i < pocket ? 0 : i > pocket ? 1 : 1 - pass / PASSES; p.scale.y = Math.max(0.001, h); p.visible = h > 0.002 && wIntro < 0.5; });
      const qd = Math.min(11.999, pd * 12); const hole = Math.floor(qd); const ud = qd % 1;
      holes.forEach((m, i) => { m.visible = pd >= 1 || i < hole || (i === hole && ud > 0.5 && pd > 0); });
      if (wMach > 0) {
        const mc = station('mc', buildMachine); show(mc.g, wMach);
        const hx = POCKET.x / 2 - 0.085; const hz = POCKET.z / 2 - 0.085;
        millOff.set(CAV_X[pocket % 3] + tri(f * 3) * hx, 0, -CAV_Z[Math.floor(pocket / 3)] + lerp(-hz, hz, f));
        drillOff.set(SCREW_X[hole % 4], 0, SCREW_Z[Math.floor(hole / 4)]);
        const kd = wDrill / wMach;                                   // 0 = milling, 1 = drilling
        mc.table.position.set(-lerp(millOff.x, drillOff.x, kd), 0, -lerp(millOff.z, drillOff.z, kd));
        const lift = smooth((0.06 - Math.min(u, 1 - u)) / 0.06);     // retract while the table repositions
        const millTip = TOP - (H * (pass + 1)) / PASSES + lift * 0.5;
        const drillTip = TOP + 0.28 - Math.sin(Math.PI * ud) * 0.6;
        mc.head.position.y = mc.seatY - 0.05 + lerp(millTip, drillTip, kd) - mc.tipY + (1 - smooth(wMach)) * 1.2;
        mc.cutter.rotation.y = t * 55; mc.cutter.scale.set(lerp(1, 0.45, kd), 1, lerp(1, 0.45, kd));
        const cutting = wMach > 0.5 && ((kd < 0.5 && pm > 0 && pm < 1 && lift < 0.2) || (kd >= 0.5 && pd > 0 && pd < 1 && Math.sin(Math.PI * ud) > 0.5));
        mc.coolant.visible = wMach > 0.5 && ((kd < 0.5 && pm < 1) || (kd >= 0.5 && pd > 0 && pd < 1));
        if (cutting) { const ang = Math.random() * 6.28; const sp = 0.8 + Math.random() * 1.6; chips.emit(0.06, mc.seatY + 0.5, 0.06, Math.cos(ang) * sp, 1.2 + Math.random() * 1.6, Math.sin(ang) * sp, 1); }
        P.mill.p.set(-millOff.x, mc.seatY, -millOff.z); P.drill.p.set(-drillOff.x, mc.seatY, -drillOff.z);
      } else if (made.mc) made.mc.g.visible = false;
      chips.inst.visible = wMach + wRaw > 0.02; if (chips.inst.visible) chips.update(dt, 7, 1.1, wRaw > 0.5 ? 0.76 : 1.22);

      /* ---- vibratory finishing ---- */
      if (wVibro > 0) { const vb = station('vibro', buildVibro); show(vb.g, wVibro); vb.update(t, pr('vibro')); } else if (made.vibro) made.vibro.g.visible = false;

      /* ---- press brake ---- */
      if (wBend > 0) {
        const br = station('brake', buildBrake); show(br.g, wBend); const p = pr('bend');
        const th = smooth(p / 0.82) * (Math.PI / 2); const d = 0.2 * Math.tan(th / 2);       // air-bend depth for the die opening
        const y = br.dieTop + 0.02 - d;
        br.sheet.position.y = y; br.halves[0].rotation.z = -th / 2; br.halves[1].rotation.z = th / 2;
        br.ram.position.y = y + 0.02 + smooth((p - 0.86) / 0.14) * 0.6 + (1 - smooth(p / 0.12)) * 0.35;
      } else if (made.brake) made.brake.g.visible = false;

      /* ---- surface treatments: the part on the conveyor hook ---- */
      const pt = pr('treat'); const ti = Math.min(TREATS.length - 1, Math.floor(pt * TREATS.length)); mark('treat', ti);
      if (wTreat > 0) {
        const fin = station('fin', buildFinishing); show(fin.g, wTreat);
        const spray = TREATS[ti][2];
        if (spray && wTreat > 0.5) { media.inst.material.color.setHex(spray); for (let k = 0; k < 3; k++) media.emit(1.7, 1.95, 0.78, -(3.2 + Math.random()), (Math.random() - 0.5) * 2.4, -1.4 + (Math.random() - 0.5) * 1.6, 0.55); }
        qy.setFromAxisAngle(UP, pt * Math.PI * 4 + t * 0.15); P.treat.p.set(0, fin.hangY - 1.36, 0); P.treat.q.copy(qy).multiply(QZ); P.treat.s = 0.85;
      } else if (made.fin) made.fin.g.visible = false;
      media.inst.visible = wTreat > 0.02; if (media.inst.visible) media.update(dt, 1.2, 1, 0);

      /* ---- surface coatings: one dip in the plating tank per coating ---- */
      const pc = pr('coat'); const qc = Math.min(COATS.length - 0.001, pc * COATS.length); const ci = Math.floor(qc); const uc = qc % 1; mark('coat', ci);
      if (wCoat > 0) {
        const pl = station('pl', buildPlating); show(pl.g, wCoat);
        const down = smooth(uc / 0.4) * (1 - smooth((uc - 0.6) / 0.4));
        const hy = lerp(2.75, 0.68, down);
        coatNow = uc > 0.5 ? COATS[ci][1] : ci > 0 ? COATS[ci - 1][1] : ALU;
        pl.liquids[1].material.color.setHex(COATS[ci][2]);
        const top = hy + 0.66 + 0.12; pl.bar.position.y = top; pl.cable.position.y = (4.1 + top) / 2; pl.cable.scale.y = 4.1 - top;
        qy.setFromAxisAngle(UP, 0.5); P.coat.p.set(0, hy, 0); P.coat.q.copy(qy).multiply(QZ); P.coat.s = 0.5;
      } else if (made.pl) made.pl.g.visible = false;

      /* ---- surface marking: laser ---- */
      const pk = pr('mark');
      if (wMark > 0) {
        const lz = station('lz', buildLaser); show(lz.g, wMark);
        P.mark.p.set(0, lz.tableY + BOTTOM, 0);
        const writing = wMark > 0.6 && pk > 0.02 && pk < 0.98;
        beam.visible = spot.visible = writing;
        if (writing) {
          a.set(0, lz.lensY, 0);
          b.set(-L / 2 + 0.06 + pk * (L - 0.12), lz.tableY + BOTTOM - 0.05 + part.lidTopY + 0.02, Math.sin(t * 46) * (W / 2 - 0.08));
          beam.position.copy(a).add(b).multiplyScalar(0.5); beam.scale.y = a.distanceTo(b);
          beam.quaternion.setFromUnitVectors(UP, v.copy(a).sub(b).normalize());
          spot.position.copy(b); beamMat.opacity = 0.85; spot.material.opacity = 1;
        }
      } else { beam.visible = spot.visible = false; if (made.lz) made.lz.g.visible = false; }
      marking.draw(wIntro > 0.5 ? 1 : pk);
      marking.mat.opacity = smooth((wMark + wCta + wIntro) * 1.4) * (1 - wCta);

      /* ---- where the part is ---- */
      spin += dt * 0.18; qy.setFromAxisAngle(UP, spin);
      P.intro.p.set(0, BOTTOM * 1.5, 0); P.intro.q.copy(qy); P.intro.s = 1.5;
      P.cta.p.copy(P.intro.p); P.cta.q.copy(qy); P.cta.s = 1.5;
      P.rest.p.copy(P.intro.p); P.rest.q.copy(qy); P.rest.s = 0;
      for (const k of ['raw', 'vibro', 'bend']) { P[k].p.set(0, 1.3, 0); P[k].s = 0; }
      const A = P[st.mix.a] || P.intro; const B = P[st.mix.b] || A; const k = st.mix.t;
      part.object.position.lerpVectors(A.p, B.p, k); part.object.quaternion.slerpQuaternions(A.q, B.q, k);
      part.object.scale.setScalar(Math.max(0.0001, lerp(A.s, B.s, k)));

      // the loose pieces join for assembly before marking
      const asm = smooth(wIntro + wMark + wCta + wRest);
      part.setExplode((1 - asm) * 0.8);
      for (const n of hidden) { const o = part.byName[n].obj; o.visible = asm > 0.02; o.scale.setScalar(Math.max(0.001, asm)); }
      part.setWire(wCta, 0.9, wCta);

      // surface finish = weighted mix of what each station has done so far
      const dark = wMark + wCta + wRest + wIntro;
      const others = Math.max(0, 1 - wTreat - wCoat - dark);
      target.c.setRGB(0, 0, 0); target.m = 0; target.r = 0;
      for (const [fn, wt] of [[ALU, others], [TREATS[ti][1], wTreat], [coatNow, wCoat], [BLACK, dark]]) {
        target.c.r += fn.c.r * wt; target.c.g += fn.c.g * wt; target.c.b += fn.c.b * wt; target.m += fn.m * wt; target.r += fn.r * wt;
      }
      finish.color.lerp(target.c, 1 - Math.exp(-6 * dt)); finish.metalness = damp(finish.metalness, target.m, 6, dt); finish.roughness = damp(finish.roughness, target.r, 6, dt);

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
    },
  };
}
