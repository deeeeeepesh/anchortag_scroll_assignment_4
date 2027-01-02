// Home page: "From prototype to production". Six small set pieces, one per
// stage of the section, swapped as the scroll moves through it:
//   1 requirement review      a customer drawing on the table, checked feature by feature
//   2 material development    bar stock and extrusions arriving on the rack
//   3 engineering preparation the tool path on the CAD/CAM screen and a fixture being set up
//   4 prototype and machining the machining centre cutting the first part
//   5 finishing and inspection the part is plated, then measured
//   6 production supply       cartons of finished parts stacking on a pallet
// Within a stage the scroll also drives that stage's own motion.

import * as THREE from 'three';
import { damp, smooth, metal, paint, box, cyl, mesh, particles, MACHINE_GREY } from './core.js';

const POS = { desk: { x: -2.1, y: -1.75, s: 1.0 }, mob: { x: 0, y: 1.5, s: 0.4 } };
const N = 6;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const seg = (q, a, b) => clamp01((q - a) / (b - a));   // 0..1 while q runs from a to b

function texture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, g, c };
}

// the plate that every stage works on: outline, pockets and holes in drawing units
const PLATE = { w: 300, h: 190, pockets: [[26, 26, 110, 60], [164, 26, 110, 60], [26, 104, 110, 60], [164, 104, 110, 60]], holes: [[13, 13], [150, 13], [287, 13], [13, 177], [150, 177], [287, 177]] };

/* ---------- 1 requirement review ---------- */
function stageReview() {
  const g = new THREE.Group();
  const top = paint(0x8f979f, 0.7); const leg = metal(0x3a3f46, 0.5); const alu = metal(0xc9ced4, 0.36); const dark = metal(0x23272d, 0.45);
  box(g, top, 3.3, 0.08, 2.2, 0, 0.62, 0);
  for (const [x, z] of [[-1.5, -0.95], [1.5, -0.95], [-1.5, 0.95], [1.5, 0.95]]) box(g, leg, 0.08, 0.6, 0.08, x, 0.3, z);
  const sheet = texture(1024, 720, (c, w, h) => {
    c.fillStyle = '#fbfbf9'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#1a1d21'; c.lineWidth = 5; c.strokeRect(24, 24, w - 48, h - 48);
    const ox = 190; const oy = 130; const k = 2;
    c.lineWidth = 8; c.strokeRect(ox, oy, PLATE.w * k, PLATE.h * k);
    c.lineWidth = 5; for (const [x, y, a, b] of PLATE.pockets) c.strokeRect(ox + x * k, oy + y * k, a * k, b * k);
    for (const [x, y] of PLATE.holes) { c.beginPath(); c.arc(ox + x * k, oy + y * k, 9, 0, 7); c.stroke(); }
    // dimension lines
    c.lineWidth = 3; c.fillStyle = '#1a1d21'; c.font = 'bold 30px Arial';
    const dim = (x1, y1, x2, y2, label, lx, ly) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.fillText(label, lx, ly); };
    dim(ox, oy - 40, ox + PLATE.w * k, oy - 40, '150.00 ±0.05', ox + 210, oy - 50);
    dim(ox - 50, oy, ox - 50, oy + PLATE.h * k, '', 0, 0);
    c.save(); c.translate(ox - 62, oy + 250); c.rotate(-Math.PI / 2); c.fillText('95.00 ±0.05', 0, 0); c.restore();
    for (const x of [ox, ox + PLATE.w * k]) { c.beginPath(); c.moveTo(x, oy - 8); c.lineTo(x, oy - 56); c.stroke(); }
    for (const y of [oy, oy + PLATE.h * k]) { c.beginPath(); c.moveTo(ox - 8, y); c.lineTo(ox - 66, y); c.stroke(); }
    // title block
    c.lineWidth = 4; c.strokeRect(w - 364, h - 164, 340, 140); c.beginPath(); c.moveTo(w - 364, h - 110); c.lineTo(w - 24, h - 110); c.moveTo(w - 364, h - 64); c.lineTo(w - 24, h - 64); c.stroke();
    c.font = 'bold 22px Arial'; c.fillText('MATERIAL  AL 6061', w - 350, h - 126); c.fillText('FINISH  GOLD PLATE', w - 350, h - 78); c.fillText('SCALE 1:1    QTY 500', w - 350, h - 34);
  });
  const paper = mesh(g, new THREE.PlaneGeometry(2.3, 1.62), new THREE.MeshBasicMaterial({ map: sheet.t }), -0.2, 0.667, 0.05);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.06; paper.castShadow = false;
  // sample part and a steel rule beside the sheet
  box(g, alu, 0.62, 0.1, 0.4, 1.2, 0.71, -0.62);
  // vernier caliper closing on the sample
  const steel = metal(0xb4bcc5, 0.22);
  const cal = new THREE.Group(); cal.position.set(1.2, 0.69, -0.2); g.add(cal);
  box(cal, steel, 1.1, 0.02, 0.07, 0.1, 0, 0); box(cal, steel, 0.05, 0.02, 0.34, -0.43, 0, -0.2);
  const slider = new THREE.Group(); cal.add(slider);
  box(slider, steel, 0.05, 0.022, 0.34, 0, 0, -0.2); box(slider, dark, 0.2, 0.035, 0.11, 0.1, 0.01, 0);
  const rule = box(g, metal(0xb4bcc5, 0.3), 1.5, 0.02, 0.12, -0.2, 0.672, 0.98); rule.rotation.y = 0.04;
  // inspection loupe that walks from feature to feature
  const loupe = new THREE.Group(); g.add(loupe);
  mesh(loupe, new THREE.TorusGeometry(0.2, 0.028, 10, 40), dark).rotation.x = Math.PI / 2;
  mesh(loupe, new THREE.CylinderGeometry(0.19, 0.19, 0.012, 40), new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0 })).castShadow = false;
  const handle = cyl(loupe, dark, 0.035, 0.03, 0.42, 0.32, 0, 0.2, 12); handle.rotation.z = Math.PI / 2; handle.rotation.y = -0.55;
  // check marks left behind on each reviewed feature
  const tick = new THREE.MeshBasicMaterial({ color: 0x1f9d55 });
  const spots = [[-0.92, -0.42], [-0.05, -0.42], [-0.92, 0.2], [-0.05, 0.2], [0.72, 0.5]];
  const ticks = spots.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 20), tick); m.position.set(x + 0.2, 0.674, z + 0.16); g.add(m); return m; });
  return {
    g,
    update(q, t) {
      const f = q * (spots.length - 1); const i = Math.min(spots.length - 2, Math.floor(f)); const k = smooth(f - i);
      const a = spots[i]; const b = spots[i + 1];
      loupe.position.set(a[0] + (b[0] - a[0]) * k, 0.86 + Math.sin(t * 2) * 0.01, a[1] + (b[1] - a[1]) * k);
      ticks.forEach((m, j) => m.scale.setScalar(smooth(seg(f, j - 0.15, j + 0.25))));
      slider.position.x = 0.5 - 0.31 * smooth(seg(q, 0.55, 0.9));
    },
  };
}

