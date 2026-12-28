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

const POS = { desk: { x: -2.1, y: -1.75, s: 1.0 }, mob: { x: 0, y: 0.62, s: 0.5 } };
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
  box(g, alu, 0.62, 0.1, 0.4, 1.25, 0.71, -0.6);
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
  flat(alu, 0.42, 0.1, 0.55, 0.34); flat(alu, 0.42, 0.1, 0.55, -0.16); flat(alu, 0.3, 0.2, 0.6, -0.56);
  // middle arm: brass rod
  for (let i = 0; i < 4; i++) round(brass, 0.085, 1.07, 0.42 - i * 0.2);
  // top arm: copper and aluminium rod
  for (let i = 0; i < 3; i++) round(i < 2 ? copper : alu, 0.075, 1.53, 0.36 - i * 0.2);
  // a sawn blank and its test coupon on the floor in front
  const blank = box(g, alu, 0.62, 0.2, 0.42, 0.75, 0.1, 1.15);
  const coupon = box(g, brass, 0.3, 0.16, 0.3, -0.2, 0.08, 1.2);
  return {
    g,
    update(q) {
      bars.forEach(([m, y], i) => { const k = smooth(seg(q, i * 0.075, i * 0.075 + 0.22)); m.position.x = (1 - k) * (i % 2 ? 3.2 : -3.2); m.position.y = y; m.visible = k > 0.001; });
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
function stageMachining() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const iron = metal(0x6a7077, 0.55, 0.7); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25); const blue = paint(0x2c4f7a, 0.45); const alu = metal(0xdde1e6, 0.36);
  box(g, grey, 2.7, 0.34, 1.9, 0, 0.17, 0);                          // base
  box(g, iron, 2.3, 0.16, 1.2, 0, 0.42, 0.2);                        // table
  for (const z of [-0.12, 0.2, 0.52]) box(g, dark, 2.3, 0.02, 0.05, 0, 0.505, z);
  box(g, grey, 0.8, 2.5, 0.6, 0, 1.59, -0.85);                       // column
  box(g, blue, 0.2, 0.3, 0.72, -0.62, 0.65, 0.2); box(g, blue, 0.2, 0.3, 0.72, 0.62, 0.65, 0.2);   // vise jaws
  box(g, alu, 1.04, 0.3, 0.66, 0, 0.67, 0.2);                        // the part
  const pocketMat = metal(0x9aa1a9, 0.55);
  const cuts = [[-0.25, 0.04], [0.25, 0.04], [-0.25, 0.36], [0.25, 0.36]].map(([x, z]) => { const m = box(g, pocketMat, 0.4, 0.02, 0.24, x, 0.821, z); m.castShadow = false; return m; });
  const head = new THREE.Group(); g.add(head);
  box(head, grey, 0.74, 0.86, 0.9, 0, 0.75, -0.3);
  cyl(head, dark, 0.17, 0.13, 0.36, 0, 0.16, 0, 24);
  const tool = cyl(head, steel, 0.04, 0.04, 0.34, 0, -0.16, 0, 12);
  const chips = particles(g, 90, new THREE.BoxGeometry(0.05, 0.014, 0.03), metal(0xdfe3e8, 0.3));
  let acc = 0;
  return {
    g,
    update(q, t, dt) {
      const f = seg(q, 0.06, 0.94) * cuts.length; const i = Math.min(cuts.length - 1, Math.floor(f)); const k = f - i;
      const [cx, cz] = [[-0.25, 0.04], [0.25, 0.04], [-0.25, 0.36], [0.25, 0.36]][i];
      const pass = Math.floor(k * 4); const along = (k * 4) % 1; const dir = pass % 2 ? -1 : 1;
      const tx = cx + dir * (along - 0.5) * 0.32; const tz = cz - 0.09 + pass * 0.06;
      const cutting = q > 0.06 && q < 0.94;
      head.position.set(tx, 1.36 + (cutting ? 0 : 0.3), tz + 0.16);
      tool.rotation.y = t * 30;
      cuts.forEach((m, j) => { const d = j < i ? 1 : j === i ? k : 0; m.scale.set(1, 1, Math.max(0.001, d)); m.position.z = [0.04, 0.04, 0.36, 0.36][j] - 0.12 * (1 - d); m.visible = d > 0.01; });
      acc += dt;
      if (cutting && acc > 0.03) { acc = 0; chips.emit(tx, 0.86, tz + 0.16, (Math.random() - 0.5) * 2.2, 1.4 + Math.random(), 0.6 + Math.random() * 1.4, 1); }
      chips.update(dt, 7, 1.3, 0.52);
    },
  };
}

