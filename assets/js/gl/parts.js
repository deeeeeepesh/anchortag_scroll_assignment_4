/* Procedural geometry for the kinds of components Progressive Industries
   actually machines: extruded heat sinks, RF enclosures, brackets, rolled /
   extruded profiles. Everything is generated in code so the site ships with
   no model files and no asset pipeline. */
import * as THREE from 'three';

/* ---------- Textures ------------------------------------------------------ */

/** Brushed-metal roughness map: fine horizontal streaks with light noise. */
export function brushedTexture(size = 512, strength = 0.55) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8c8c8c';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 6; i++) {
    const y = Math.random() * size;
    const len = 40 + Math.random() * size;
    const x = Math.random() * size - len / 2;
    const g = 110 + Math.random() * 90;
    ctx.strokeStyle = `rgba(${g},${g},${g},${0.08 + Math.random() * 0.18 * strength})`;
    ctx.lineWidth = 0.5 + Math.random() * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (Math.random() - 0.5) * 1.5); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/* ---------- Materials ----------------------------------------------------- */

export function makeMaterials() {
  const brushed = brushedTexture();
  const brushedY = brushed.clone(); brushedY.rotation = Math.PI / 2; brushedY.needsUpdate = true;

  const aluminium = new THREE.MeshPhysicalMaterial({
    color: 0xaeb4bd, metalness: 1, roughness: 0.3, roughnessMap: brushed,
    clearcoat: 0.05, clearcoatRoughness: 0.4, envMapIntensity: 1.0,
  });
  const aluminiumDark = new THREE.MeshPhysicalMaterial({
    color: 0x8d949e, metalness: 1, roughness: 0.46, roughnessMap: brushedY, envMapIntensity: 0.8,
  });
  const powderCoat = new THREE.MeshPhysicalMaterial({
    color: 0x14171c, metalness: 0.15, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5,
  });
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xd9b25a, metalness: 1, roughness: 0.22, envMapIntensity: 1.1,
  });
  const anodised = new THREE.MeshPhysicalMaterial({
    color: 0x1a4a6e, metalness: 0.9, roughness: 0.36, roughnessMap: brushed, envMapIntensity: 0.9,
  });
  const accent = new THREE.MeshBasicMaterial({ color: 0x01b8dd, transparent: true, opacity: 0.9 });
  const wire = new THREE.MeshBasicMaterial({ color: 0x01b8dd, wireframe: true, transparent: true, opacity: 0.18 });
  return { aluminium, aluminiumDark, powderCoat, gold, anodised, accent, wire };
}

/* ---------- Parts --------------------------------------------------------- */

/** Extruded heat sink: base plate + N fins. Fins are separate meshes so they
    can be "exploded" by the scroll choreography. */
export function heatSink({ w = 3.2, d = 2.2, baseH = 0.28, finH = 1.15, fins = 13, finT = 0.075, material } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), material);
  base.position.y = baseH / 2;
  base.castShadow = base.receiveShadow = true;
  g.add(base);

  const finList = [];
  const span = w - finT * 2;
  for (let i = 0; i < fins; i++) {
    const x = -span / 2 + (span / (fins - 1)) * i;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(finT, finH, d * 0.94), material);
    fin.position.set(x, baseH + finH / 2, 0);
    fin.castShadow = fin.receiveShadow = true;
    fin.userData.rest = fin.position.clone();
    fin.userData.i = i;
    g.add(fin);
    finList.push(fin);
  }
  // mounting holes (dark discs) on the base
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, metalness: 0.6, roughness: 0.7 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, baseH + 0.01, 20), holeMat);
    h.position.set(sx * (w / 2 - 0.18), baseH / 2, sz * (d / 2 - 0.18));
    g.add(h);
  });
  g.userData.fins = finList;
  g.userData.base = base;
  g.userData.kind = 'heatsink';
  return g;
}

/** Round extruded heat sink: a core cylinder with radial fins. */
export function radialHeatSink({ r = 0.55, finLen = 0.9, h = 1.6, fins = 24, finT = 0.06, material } = {}) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), material);
  g.add(core);
  const finList = [];
  for (let i = 0; i < fins; i++) {
    const a = (i / fins) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(finLen, h * 0.96, finT), material);
    fin.position.set(Math.cos(a) * (r + finLen / 2 - 0.02), 0, Math.sin(a) * (r + finLen / 2 - 0.02));
    fin.rotation.y = -a;
    fin.userData.rest = fin.position.clone();
    fin.userData.a = a;
    g.add(fin);
    finList.push(fin);
  }
  // bore
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.4, h + 0.02, 32), new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.8 }));
  g.add(bore);
  g.userData.fins = finList;
  g.userData.kind = 'radial';
  return g;
}