/* ---------- 2 material development ---------- */
function stageMaterial() {
  const g = new THREE.Group();
  const rack = paint(0x1d4f91, 0.5); const alu = metal(0xc9ced4, 0.36); const brass = metal(0xd8b064, 0.28); const copper = metal(0xd98a5f, 0.26);
  for (const x of [-1.0, 1.0]) {
    box(g, rack, 0.12, 1.5, 0.12, x, 0.75, -0.7);
    box(g, rack, 0.12, 0.1, 1.7, x, 0.05, 0);
    for (const y of [0.45, 0.95, 1.42]) { const arm = box(g, rack, 0.1, 0.08, 1.35, x, y, 0); arm.rotation.x = -0.06; }
  }
  const bars = [];
  const round = (mat, r, y, z) => { const m = cyl(g, mat, r, r, 2.7, 0, y, z, 24); m.rotation.z = Math.PI / 2; bars.push([m, y]); };
  const flat = (mat, w, h, y, z) => bars.push([box(g, mat, 2.7, h, w, 0, y, z), y]);
  // bottom arm: aluminium extrusions and plate
  const fin = new THREE.Shape(); fin.moveTo(-0.24, 0); fin.lineTo(0.24, 0); fin.lineTo(0.24, 0.05);
  for (let i = 0; i < 7; i++) { const x = 0.24 - i * 0.075; fin.lineTo(x, 0.2); fin.lineTo(x - 0.025, 0.2); fin.lineTo(x - 0.025, 0.05); fin.lineTo(x - 0.075, 0.05); }
  fin.lineTo(-0.24, 0.05); fin.closePath();
  const sink = (z) => { const m = mesh(g, new THREE.ExtrudeGeometry(fin, { depth: 2.7, bevelEnabled: false }), alu, -1.35, 0.5, z); m.rotation.y = Math.PI / 2; bars.push([m, 0.5, -1.35]); };
  sink(0.36); sink(-0.2); flat(alu, 0.3, 0.2, 0.6, -0.6);
  // middle arm: brass rod
  for (let i = 0; i < 4; i++) { round(brass, 0.085, 1.07, 0.42 - i * 0.2); if (i > 1) bars[bars.length - 1][0].geometry = new THREE.CylinderGeometry(0.095, 0.095, 2.7, 6); }
  // top arm: copper and aluminium rod
  for (let i = 0; i < 3; i++) round(i < 2 ? copper : alu, 0.075, 1.53, 0.36 - i * 0.2);
  // a sawn blank and its test coupon on the floor in front
  const blank = box(g, alu, 0.62, 0.2, 0.42, 0.75, 0.1, 1.15);
  const coupon = box(g, brass, 0.3, 0.16, 0.3, -0.2, 0.08, 1.2);
  return {
    g,
    update(q) {
      bars.forEach(([m, y, x0 = 0], i) => { const k = smooth(seg(q, i * 0.075, i * 0.075 + 0.22)); m.position.x = x0 - (1 - k) * 3.6; m.position.y = y; m.visible = k > 0.001; });
      blank.scale.setScalar(Math.max(0.001, smooth(seg(q, 0.78, 0.92))));
      coupon.scale.setScalar(Math.max(0.001, smooth(seg(q, 0.84, 0.98))));
    },
  };
}

