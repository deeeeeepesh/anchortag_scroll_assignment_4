// Procedural model of the kind of part Progressive Industries makes:
// a six-cavity RF filter body milled from one billet, with a finned heat sink,
// a screwed-down cover, tuning screws, resonator posts and coaxial connectors.
// Built entirely from code, so no model files have to be downloaded.

import * as THREE from 'three';
import { INK, WHITE } from './core.js';

export const L = 3.2;      // length  (x)
export const W = 2.0;      // width   (z)
export const H = 0.55;     // wall height (y)
const BASE = 0.14; const LID = 0.07; const WALL = 0.14; const RIB = 0.1;
const PX = (L - 2 * WALL - 2 * RIB) / 3;   // pocket size x
const PZ = (W - 2 * WALL - RIB) / 2;       // pocket size z
export const CAV_X = [-(PX + RIB), 0, PX + RIB];
export const CAV_Z = [-(PZ + RIB) / 2, (PZ + RIB) / 2];
export const SCREW_X = [-L / 2 + WALL / 2, -(PX + RIB) / 2, (PX + RIB) / 2, L / 2 - WALL / 2];
export const SCREW_Z = [-W / 2 + WALL / 2, 0, W / 2 - WALL / 2];
export const POCKET = { x: PX, z: PZ };
export const TOP = H;      // y of the wall tops (cover seat)

function roundRect(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  ctx.lineTo(x + w, y + h - r); ctx.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  ctx.lineTo(x + r, y + h); ctx.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  ctx.lineTo(x, y + r); ctx.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return ctx;
}

// Fine directional scratches → reads as a machined / brushed surface.
function brushedTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = 90 + Math.random() * 90;
    g.strokeStyle = `rgba(${v},${v},${v},${0.12 + Math.random() * 0.25})`;
    g.lineWidth = Math.random() * 1.2;
    const y = Math.random() * 256; const x = Math.random() * 256; const len = 30 + Math.random() * 180;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (Math.random() - 0.5) * 1.5); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5); t.anisotropy = 4;
  return t;
}