/** RF / MF enclosure: a tray with a machined pocket and a lid hovering above. */
export function enclosure({ w = 2.6, d = 1.7, h = 0.6, wall = 0.12, material, pocketMaterial } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  body.position.y = h / 2;
  g.add(body);
  const pocket = new THREE.Mesh(
    new THREE.BoxGeometry(w - wall * 2, h - wall, d - wall * 2),
    pocketMaterial || new THREE.MeshStandardMaterial({ color: 0x2a2f37, metalness: 0.8, roughness: 0.55 }),
  );
  pocket.position.y = wall + (h - wall) / 2 + 0.002;
  g.add(pocket);
  // internal ribs inside the pocket
  const ribMat = material;
  for (let i = 1; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, h - wall - 0.04, d - wall * 2 - 0.02), ribMat);
    rib.position.set(-w / 2 + (w / 3) * i, wall + (h - wall) / 2, 0);
    g.add(rib);
  }
  // lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), material);
  lid.position.y = h + 0.45;
  lid.userData.rest = lid.position.clone();
  g.add(lid);
  // screw holes on lid
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.7 });
  const hole = new THREE.CylinderGeometry(0.045, 0.045, 0.08, 16);
  [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([sx, sz]) => {
    const m = new THREE.Mesh(hole, holeMat);
    m.position.set(sx * (w / 2 - 0.12), lid.position.y, sz * (d / 2 - 0.1));
    lid.add(m); m.position.y = 0;
  });
  g.userData.lid = lid;
  g.userData.kind = 'enclosure';
  return g;
}

/** L-bracket with slotted holes, made from an extruded 2D shape. */
export function bracket({ a = 1.4, b = 0.9, t = 0.1, depth = 0.7, material } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(a, 0); shape.lineTo(a, t); shape.lineTo(t, t); shape.lineTo(t, b); shape.lineTo(0, b); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
  geo.center();
  const m = new THREE.Mesh(geo, material);
  // holes as dark cylinders punched visually through the long leg
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.75 });
  const g = new THREE.Group();
  g.add(m);
  [0.3, 0.6].forEach((f) => {
    const hmesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, t + 0.02, 20), holeMat);
    hmesh.position.set(-a / 2 + a * f + 0.1, -b / 2 + t / 2, 0);
    g.add(hmesh);
  });
  g.userData.kind = 'bracket';
  return g;
}

/** Rolled / extruded profile: a U-channel or T-section along a length. */
export function profile({ kind = 'U', len = 3.4, size = 0.5, t = 0.07, material } = {}) {
  const s = new THREE.Shape();
  if (kind === 'U') {
    s.moveTo(-size / 2, 0); s.lineTo(size / 2, 0); s.lineTo(size / 2, size * 0.8); s.lineTo(size / 2 - t, size * 0.8);
    s.lineTo(size / 2 - t, t); s.lineTo(-size / 2 + t, t); s.lineTo(-size / 2 + t, size * 0.8); s.lineTo(-size / 2, size * 0.8); s.closePath();
  } else {
    s.moveTo(-size / 2, size); s.lineTo(size / 2, size); s.lineTo(size / 2, size - t); s.lineTo(t / 2, size - t);
    s.lineTo(t / 2, 0); s.lineTo(-t / 2, 0); s.lineTo(-t / 2, size - t); s.lineTo(-size / 2, size - t); s.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  geo.center();
  const m = new THREE.Mesh(geo, material);
  m.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.add(m);
  g.userData.kind = 'profile';
  return g;
}

/** Flat printed panel: plate with a row of rectangular cut-outs. */
export function panel({ w = 2.2, h = 1.2, t = 0.06, material } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2); shape.lineTo(w / 2, -h / 2); shape.lineTo(w / 2, h / 2); shape.lineTo(-w / 2, h / 2); shape.closePath();
  const holes = [];
  for (let i = 0; i < 4; i++) {
    const hx = -w / 2 + 0.3 + i * 0.5;
    const p = new THREE.Path();
    p.moveTo(hx, -0.18); p.lineTo(hx + 0.28, -0.18); p.lineTo(hx + 0.28, 0.18); p.lineTo(hx, 0.18); p.closePath();
    holes.push(p);
  }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    holes.push(new THREE.Path().absarc(sx * (w / 2 - 0.12), sy * (h / 2 - 0.12), 0.045, 0, Math.PI * 2, false));
  });
  shape.holes = holes;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  geo.center();
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, material));
  g.userData.kind = 'panel';
  return g;
}