/* ---------- 3 engineering preparation ---------- */
function stageEngineering() {
  const g = new THREE.Group();
  const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25); const alu = metal(0xdde1e6, 0.36); const iron = metal(0x6a7077, 0.55, 0.7); const blue = paint(0x2c4f7a, 0.45);
  box(g, paint(0x8f979f, 0.7), 3.3, 0.08, 1.9, 0, 0.04, 0);
  // monitor with the CAM tool path
  const screen = texture(768, 480, () => {});
  box(g, dark, 1.95, 1.2, 0.06, -0.55, 1.02, -0.5);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.83, 1.08), new THREE.MeshBasicMaterial({ map: screen.t }));
  face.position.set(-0.55, 1.02, -0.468); g.add(face);
  cyl(g, dark, 0.05, 0.05, 0.36, -0.55, 0.26, -0.56, 12); box(g, dark, 0.7, 0.03, 0.36, -0.55, 0.095, -0.52);
  box(g, paint(0xd0d3d6, 0.6), 0.95, 0.03, 0.3, -0.6, 0.095, 0.25);
  // fixture plate: locating pins come up, the blank is seated, the clamps close
  box(g, iron, 1.15, 0.1, 0.95, 1.0, 0.13, 0.25);
  const pins = [[0.52, -0.1], [0.52, 0.5], [1.2, -0.17]].map(([x, z]) => cyl(g, steel, 0.035, 0.035, 0.2, x, 0.18, z, 12));
  const blank = box(g, alu, 0.78, 0.16, 0.5, 1.0, 0.26, 0.22);
  const clamps = [[0.75, 0.6], [1.25, 0.6]].map(([x, z]) => box(g, blue, 0.16, 0.07, 0.3, x, 0.37, z));
  let drawn = -1;
  const paintScreen = (q) => {
    const c = screen.g; const w = 768; const h = 480;
    c.fillStyle = '#12151a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a3038'; c.lineWidth = 1; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const ox = 144; const oy = 86; const k = 1.6;
    c.strokeStyle = '#e8edf2'; c.lineWidth = 3; c.strokeRect(ox, oy, PLATE.w * k, PLATE.h * k);
    c.lineWidth = 2; for (const [x, y, a, b] of PLATE.pockets) c.strokeRect(ox + x * k, oy + y * k, a * k, b * k);
    for (const [x, y] of PLATE.holes) { c.beginPath(); c.arc(ox + x * k, oy + y * k, 7, 0, 7); c.stroke(); }
    // tool path: zig-zag inside each pocket, drawn as far as the scroll has gone
    c.strokeStyle = '#ffa23a'; c.lineWidth = 2; c.beginPath();
    const total = PLATE.pockets.length * 7; const upto = q * total; let n = 0; let tip = null;
    for (const [x, y, a, b] of PLATE.pockets) for (let r = 0; r < 7; r++, n++) {
      if (n >= upto) break;
      const yy = oy + (y + 6 + r * (b - 12) / 6) * k; const x1 = ox + (x + 6) * k; const x2 = ox + (x + a - 6) * k;
      const part = Math.min(1, upto - n); const from = r % 2 ? x2 : x1; const to = r % 2 ? x1 : x2; const end = from + (to - from) * part;
      if (r === 0) c.moveTo(from, yy); else c.lineTo(from, yy);
      c.lineTo(end, yy); tip = [end, yy];
    }
    c.stroke();
    if (tip) { c.fillStyle = '#ffa23a'; c.beginPath(); c.arc(tip[0], tip[1], 6, 0, 7); c.fill(); }
    c.fillStyle = '#8b95a1'; c.font = '18px monospace'; c.fillText('OP10  POCKET ROUGH   T04 Ø8 END MILL', 22, h - 20);
    screen.t.needsUpdate = true;
  };
  return {
    g,
    update(q) {
      const step = Math.round(q * 140); if (step !== drawn) { drawn = step; paintScreen(seg(q, 0.02, 0.9)); }
      pins.forEach((p, i) => { p.position.y = 0.08 + 0.2 * smooth(seg(q, 0.1 + i * 0.08, 0.28 + i * 0.08)); });
      const s = smooth(seg(q, 0.42, 0.62)); blank.position.y = 0.26 + (1 - s) * 0.9; blank.visible = s > 0.001;
      clamps.forEach((c, i) => { c.position.z = 0.6 + 0.3 * (1 - smooth(seg(q, 0.66 + i * 0.08, 0.84 + i * 0.08))); });
    },
  };
}