export function buildPart() {
  const group = new THREE.Group();
  const rough = brushedTexture();
  const mats = {
    alu: new THREE.MeshStandardMaterial({ color: 0xdde1e6, metalness: 1, roughness: 0.38, roughnessMap: rough }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf3c56b, metalness: 1, roughness: 0.2 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, metalness: 1, roughness: 0.14 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd8b064, metalness: 1, roughness: 0.3 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3a4049, metalness: 1, roughness: 0.38 }),
  };
  const lineMat = new THREE.LineBasicMaterial({ color: INK.clone(), transparent: true, opacity: 0, depthWrite: false });
  const pieces = [];      // { obj, dir: Vector3 } – how each piece travels in the exploded view
  const meshes = [];

  const piece = (name, dir) => {
    const g = new THREE.Group(); g.name = name; group.add(g);
    const p = { name, obj: g, dir: new THREE.Vector3(...dir), home: new THREE.Vector3() };
    pieces.push(p); return g;
  };
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, edges = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); meshes.push(m);
    if (edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), lineMat); m.add(e); }
    return m;
  };

  /* --- body: walls + floor, one billet --- */
  const body = piece('body', [0, 0, 0]);
  const outline = roundRect(new THREE.Shape(), -L / 2, -W / 2, L, W, 0.06);
  for (const cx of CAV_X) for (const cz of CAV_Z) {
    outline.holes.push(roundRect(new THREE.Path(), cx - PX / 2, cz - PZ / 2, PX, PZ, 0.09));
  }
  const wallGeo = new THREE.ExtrudeGeometry(outline, { depth: H, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
  wallGeo.rotateX(-Math.PI / 2);                       // shape plane → XZ, extrusion → +Y
  add(body, wallGeo, mats.alu);
  add(body, new THREE.BoxGeometry(L, BASE, W), mats.alu, 0, -BASE / 2, 0);

  /* --- heat sink fins --- */
  const fins = piece('fins', [0, -0.85, 0]);
  const finGeo = new THREE.BoxGeometry(L, 0.44, 0.04);
  for (let i = 0; i < 15; i++) add(fins, finGeo, mats.alu, 0, -BASE - 0.22, -W / 2 + 0.06 + i * ((W - 0.12) / 14));

  /* --- resonator posts (silver plated) --- */
  const posts = piece('posts', [0, 0.5, 0]);
  const postGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.42, 28);
  for (const cx of CAV_X) for (const cz of CAV_Z) add(posts, postGeo, mats.silver, cx, 0.21, cz);

  /* --- cover with screw + tuning holes --- */
  const lid = piece('lid', [0, 1.05, 0]);
  const lidShape = roundRect(new THREE.Shape(), -L / 2, -W / 2, L, W, 0.06);
  const hole = (x, z, r) => { const p = new THREE.Path(); p.absarc(x, z, r, 0, Math.PI * 2, true); lidShape.holes.push(p); };
  for (const x of SCREW_X) for (const z of SCREW_Z) hole(x, z, 0.04);
  for (const cx of CAV_X) for (const cz of CAV_Z) hole(cx, cz, 0.05);
  const lidGeo = new THREE.ExtrudeGeometry(lidShape, { depth: LID, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 10 });
  lidGeo.rotateX(-Math.PI / 2);
  const lidMesh = add(lid, lidGeo, mats.alu, 0, H + 0.004, 0);

  /* --- cover screws --- */
  const screws = piece('screws', [0, 1.85, 0]);
  const headGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.05, 6);
  const shaftGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.3, 10);
  for (const x of SCREW_X) for (const z of SCREW_Z) {
    add(screws, headGeo, mats.steel, x, H + LID + 0.03, -z);
    add(screws, shaftGeo, mats.steel, x, H + LID - 0.14, -z, false);
  }

  /* --- tuning screws (brass) --- */
  const tuners = piece('tuners', [0, 1.45, 0]);
  const nutGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 6);
  const tuneGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.34, 12);
  for (const cx of CAV_X) for (const cz of CAV_Z) {
    add(tuners, nutGeo, mats.brass, cx, H + LID + 0.03, -cz);
    add(tuners, tuneGeo, mats.brass, cx, H + LID + 0.05, -cz, false);
  }

  /* --- coaxial connectors (gold plated), input and output --- */
  const connector = (sign, z) => {
    const g = piece(sign < 0 ? 'connIn' : 'connOut', [sign * 0.95, 0, 0]);
    const x0 = sign * L / 2; const y = H * 0.5;
    const rot = (m) => { m.rotation.z = Math.PI / 2; return m; };
    add(g, new THREE.BoxGeometry(0.045, 0.36, 0.36), mats.gold, x0 + sign * 0.0225, y, z);
    rot(add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.1, 6), mats.gold, x0 + sign * 0.095, y, z));
    rot(add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.3, 24), mats.gold, x0 + sign * 0.29, y, z));
    rot(add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.12, 10), mats.silver, x0 + sign * 0.46, y, z, false));
    const fl = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8);
    for (const dy of [-0.13, 0.13]) for (const dz of [-0.13, 0.13]) rot(add(g, fl, mats.steel, x0 + sign * 0.05, y + dy, z + dz, false));
  };
  connector(-1, -CAV_Z[1]);
  connector(1, -CAV_Z[0]);

  // centre the assembly vertically around the origin
  group.position.y = -0.05;
  const inner = new THREE.Group(); inner.add(group);

  const api = {
    object: inner, group, pieces, mats, lineMat, meshes, lid, lidMesh, lidTopY: H + LID + 0.004,
    byName: Object.fromEntries(pieces.map((p) => [p.name, p])),
    // points the assembly-drawing balloons attach to: [item no., label, piece, local position]
    callouts: [
      [1, 'Filter body', 'body', [L / 2 - 0.25, H * 0.45, W / 2]],
      [2, 'Cover', 'lid', [-L / 2 + 0.3, H + 0.08, W / 2 - 0.25]],
      [3, 'Heat sink', 'fins', [-L / 2 + 0.5, -0.4, W / 2 - 0.06]],
      [4, 'Resonator', 'posts', [CAV_X[2], 0.42, -CAV_Z[0]]],
      [5, 'Tuning screw', 'tuners', [CAV_X[0], H + 0.3, CAV_Z[0]]],
      [6, 'Connector', 'connOut', [L / 2 + 0.5, H * 0.5, -CAV_Z[0]]],
    ],
    setExplode(e) { for (const p of pieces) p.obj.position.copy(p.dir).multiplyScalar(e); },
    // 0 = solid metal, 1 = blueprint (edges only, faint ghost of the solid)
    setWire(w, lineAlpha = 1, blue = 1) {
      lineMat.opacity = w * lineAlpha;
      lineMat.color.copy(INK).lerp(WHITE, blue);
      for (const m of meshes) m.castShadow = w < 0.5;
      const solid = 1 - w * 0.93;
      for (const k in mats) {
        const m = mats[k];
        const tr = w > 0.01;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        m.opacity = solid; m.depthWrite = w < 0.6;
      }
    },
  };
  return api;
}
