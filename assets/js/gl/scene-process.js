// Manufacturing page: one part followed through the five operations, each at
// a work station modelled on the real equipment.
//   OP 10 raw       bar rack: extrusion, rolled flat, brass and copper bar; sawn blanks
//   OP 20 machining vertical machining centre: the table carries the vise and part
//                   under the spindle, which roughs each pocket in step-downs
//   OP 30 treat     finishing line: part on a conveyor hook in front of a spray gun
//   OP 40 coat      plating line: a hoist moves the rack through clean, plate, rinse tanks
//   OP 50 mark      laser marking station: fixed galvo head, beam scans the cover

import * as THREE from 'three';
import { damp, smooth, lerp, metal, paint, box, cyl, mesh, particles, MACHINE_GREY } from './core.js';
import { buildPart, L, W, H, TOP, CAV_X, CAV_Z, POCKET } from './part.js';

const S = (x, y, s, yaw) => ({ x, y, s, yaw });
const DESK = {
  intro:     S(2.9, -1.7, 0.8, -0.5),
  raw:       S(2.7, -1.7, 0.8, -0.5),
  machining: S(-2.7, -1.9, 0.72, 0.55),
  treat:     S(2.3, -1.9, 0.64, -0.4),
  coat:      S(-2.3, -1.7, 0.56, 0.3),
  mark:      S(2.4, -1.7, 0.7, -0.45),
  outro:     S(2.7, -0.6, 1, -0.5),
  cta:       S(2.7, -0.6, 1, -0.5),
};
const MOB = Object.fromEntries(Object.entries(DESK).map(([k, v]) => [k, { ...v, x: 0, y: 0.75, s: v.s * 0.5 }]));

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
  // sawn blanks on a pallet, ready for machining
  const wood = paint(0xb89b6e, 0.8);
  box(g, wood, 1.7, 0.1, 1.2, 0.2, 0.05, 1.55);
  for (const [x, y, z] of [[-0.2, 0.3, 1.35], [0.62, 0.3, 1.35], [-0.2, 0.3, 1.82], [0.2, 0.7, 1.4]]) box(g, alu, 0.74, 0.4, 0.42, x, y, z);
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
  box(table, iron, 4.4, 0.3, 2.3, 0, 1.05, 0);
  for (const z of [-0.95, -0.55, 0.55, 0.95]) box(table, dark, 4.4, 0.02, 0.07, 0, 1.205, z);   // T-slots
  box(table, viseBlue, 1.7, 0.22, 2.9, 0, 1.31, 0);                 // vise bed
  box(table, viseBlue, 1.9, 0.62, 0.32, 0, 1.73, -W / 2 - 0.16);    // fixed jaw
  box(table, viseBlue, 1.9, 0.62, 0.32, 0, 1.73, W / 2 + 0.16);     // moving jaw
  box(table, steel, 1.9, 0.5, 0.03, 0, 1.73, -W / 2 - 0.005); box(table, steel, 1.9, 0.5, 0.03, 0, 1.73, W / 2 + 0.005);   // hardened jaw plates
  cyl(table, steel, 0.07, 0.07, 0.6, 0, 1.6, W / 2 + 0.6, 16).rotation.x = Math.PI / 2;        // vise screw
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
  return { g, tableY: 0.9, lensY: 3.09 };
}