/* ---------- 4 prototype and machining ---------- */
// A vertical machining centre with its enclosure: the doors slide open, the
// spindle comes down and cuts the four pockets, the status light shows the cycle.
function stageMachining() {
  const g = new THREE.Group();
  const grey = paint(0x9ea7af, 0.42); const trim = paint(0x2c4f7a, 0.42); const iron = metal(0x6a7077, 0.55, 0.7); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.22); const alu = metal(0xdde1e6, 0.34);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, clearcoat: 1, depthWrite: false });
  const inside = paint(0x8d959c, 0.6);
  // cabinet
  box(g, dark, 3.3, 0.14, 2.3, 0, 0.07, 0);
  box(g, grey, 3.2, 0.62, 2.2, 0, 0.45, 0);
  box(g, trim, 3.22, 0.1, 2.22, 0, 0.74, 0);
  box(g, grey, 3.2, 1.9, 0.1, 0, 1.73, -1.05);                       // back wall
  box(g, grey, 0.1, 1.9, 2.2, -1.55, 1.73, 0);                       // left wall
  box(g, grey, 0.1, 1.9, 1.1, 1.55, 1.73, -0.55);                    // right wall, with a window in front of it
  const rw = box(g, glass, 0.04, 1.5, 1.0, 1.55, 1.75, 0.5); rw.castShadow = false;
  box(g, grey, 0.1, 0.2, 1.1, 1.55, 2.58, 0.55); box(g, grey, 0.1, 0.2, 1.1, 1.55, 0.88, 0.55); box(g, grey, 0.1, 1.9, 0.1, 1.55, 1.73, 1.05);
  box(g, grey, 3.2, 0.1, 1.3, 0, 2.73, -0.45);                       // roof over the column
  box(g, grey, 3.2, 0.34, 0.1, 0, 2.61, 1.05);                       // header above the doors
  box(g, trim, 3.22, 0.07, 0.11, 0, 2.47, 1.055);
  box(g, grey, 0.34, 1.66, 0.1, -1.43, 1.61, 1.05);                  // fixed front panel
  const lamp = box(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), 2.6, 0.03, 0.08, 0, 2.66, 0.2); lamp.castShadow = false;
  // sliding doors with windows
  const door = (x) => { const d = new THREE.Group(); g.add(d); box(d, grey, 1.2, 0.36, 0.06, 0, 0.97, 0); box(d, grey, 1.2, 0.2, 0.06, 0, 2.34, 0); box(d, grey, 0.12, 1.0, 0.06, -0.54, 1.65, 0); box(d, grey, 0.12, 1.0, 0.06, 0.54, 1.65, 0);
    const w = box(d, glass, 0.98, 1.02, 0.025, 0, 1.65, 0); w.castShadow = false; box(d, dark, 0.04, 0.5, 0.05, x > 0 ? -0.46 : 0.46, 1.5, 0.05); d.position.set(x, 0, 1.08); return d; };
  const dl = door(-0.62); const dr = door(0.6);
  // control pendant and status tower
  const pend = new THREE.Group(); pend.position.set(1.95, 0, 0.95); pend.rotation.y = -0.45; g.add(pend);
  box(pend, grey, 0.56, 0.86, 0.14, 0, 1.75, 0); cyl(pend, dark, 0.04, 0.04, 1.3, 0, 0.67, -0.02, 12); cyl(pend, dark, 0.2, 0.22, 0.05, 0, 0.03, -0.02, 20);
  const scr = texture(256, 200, (c, w, h) => { c.fillStyle = '#0d1a22'; c.fillRect(0, 0, w, h); c.fillStyle = '#39d98a'; c.font = 'bold 22px monospace'; ['X  -124.500', 'Y    62.250', 'Z   -18.000', 'S 12000  F 1800'].forEach((t, i) => c.fillText(t, 14, 36 + i * 34)); c.fillStyle = '#ffa23a'; c.fillRect(14, 168, 170, 10); });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshBasicMaterial({ map: scr.t })); sm.position.set(0, 1.92, 0.072); pend.add(sm);
  for (let i = 0; i < 8; i++) box(pend, i === 7 ? paint(0xc0392b, 0.4) : dark, 0.07, 0.05, 0.02, -0.18 + (i % 4) * 0.12, 1.6 - Math.floor(i / 4) * 0.09, 0.075);
  cyl(g, dark, 0.025, 0.025, 0.3, -1.3, 2.93, -0.7, 10);
  const towerMat = new THREE.MeshBasicMaterial({ color: 0x39d98a });
  cyl(g, towerMat, 0.06, 0.06, 0.12, -1.3, 3.14, -0.7, 16); cyl(g, new THREE.MeshBasicMaterial({ color: 0x6b5a18 }), 0.06, 0.06, 0.12, -1.3, 3.27, -0.7, 16);
  // inside: bed, table, vise, column, head
  box(g, inside, 3.0, 0.1, 2.0, 0, 0.8, 0);
  box(g, iron, 2.1, 0.16, 1.05, 0, 0.93, 0.15);
  for (const z of [-0.15, 0.15, 0.45]) box(g, dark, 2.1, 0.02, 0.05, 0, 1.015, z);
  box(g, trim, 0.2, 0.3, 0.72, -0.62, 1.16, 0.15); box(g, trim, 0.2, 0.3, 0.72, 0.62, 1.16, 0.15);
  box(g, alu, 1.04, 0.3, 0.66, 0, 1.18, 0.15);
  box(g, inside, 0.8, 1.6, 0.5, 0, 1.75, -0.72);
  const P = [[-0.25, -0.01], [0.25, -0.01], [-0.25, 0.31], [0.25, 0.31]];
  const cuts = P.map(([x, z]) => { const m = box(g, metal(0x9aa1a9, 0.55), 0.4, 0.02, 0.24, x, 1.331, z); m.castShadow = false; return m; });
  const head = new THREE.Group(); g.add(head);
  box(head, grey, 0.66, 0.8, 0.78, 0, 0.72, -0.28);
  cyl(head, dark, 0.17, 0.13, 0.36, 0, 0.16, 0, 24); cyl(head, steel, 0.075, 0.06, 0.12, 0, -0.06, 0, 20);
  const tool = cyl(head, steel, 0.035, 0.035, 0.3, 0, -0.24, 0, 12);
  for (const sx of [-0.2, 0.2]) { const n = cyl(head, paint(0x2a62e0, 0.5), 0.02, 0.02, 0.4, sx, 0.02, 0.1, 8); n.rotation.z = sx * 2.2; }
  const chips = particles(g, 110, new THREE.BoxGeometry(0.05, 0.014, 0.03), metal(0xdfe3e8, 0.3));
  const cool = particles(g, 90, new THREE.SphereGeometry(0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0xbfe3ff }));
  let acc = 0;
  return {
    g, k: 0.8,
    update(q, t, dt) {
      const open = smooth(seg(q, 0, 0.12)) * (1 - smooth(seg(q, 0.93, 1)) * 0);
      dl.position.x = -0.62 - 0.52 * open; dr.position.x = 0.6 + 0.62 * open;
      const f = seg(q, 0.14, 0.94) * cuts.length; const i = Math.min(cuts.length - 1, Math.floor(f)); const k = f - i;
      const [cx, cz] = P[i]; const pass = Math.floor(k * 4); const along = (k * 4) % 1; const dir = pass % 2 ? -1 : 1;
      const tx = cx + dir * (along - 0.5) * 0.32; const tz = cz - 0.09 + pass * 0.06;
      const cutting = q > 0.14 && q < 0.94;
      head.position.x = damp(head.position.x, tx, 14, dt); head.position.z = damp(head.position.z, tz, 14, dt);
      head.position.y = damp(head.position.y, cutting ? 1.9 : 2.25, 8, dt);
      tool.rotation.y = t * 30;
      towerMat.color.set(cutting ? 0x39d98a : 0x1c5a3c);
      cuts.forEach((m, j) => { const d = j < i ? 1 : j === i ? k : 0; m.scale.set(1, 1, Math.max(0.001, d)); m.position.z = P[j][1] - 0.12 * (1 - d); m.visible = d > 0.01; });
      acc += dt;
      if (cutting && acc > 0.03) { acc = 0;
        chips.emit(tx, 1.37, tz, (Math.random() - 0.5) * 2.2, 1.2 + Math.random(), 0.5 + Math.random() * 1.3, 1);
        cool.emit(tx + (Math.random() - 0.5) * 0.3, 1.75, tz + 0.1, (Math.random() - 0.5) * 0.4, -1.5, (Math.random() - 0.5) * 0.4, 0.7); }
      chips.update(dt, 7, 1.3, 1.03); cool.update(dt, 9, 2.2, 1.03);
    },
  };
}