/* ---------- 5 finishing and inspection ---------- */
function stageInspection() {
  const g = new THREE.Group();
  const grey = paint(MACHINE_GREY, 0.5); const granite = paint(0x34383d, 0.35); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25);
  box(g, grey, 2.6, 0.3, 1.9, 0, 0.15, 0);
  box(g, granite, 2.3, 0.16, 1.6, 0, 0.38, 0);
  box(g, new THREE.MeshStandardMaterial({ color: 0xeaf4f1, roughness: 0.15, metalness: 0 }), 1.5, 0.03, 1.0, 0, 0.475, 0.12);   // glass stage
  box(g, grey, 0.34, 1.7, 0.34, -1.0, 1.31, -0.62); box(g, grey, 0.34, 1.7, 0.34, 1.0, 1.31, -0.62);
  box(g, grey, 2.34, 0.3, 0.36, 0, 2.02, -0.62);                     // bridge
  const head = new THREE.Group(); g.add(head);
  box(head, grey, 0.4, 0.62, 0.5, 0, 0.3, -0.3);
  cyl(head, dark, 0.11, 0.09, 0.3, 0, -0.12, 0, 24);
  const ring = mesh(head, new THREE.TorusGeometry(0.15, 0.03, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -0.3, 0); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.13, 0.62, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = -0.62; head.add(beam);
  // the part: bare aluminium first, gold once it has been plated
  const partMat = metal(0xdde1e6, 0.36); const bare = new THREE.Color(0xdde1e6); const gold = new THREE.Color(0xe6b54a);
  const part = new THREE.Group(); g.add(part); part.position.set(0, 0.49, 0.12);
  box(part, partMat, 1.04, 0.16, 0.66, 0, 0.08, 0);
  const inner = metal(0x9aa1a9, 0.5);
  const spots = [[-0.25, -0.16], [0.25, -0.16], [0.25, 0.16], [-0.25, 0.16]];
  spots.forEach(([x, z]) => { const m = box(part, inner, 0.4, 0.012, 0.24, x, 0.162, z); m.castShadow = false; });
  const ok = new THREE.MeshBasicMaterial({ color: 0x1f9d55 });
  const ticks = spots.map(([x, z]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 18), ok); m.position.set(x, 0.175, z); part.add(m); return m; });
  return {
    g,
    update(q) {
      const plate = smooth(seg(q, 0.04, 0.3));
      partMat.color.copy(bare).lerp(gold, plate); partMat.roughness = 0.36 - 0.12 * plate; inner.color.set(0x9aa1a9).lerp(new THREE.Color(0xb98f33), plate);
      const m = seg(q, 0.34, 0.96); const f = m * (spots.length - 1); const i = Math.min(spots.length - 2, Math.floor(f)); const k = smooth(f - i);
      const a = spots[i]; const b = spots[i + 1];
      head.position.set(a[0] + (b[0] - a[0]) * k, 1.55, 0.12 + a[1] + (b[1] - a[1]) * k);
      beam.visible = q > 0.32; ring.material.color.setScalar(q > 0.32 ? 1 : 0.35);
      ticks.forEach((tk, j) => tk.scale.setScalar(q > 0.34 ? smooth(seg(f, j - 0.1, j + 0.2)) : 0.001));
    },
  };
}

/* ---------- 6 production supply ---------- */
function stageSupply() {
  const g = new THREE.Group();
  const wood = paint(0xc8a574, 0.85); const carton = paint(0xc59a62, 0.9); const tape = paint(0xe9e2d2, 0.7); const gold = metal(0xe6b54a, 0.26); const tray = paint(0x2c4f7a, 0.5);
  for (const z of [-0.75, 0, 0.75]) box(g, wood, 2.5, 0.1, 0.16, 0, 0.05, z);
  for (let i = 0; i < 6; i++) box(g, wood, 0.32, 0.05, 1.8, -1.09 + i * 0.436, 0.125, 0);
  const boxes = [];
  for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) for (let x = 0; x < 2; x++) {
    if (y === 1 && x === 1 && z === 1) continue;                   // the last carton is still being filled
    const c = new THREE.Group(); g.add(c);
    box(c, carton, 1.1, 0.62, 0.78, 0, 0, 0); const t1 = box(c, tape, 1.11, 0.006, 0.09, 0, 0.312, 0); t1.castShadow = false;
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
  const cur = { x: 0, y: 0, s: 1 }; let first = true;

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
      stages.forEach((s, i) => {
        const d = f - i;
        // each set piece rises in at the start of its stage and sinks away at the end
        const w = (i === 0 ? 1 : smooth(d / 0.14)) * (i === N - 1 ? 1 : 1 - smooth((d - 0.9) / 0.1));
        s.g.visible = w > 0.002;
        if (!s.g.visible) return;
        s.g.scale.setScalar(0.55 + 0.45 * w); s.g.position.y = -(1 - w) * 3.2;
        s.update(seg(d, 0.14, 0.9), t, dt);
      });

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
    },
  };
}