/* ---------- laser marking artwork (revealed as the beam scans) ---------- */
function buildMarking() {
  const w = 1024; const h = Math.round(w * (W / L));
  const full = document.createElement('canvas'); full.width = w; full.height = h;
  const g = full.getContext('2d');
  g.strokeStyle = g.fillStyle = '#eef1f4'; g.lineWidth = 3; g.textBaseline = 'middle';
  g.strokeRect(34, 34, w - 68, h - 68);
  g.font = '700 64px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'left';
  g.fillText('PROGRESSIVE INDUSTRIES', 70, 122);
  g.font = '400 30px osifont, "Barlow Condensed", sans-serif';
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

export function create(stage) {
  const rig = new THREE.Group(); stage.scene.add(rig);
  const ground = stage.addGround(0);
  const part = buildPart(); rig.add(part.object);
  const raw = buildRaw(); const mc = buildMachine(); const fin = buildFinishing(); const pl = buildPlating(); const lz = buildLaser();
  rig.add(raw, mc.g, fin.g, pl.g, lz.g);
  const finish = part.mats.alu;                 // body, cover and heat sink share it: retint = refinish
  const target = { c: new THREE.Color(), m: 1, r: 0.4 };

  // uncut material left in each pocket; lowered pass by pass
  const plugs = [];
  for (const cz of CAV_Z) for (const cx of CAV_X) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(POCKET.x, H, POCKET.z), finish); p.geometry.translate(0, H / 2, 0);
    p.position.set(cx, 0, -cz); p.castShadow = true; part.byName.body.obj.add(p); plugs.push(p);
  }
  const chips = particles(rig, 150, new THREE.BoxGeometry(0.05, 0.014, 0.03), metal(0xdfe3e8, 0.3));
  const media = particles(rig, 220, new THREE.SphereGeometry(0.022, 6, 5), paint(0x2a62e0, 0.6));
  const marking = buildMarking(); marking.mesh.position.y = part.lidTopY + 0.006; part.lid.add(marking.mesh);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xe0260a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 6), beamMat); rig.add(beam);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd9c0, transparent: true, opacity: 0, toneMapped: false })); rig.add(spot);

  const out = { treat: document.querySelector('[data-readout="treat"]'), coat: document.querySelector('[data-readout="coat"]') };
  const shown = { treat: -1, coat: -1 };
  const label = (key, i, list) => { if (shown[key] !== i) { shown[key] = i; if (out[key]) out[key].textContent = list[i][0]; } };

  const s = {}; const cur = {}; let first = true;
  const hidden = ['lid', 'screws', 'tuners', 'posts', 'connIn', 'connOut'];
  const P = {}; for (const k of Object.keys(DESK)) P[k] = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
  const qy = new THREE.Quaternion(); const v = new THREE.Vector3(); const a = new THREE.Vector3(); const b = new THREE.Vector3();
  const toolOff = new THREE.Vector3(); let coatNow = ALU; let ctaSpin = 0;

  return {
    update(st, dt, t) {
      st.blend(st.mobile ? MOB : DESK, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k in s) cur[k] = damp(cur[k], s[k], 5, dt);
      const w = (n) => st.weight(n);
      const wRaw = w('raw') + w('intro'); const wMach = w('machining'); const wTreat = w('treat'); const wCoat = w('coat'); const wMark = w('mark');
      const wCta = w('cta'); const wOut = w('outro');

      st.setBlue(wCta);
      rig.position.set(cur.x, cur.y, 0); rig.scale.setScalar(cur.s);
      rig.rotation.y = cur.yaw + st.pointer.x * 0.2;
      ground.position.y = cur.y; ground.material.opacity = 0.22 * (1 - wCta) * (1 - wOut);

      const show = (g, k) => { g.visible = k > 0.01; if (g.visible) g.scale.setScalar(smooth(k)); };
      show(raw, wRaw); show(mc.g, wMach); show(fin.g, wTreat); show(pl.g, wCoat); show(lz.g, wMark);

      /* ---- OP 20: step-down pocket roughing ---- */
      const per = 5.5; const cyc = t / per; const pocket = Math.floor(cyc) % 6; const u = cyc % 1;
      const PASSES = 4; const pass = Math.min(PASSES - 1, Math.floor(u * PASSES)); const f = (u * PASSES) % 1;
      const cx = CAV_X[pocket % 3]; const cz = -CAV_Z[Math.floor(pocket / 3)];
      const hx = POCKET.x / 2 - 0.085; const hz = POCKET.z / 2 - 0.085;
      const tri = (x) => 1 - 4 * Math.abs(Math.round(x - 0.25) - (x - 0.25));   // triangle wave -1..1
      const lift = smooth((0.06 - Math.min(u, 1 - u)) / 0.06);                   // retract while the table repositions
      toolOff.set(cx + tri(f * 3) * hx, 0, cz + lerp(-hz, hz, f));
      plugs.forEach((p, i) => { const h = i < pocket ? 0 : i > pocket ? 1 : 1 - pass / PASSES; p.scale.y = Math.max(0.001, h); p.visible = h > 0.002 && wMach + wRaw > 0.02; });
      mc.table.position.set(-toolOff.x, 0, -toolOff.z);
      const depth = TOP - (H * (pass + 1)) / PASSES;                             // tool tip height in part space
      mc.head.position.y = mc.seatY - 0.05 + depth - mc.tipY + lift * 0.5 + (1 - smooth(wMach)) * 1.2;
      mc.cutter.rotation.y = t * 55;
      const cutting = wMach > 0.5 && lift < 0.2;
      mc.coolant.visible = wMach > 0.5;
      if (cutting) for (let k = 0; k < 2; k++) {
        const ang = Math.random() * 6.28; const sp = 0.8 + Math.random() * 1.6;
        v.set(0.06, mc.seatY + 0.5, 0.06);
        chips.emit(v.x, v.y, v.z, Math.cos(ang) * sp, 1.2 + Math.random() * 1.6, Math.sin(ang) * sp, 1);
      }
      chips.inst.visible = wMach > 0.02; chips.update(dt, 7, 1.1, 1.22);

      /* ---- OP 30 / 40: finishes ---- */
      const ti = Math.floor(t / 3.2) % TREATS.length; label('treat', ti, TREATS);
      const spray = TREATS[ti][2];
      fin.gun.visible = true;
      if (spray && wTreat > 0.5) {
        media.inst.material.color.setHex(spray);
        for (let k = 0; k < 4; k++) media.emit(1.7, 1.95, 0.78, -(3.2 + Math.random()), (Math.random() - 0.5) * 2.4, -1.4 + (Math.random() - 0.5) * 1.6, 0.55);
      }
      media.inst.visible = wTreat > 0.02; media.update(dt, 1.2, 1, 0);

      // plating hoist: over each tank, down, dwell, up, on to the next
      const pc = (t / 11) % 1; const ci = Math.floor(t / 11) % COATS.length; label('coat', ci, COATS);
      const seg = Math.min(2, Math.floor(pc * 3)); const sf = (pc * 3) % 1;
      const down = smooth(sf / 0.25) * (1 - smooth((sf - 0.7) / 0.25));
      const hxp = lerp(pl.xs[seg], pl.xs[Math.min(2, seg + 1)], seg < 2 ? smooth((sf - 0.93) / 0.07) : 0);
      const hy = lerp(2.75, 0.68, down);
      if (seg === 0 && sf < 0.3) coatNow = ALU;
      if (seg === 1 && sf > 0.3) coatNow = COATS[ci][1];
      pl.liquids[1].material.color.setHex(COATS[ci][2]);
      pl.hoist.position.x = hxp;
      const partTop = hy + 0.66; pl.bar.position.y = partTop + 0.12;
      pl.cable.position.y = (4.1 + partTop + 0.12) / 2; pl.cable.scale.y = 4.1 - partTop - 0.12;

      /* ---- where the part is ---- */
      P.intro.p.set(0, 1.2, 0); P.intro.s = 0; P.raw.p.copy(P.intro.p); P.raw.s = 0;
      P.machining.p.set(-toolOff.x, mc.seatY, -toolOff.z); P.machining.q.identity(); P.machining.s = 1;
      qy.setFromAxisAngle(UP, t * 0.5); P.treat.p.set(0, fin.hangY - 1.36, 0); P.treat.q.copy(qy).multiply(QZ); P.treat.s = 0.85;
      qy.setFromAxisAngle(UP, 0.5); P.coat.p.set(hxp, hy, 0); P.coat.q.copy(qy).multiply(QZ); P.coat.s = 0.5;
      P.mark.p.set(0, lz.tableY + BOTTOM, 0); P.mark.q.identity(); P.mark.s = 1;
      ctaSpin += dt * 0.12; qy.setFromAxisAngle(UP, ctaSpin);
      P.cta.p.set(0, BOTTOM * 1.25, 0); P.cta.q.copy(qy); P.cta.s = 1.25;
      P.outro.p.copy(P.cta.p); P.outro.q.copy(qy); P.outro.s = 0;
      const A = P[st.mix.a] || P.intro; const B = P[st.mix.b] || A; const k = st.mix.t;
      part.object.position.lerpVectors(A.p, B.p, k); part.object.quaternion.slerpQuaternions(A.q, B.q, k);
      part.object.scale.setScalar(Math.max(0.0001, lerp(A.s, B.s, k)));

      // loose pieces arrive for assembly between plating and marking
      const asm = smooth(wMark + wCta + wOut);
      part.setExplode((1 - asm) * 0.8);
      for (const n of hidden) { const o = part.byName[n].obj; o.visible = asm > 0.02; o.scale.setScalar(Math.max(0.001, asm)); }
      part.setWire(wCta, 0.9, wCta);

      // surface finish = weighted mix of what each station has done so far
      const others = Math.max(0, 1 - wTreat - wCoat - wMark - wCta - wOut);
      target.c.setRGB(0, 0, 0); target.m = 0; target.r = 0;
      for (const [fn, wt] of [[ALU, others], [TREATS[ti][1], wTreat], [coatNow, wCoat], [BLACK, wMark + wCta + wOut]]) {
        target.c.r += fn.c.r * wt; target.c.g += fn.c.g * wt; target.c.b += fn.c.b * wt; target.m += fn.m * wt; target.r += fn.r * wt;
      }
      finish.color.lerp(target.c, 1 - Math.exp(-5 * dt)); finish.metalness = damp(finish.metalness, target.m, 5, dt); finish.roughness = damp(finish.roughness, target.r, 5, dt);

      /* ---- OP 50: laser ---- */
      const on = wMark > 0.6; const loop = (t % 12) / 12; const p = Math.min(1, loop / 0.7);
      marking.draw(on ? p : wCta + wOut > 0.5 ? 1 : 0);
      marking.mat.opacity = smooth((wMark + wCta + wOut) * 1.4) * (1 - wCta);
      const writing = on && p < 1;
      beam.visible = spot.visible = writing;
      if (writing) {
        a.set(0, lz.lensY, 0);
        b.set(-L / 2 + 0.06 + p * (L - 0.12), lz.tableY + BOTTOM - 0.05 + part.lidTopY + 0.02, Math.sin(t * 46) * (W / 2 - 0.08));
        beam.position.copy(a).add(b).multiplyScalar(0.5); beam.scale.y = a.distanceTo(b);
        beam.quaternion.setFromUnitVectors(UP, v.copy(a).sub(b).normalize());
        spot.position.copy(b); beamMat.opacity = 0.85; spot.material.opacity = 1;
      }

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
    },
  };
}