/* ---------- 5 finishing and inspection ---------- */
// The part is lowered into the plating tank and comes out gold, travels to the
// vision measuring machine and is checked feature by feature.
function stageInspection() {
  const g = new THREE.Group();
  const grey = paint(0x9ea7af, 0.42); const granite = paint(0x34383d, 0.3); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.22); const pp = paint(0xaab3b0, 0.6); const yellow = paint(0xe2b100, 0.5);
  // plating tank and hoist (left)
  const TX = -1.45;
  box(g, pp, 1.3, 0.06, 1.0, TX, 0.03, 0);
  box(g, pp, 1.3, 0.9, 0.06, TX, 0.45, -0.5); box(g, pp, 1.3, 0.9, 0.06, TX, 0.45, 0.5); box(g, pp, 0.06, 0.9, 1.0, TX - 0.65, 0.45, 0); box(g, pp, 0.06, 0.9, 1.0, TX + 0.65, 0.45, 0);
  const bath = box(g, new THREE.MeshPhysicalMaterial({ color: 0xe8c45a, transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.2, clearcoat: 1 }), 1.22, 0.02, 0.92, TX, 0.76, 0); bath.castShadow = false;
  box(g, dark, 0.08, 2.3, 0.08, TX - 0.75, 1.15, -0.62); box(g, dark, 3.5, 0.1, 0.1, -0.5, 2.3, -0.62); box(g, dark, 0.08, 0.5, 0.08, 1.2, 2.05, -0.62);
  const trolley = new THREE.Group(); g.add(trolley);
  box(trolley, yellow, 0.3, 0.14, 0.3, 0, 2.3, -0.5); box(trolley, yellow, 0.1, 0.1, 0.62, 0, 2.3, -0.24);
  const cable = cyl(trolley, steel, 0.012, 0.012, 1, 0, 0, 0, 6);
  // vision measuring machine (right)
  const VX = 0.95;
  box(g, grey, 2.2, 0.3, 1.7, VX, 0.15, 0);
  box(g, granite, 1.96, 0.16, 1.46, VX, 0.38, 0);
  const st = box(g, new THREE.MeshPhysicalMaterial({ color: 0xeaf4f1, roughness: 0.1, metalness: 0, clearcoat: 1 }), 1.4, 0.03, 0.96, VX, 0.475, 0.12); st.castShadow = false;
  box(g, grey, 0.3, 1.5, 0.3, VX - 0.86, 1.21, -0.56); box(g, grey, 0.3, 1.5, 0.3, VX + 0.86, 1.21, -0.56);
  box(g, grey, 2.02, 0.28, 0.32, VX, 1.82, -0.56);
  const head = new THREE.Group(); g.add(head);
  box(head, grey, 0.36, 0.56, 0.46, 0, 0.28, -0.28);
  cyl(head, dark, 0.1, 0.085, 0.3, 0, -0.12, 0, 24);
  const ring = mesh(head, new THREE.TorusGeometry(0.14, 0.028, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -0.3, 0); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.12, 0.5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = -0.56; head.add(beam);
  // the part: bare aluminium first, gold once it has been plated
  const partMat = metal(0xdde1e6, 0.36); const bare = new THREE.Color(0xdde1e6); const gold = new THREE.Color(0xe6b54a);
  const inner = metal(0x9aa1a9, 0.5); const innerBare = new THREE.Color(0x9aa1a9); const innerGold = new THREE.Color(0xb98f33);
  const part = new THREE.Group(); g.add(part);
  box(part, partMat, 1.04, 0.16, 0.66, 0, 0.08, 0);
  const spots = [[-0.25, -0.16], [0.25, -0.16], [0.25, 0.16], [-0.25, 0.16]];
  spots.forEach(([x, z]) => { const m = box(part, inner, 0.4, 0.012, 0.24, x, 0.162, z); m.castShadow = false; });
  const ok = new THREE.MeshBasicMaterial({ color: 0x1f9d55 });
  const ticks = spots.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 18), ok); m.position.set(x, 0.175, z); part.add(m); return m; });
  return {
    g, k: 0.8,
    update(q) {
      // hoist path: down into the bath, up again, across to the stage, set down
      const dip = smooth(seg(q, 0.03, 0.14)) - smooth(seg(q, 0.22, 0.33));
      const across = smooth(seg(q, 0.33, 0.46)); const down = smooth(seg(q, 0.46, 0.54));
      const px = TX + (VX - TX) * across; const py = 1.25 - dip * 0.95 - down * 0.76;
      part.position.set(px, py, 0.12 * across);
      const plate = smooth(seg(q, 0.12, 0.24));
      partMat.color.copy(bare).lerp(gold, plate); partMat.roughness = 0.36 - 0.12 * plate; inner.color.copy(innerBare).lerp(innerGold, plate);
      const held = 1 - smooth(seg(q, 0.54, 0.6));                    // the hook lets go once the part is on the stage
      trolley.position.x = px - across * (1 - held) * 0; cable.visible = held > 0.02;
      const top = 2.23; const bot = py + 0.16 + (1 - held) * 1.2; cable.scale.y = Math.max(0.01, top - bot); cable.position.set(0, (top + bot) / 2, 0.12 * across);
      const m = seg(q, 0.6, 0.97); const f = m * (spots.length - 1); const i = Math.min(spots.length - 2, Math.floor(f)); const k = smooth(f - i);
      const a = spots[i]; const b = spots[i + 1];
      head.position.set(VX + a[0] + (b[0] - a[0]) * k, 1.42, 0.12 + a[1] + (b[1] - a[1]) * k);
      const on = q > 0.6; beam.visible = on; ring.material.color.setScalar(on ? 1 : 0.35);
      ticks.forEach((tk, j) => tk.scale.setScalar(on ? smooth(seg(f, j - 0.1, j + 0.2)) : 0.001));
    },
  };
}

/* ---------- 6 production supply ---------- */
function stageSupply() {
  const g = new THREE.Group();
  const wood = paint(0xc8a574, 0.85); const carton = paint(0xc59a62, 0.9); const tape = paint(0xe9e2d2, 0.7); const gold = metal(0xe6b54a, 0.26); const tray = paint(0x2c4f7a, 0.5);
  for (const z of [-0.75, 0, 0.75]) box(g, wood, 2.5, 0.1, 0.16, 0, 0.05, z);
  for (let i = 0; i < 6; i++) box(g, wood, 0.32, 0.05, 1.8, -1.09 + i * 0.436, 0.125, 0);
  const strap = paint(0x23272d, 0.6);
  const label = new THREE.MeshBasicMaterial({ map: texture(256, 180, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
    let x = 18; let n = 3; while (x < w - 24) { const bw = 2 + ((n = (n * 7 + 3) % 11) % 4) * 2; c.fillRect(x, 20, bw, 84); x += bw + 3 + (n % 3); }
    c.fillRect(18, 122, 150, 10); c.fillRect(18, 144, 96, 10);
  }).t });
  const boxes = [];
  for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) for (let x = 0; x < 2; x++) {
    if (y === 1 && x === 1 && z === 1) continue;                   // the last carton is still being filled
    const c = new THREE.Group(); g.add(c);
    box(c, carton, 1.1, 0.62, 0.78, 0, 0, 0); const t1 = box(c, tape, 1.11, 0.006, 0.09, 0, 0.312, 0); t1.castShadow = false;
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), label); lb.position.set(0.28, 0.02, 0.392); c.add(lb);
    for (const sx of [-0.3, 0.3]) { const st = box(c, strap, 0.035, 0.626, 0.786, sx, 0, 0); st.castShadow = false; }
    boxes.push([c, -0.58 + x * 1.16, 0.46 + y * 0.64, -0.42 + z * 0.84]);
  }
  // open tray of finished parts in front of the pallet
  box(g, tray, 1.5, 0.06, 0.62, 0.2, 0.03, 1.5);
  const parts = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) parts.push(box(g, gold, 0.28, 0.07, 0.2, -0.34 + c * 0.36, 0.095, 1.36 + r * 0.28));
  return {
    g,
    update(q) {
      boxes.forEach(([c, x, y, z], i) => { const k = smooth(seg(q, 0.03 + i * 0.105, 0.2 + i * 0.105)); c.position.set(x, y + (1 - k) * 1.6, z); c.visible = k > 0.001; c.scale.setScalar(0.6 + 0.4 * k); });
      parts.forEach((p, i) => p.scale.setScalar(Math.max(0.001, smooth(seg(q, 0.72 + i * 0.03, 0.82 + i * 0.03)))));
    },
  };
}

export function create(stage) {
  const rig = new THREE.Group(); const spin = new THREE.Group(); rig.add(spin); stage.scene.add(rig);
  const stages = [stageReview(), stageMaterial(), stageEngineering(), stageMachining(), stageInspection(), stageSupply()];
  stages.forEach((s) => { spin.add(s.g); s.g.visible = false; });
  const ground = stage.addGround(0);
  // a faint grey pool under the set piece, so it sits on something on the white page
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(176,182,190,.5)'); gr.addColorStop(0.6, 'rgba(200,204,210,.22)'); gr.addColorStop(1, 'rgba(226,227,229,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256); }).t }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -0.004; rig.add(pool);
  const cur = { x: 0, y: 0, s: 1 }; let first = true;
  const PLAY = 7; const HOLD = 2; let shown = -1; let last = 0;

  return {
    update(st, dt, t) {
      const target = st.mobile ? POS.mob : POS.desk;
      if (first) { Object.assign(cur, target); first = false; }
      for (const k in target) cur[k] = damp(cur[k], target[k], 5, dt);
      st.setBlue(0);
      rig.position.set(cur.x, cur.y, 0); rig.scale.setScalar(cur.s);
      ground.position.y = cur.y;
      spin.rotation.y = -0.5 + Math.sin(t * 0.25) * 0.06 + st.pointer.x * 0.25;

      const f = st.progress('story') * N * 0.999;
      // scrolling only chooses the stage; each stage then plays by itself and replays after a short hold
      // wall-clock time: the page slows its own clock when the system asks for reduced motion, which made the stages look stopped
      const now = performance.now(); const real = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      const idx = Math.min(N - 1, Math.floor(f));
      if (idx !== shown) { stages[idx].clock = 0; shown = idx; }
      stages.forEach((s, i) => {
        s.w = damp(s.w || 0, i === idx ? 1 : 0, 7, dt);
        const w = s.w;
        s.g.visible = w > 0.004;
        if (!s.g.visible) return;
        s.g.scale.setScalar((s.k || 1) * (0.6 + 0.4 * w)); s.g.position.y = -(1 - w) * 3.0; s.g.rotation.y = (1 - w) * (i < idx ? 0.9 : -0.9);
        if (i === idx) s.clock = (s.clock || 0) + real;
        s.update(Math.min(1, ((s.clock || 0) % (PLAY + HOLD)) / PLAY), t, dt);
      });

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
    },
  };
}
