// Manufacturing page: one part followed through the five capabilities.
//   raw        → bar stock in aluminium, brass and copper
//   machining  → an end mill cutting the cavity pockets, chips flying
//   treat      → the surface finish cycles through the listed treatments
//   coat       → the plating cycles through the listed coatings
//   mark       → a laser writes the markings on the cover

import * as THREE from 'three';
import { addDust, addPlate, damp, smooth, CYAN } from './core.js';
import { buildPart, L, W, TOP, CAV_X, CAV_Z, POCKET } from './part.js';

const DESK = {
  intro:     { x: 2.4,  y: 0.1,  s: 1.0,  rx: 0.38, sp: 0.2 },
  raw:       { x: 2.1,  y: 0.0,  s: 1.0,  rx: 0.38, sp: 0.2 },
  machining: { x: -2.1, y: 0.1,  s: 1.05, rx: 0.62, sp: 0.07 },
  treat:     { x: 2.1,  y: 0.1,  s: 1.0,  rx: 0.42, sp: 0.3 },
  coat:      { x: -2.1, y: 0.1,  s: 1.0,  rx: 0.42, sp: 0.3 },
  mark:      { x: 2.0,  y: 0.0,  s: 1.05, rx: 0.95, sp: 0.0 },
  outro:     { x: 0.0,  y: 0.4,  s: 0.0,  rx: 0.5,  sp: 0.1 },
  cta:       { x: 0.0,  y: 0.0,  s: 1.3,  rx: 0.5,  sp: 0.12 },
};
const MOB = Object.fromEntries(Object.entries(DESK).map(([k, v]) => [k, { ...v, x: 0, y: k === 'cta' ? 0 : 1.6, s: v.s * (k === 'cta' ? 0.62 : 0.52) }]));

const F = (hex, m, r) => ({ c: new THREE.Color(hex), m, r });
const ALU = F(0xb9c1cb, 1, 0.5);
const TREATS = [
  ['Conversion coating', F(0xd9cf8e, 0.9, 0.42)],
  ['Powder coat painting', F(0x1b55d6, 0.0, 0.5)],
  ['Bead blasting', F(0xc3c8ce, 1, 0.78)],
  ['Hair brush finish', F(0xdfe4ea, 1, 0.3)],
];
const COATS = [
  ['Gold', F(0xf3c56b, 1, 0.18)],
  ['Silver', F(0xf6f6f2, 1, 0.1)],
  ['Tri-metal', F(0xcfd0cb, 1, 0.24)],
  ['Nickel', F(0xcbbfa6, 1, 0.2)],
  ['Anodizing', F(0x14171c, 0.75, 0.42)],
];
const BLACK = COATS[4][1];

/* ---------- bar stock ---------- */
function buildStock() {
  const g = new THREE.Group();
  const mk = (hex, r) => new THREE.MeshStandardMaterial({ color: hex, metalness: 1, roughness: r });
  const alu = mk(0xd3d9e0, 0.36); const brass = mk(0xd8b064, 0.28); const copper = mk(0xd98a5f, 0.26);
  const len = 3.4;
  // extruded aluminium heat-sink profile
  const s = new THREE.Shape();
  s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0.6, 0.12);
  for (let i = 0; i < 7; i++) { const x = 0.6 - i * (1.2 / 6.6); s.lineTo(x, 0.12); s.lineTo(x, 0.62); s.lineTo(x - 0.06, 0.62); s.lineTo(x - 0.06, 0.12); }
  s.lineTo(-0.6, 0.12); s.lineTo(-0.6, 0);
  const ext = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); ext.translate(0, 0, -len / 2); ext.rotateY(Math.PI / 2);
  const a = new THREE.Mesh(ext, alu); a.position.set(0, -0.75, 0.55); g.add(a);
  // rolled flat section, aluminium
  const flat = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.9), alu); flat.position.set(0, -0.67, -0.75); g.add(flat);
  // brass: hex bar + rectangular bar
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, len, 6), brass); hex.rotation.z = Math.PI / 2; hex.position.set(0.1, 0.02, -0.55); g.add(hex);
  const rect = new THREE.Mesh(new THREE.BoxGeometry(len, 0.34, 0.5), brass); rect.position.set(-0.15, -0.05, 0.25); g.add(rect);
  // copper: round bars
  const rod = new THREE.CylinderGeometry(0.2, 0.2, len, 40);
  for (const [x, y, z] of [[0.2, 0.42, 0.05], [-0.1, 0.42, -0.42], [0.05, 0.78, -0.19]]) {
    const m = new THREE.Mesh(rod, copper); m.rotation.z = Math.PI / 2; m.position.set(x, y, z); g.add(m);
  }
  return g;
}

/* ---------- laser marking artwork (drawn progressively) ---------- */
function buildMarking() {
  const w = 1024; const h = Math.round(w * (W / L));
  const full = document.createElement('canvas'); full.width = w; full.height = h;
  const g = full.getContext('2d');
  g.strokeStyle = g.fillStyle = '#f4f7fa'; g.lineWidth = 3; g.textBaseline = 'middle';
  g.strokeRect(34, 34, w - 68, h - 68);
  g.font = '800 58px Archivo, Arial, sans-serif'; g.textAlign = 'left';
  g.fillText('PROGRESSIVE INDUSTRIES', 70, 122);
  g.font = '500 27px "JetBrains Mono", monospace';
  g.fillText('PRECISION MACHINED COMPONENTS', 72, 180);
  g.fillText('CHENNAI · INDIA', 72, h - 80);
  g.textAlign = 'right'; g.fillText('ISO 9001:2015', w - 70, h - 80);
  g.font = '500 24px "JetBrains Mono", monospace'; g.textAlign = 'center';
  CAV_X.forEach((cx, i) => CAV_Z.forEach((cz, j) => {
    const px = (cx / L + 0.5) * w; const py = (cz / W + 0.5) * h;
    if (j === 0 && py < 230) return;
    g.beginPath(); g.arc(px, py, 44, 0, Math.PI * 2); g.stroke();
    g.fillText(`T${i + 1 + j * 3}`, px, py + 66);
  }));
  // a small data-matrix style block
  const bx = w - 190; const by = 76; const n = 10; const c = 11;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i === 0 || j === n - 1 || ((i * 7 + j * 13 + i * j) % 3 === 0)) g.fillRect(bx + i * c, by + j * c, c - 1, c - 1);

  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(L, W), mat);
  mesh.rotation.x = -Math.PI / 2;
  let last = -1;
  return {
    mesh, mat,
    draw(p) {
      const px = Math.round(p * w);
      if (px === last) return; last = px;
      ctx.clearRect(0, 0, w, h);
      if (px > 0) ctx.drawImage(full, 0, 0, px, h, 0, 0, px, h);
      tex.needsUpdate = true;
    },
  };
}

export function create(stage) {
  const part = buildPart();
  const rig = new THREE.Group(); const spin = new THREE.Group();
  spin.add(part.object); rig.add(spin); stage.scene.add(rig);
  const stockRig = new THREE.Group(); const stock = buildStock(); stockRig.add(stock); stage.scene.add(stockRig);
  const plate = addPlate(stage); const dust = addDust(stage, stage.coarse ? 200 : 420);

  // every "body-coloured" piece shares part.mats.alu → retinting it refinishes the part
  const finish = part.mats.alu;
  const target = { c: new THREE.Color(), m: 1, r: 0.4 };

  /* --- cutting tool + chips --- */
  const tool = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 1, roughness: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1f26, metalness: 1, roughness: 0.4 });
  const cutter = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.7, 6), steel); cutter.position.y = 0.35;
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.5, 28), dark); holder.position.y = 0.95;
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.4, 28), dark); spindle.position.y = 1.9;
  tool.add(cutter, holder, spindle); part.group.add(tool);

  const N = 160;
  const chipPos = new Float32Array(N * 3); const chipVel = new Float32Array(N * 3); const chipLife = new Float32Array(N);
  const chipGeo = new THREE.BufferGeometry();
  chipGeo.setAttribute('position', new THREE.BufferAttribute(chipPos, 3));
  chipGeo.setAttribute('life', new THREE.BufferAttribute(chipLife, 1));
  const chipMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: 1 }, uAlpha: { value: 0 } },
    vertexShader: /* glsl */`attribute float life; varying float vL; uniform float uScale;
      void main(){ vL = life; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (2.0 + 7.0 * life) * uScale * (9.0 / -mv.z); }`,
    fragmentShader: /* glsl */`varying float vL; uniform float uAlpha;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        vec3 c = mix(vec3(1.0,0.35,0.08), vec3(1.0,0.9,0.6), vL); gl_FragColor = vec4(c * 2.4, smoothstep(0.5,0.0,d) * vL * uAlpha); }`,
  });
  const chips = new THREE.Points(chipGeo, chipMat); chips.frustumCulled = false; part.group.add(chips);
  let chipI = 0;

  /* --- laser --- */
  const marking = buildMarking(); marking.mesh.position.y = part.lidTopY + 0.006; part.lid.add(marking.mesh);
  const laser = new THREE.Group(); part.lid.add(laser);
  const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.25, 0.12).multiplyScalar(3), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), beamMat);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), beamMat);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.5), dark);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.14, 20), steel);
  laser.add(beam, spot, head, lens);

  /* --- readouts in the page --- */
  const out = { treat: document.querySelector('[data-readout="treat"]'), coat: document.querySelector('[data-readout="coat"]') };
  const shown = { treat: -1, coat: -1 };
  const label = (key, i, list) => { if (shown[key] !== i) { shown[key] = i; if (out[key]) out[key].textContent = list[i][0]; } };

  const s = {}; const cur = { x: 0, y: 0, s: 1, rx: 0.4 }; let first = true; let angle = -0.6;
  const tip = new THREE.Vector3();
  const hide = ['lid', 'screws', 'tuners', 'posts', 'connIn', 'connOut'];

  return {
    update(st, dt, t) {
      st.blend(st.mobile ? MOB : DESK, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k of ['x', 'y', 's', 'rx']) cur[k] = damp(cur[k], s[k], 5, dt);
      const wRaw = st.weight('raw') + st.weight('intro'); const wMach = st.weight('machining');
      const wTreat = st.weight('treat'); const wCoat = st.weight('coat'); const wMark = st.weight('mark');

      /* placement */
      const markTurn = smooth(wMark);
      angle += dt * s.sp;
      const settled = Math.round(angle / Math.PI) * Math.PI + 0.42;   // face the camera for marking
      rig.position.set(cur.x, cur.y, 0);
      rig.scale.setScalar(Math.max(0.0001, cur.s * smooth(1 - wRaw)));
      rig.rotation.x = cur.rx - st.pointer.y * 0.12;
      spin.rotation.y = THREE.MathUtils.lerp(angle, settled, markTurn) + st.pointer.x * 0.25;
      rig.visible = wRaw < 0.995 && cur.s > 0.01;

      stockRig.visible = wRaw > 0.005;
      stockRig.position.set(cur.x, cur.y, 0);
      stockRig.scale.setScalar(Math.max(0.0001, (st.mobile ? 0.55 : 0.95) * smooth(wRaw)));
      stockRig.rotation.set(0.42 - st.pointer.y * 0.12, -0.6 + Math.sin(t * 0.3) * 0.35 + st.pointer.x * 0.25, 0);

      /* assembly: during machining only the billet (and its fins) exists */
      const asm = smooth(1 - wMach - wRaw);
      part.setExplode((1 - asm) * 0.9);
      for (const n of hide) { const o = part.byName[n].obj; o.visible = asm > 0.02; o.scale.setScalar(Math.max(0.001, asm)); }

      /* machining */
      tool.visible = wMach > 0.02;
      if (tool.visible) {
        const cyc = t * 0.22; const idx = Math.floor(cyc) % 6; const u = (cyc % 1);
        const cx = CAV_X[idx % 3]; const cz = CAV_Z[Math.floor(idx / 3)];
        const hx = POCKET.x / 2 - 0.1; const hz = POCKET.z / 2 - 0.1;
        // trace the pocket wall, with a plunge at the start and a retract at the end
        const a = u * Math.PI * 4;
        const sq = (v) => Math.max(-1, Math.min(1, v * 1.35));
        const plunge = smooth(u / 0.08) * (1 - smooth((u - 0.92) / 0.08));
        tool.position.set(cx + sq(Math.cos(a)) * hx, TOP - 0.34 * plunge + 0.5 * (1 - plunge) + (1 - smooth(wMach)) * 1.6, cz + sq(Math.sin(a)) * hz);
        cutter.rotation.y = t * 40;
        // spawn chips at the cutting edge
        if (plunge > 0.6 && wMach > 0.4) for (let k = 0; k < 3; k++) {
          const i = chipI = (chipI + 1) % N; tip.copy(tool.position); tip.y = TOP - 0.05;
          chipPos.set([tip.x, tip.y, tip.z], i * 3);
          const ang = Math.random() * Math.PI * 2; const sp = 0.6 + Math.random() * 1.6;
          chipVel.set([Math.cos(ang) * sp, 1.4 + Math.random() * 1.8, Math.sin(ang) * sp], i * 3);
          chipLife[i] = 1;
        }
      }
      for (let i = 0; i < N; i++) {
        if (chipLife[i] <= 0) continue;
        chipLife[i] = Math.max(0, chipLife[i] - dt * 1.4);
        chipVel[i * 3 + 1] -= 5.5 * dt;
        chipPos[i * 3] += chipVel[i * 3] * dt; chipPos[i * 3 + 1] += chipVel[i * 3 + 1] * dt; chipPos[i * 3 + 2] += chipVel[i * 3 + 2] * dt;
      }
      chipGeo.attributes.position.needsUpdate = true; chipGeo.attributes.life.needsUpdate = true;
      chipMat.uniforms.uAlpha.value = 1; chipMat.uniforms.uScale.value = st.renderer.getPixelRatio();

      /* finish */
      const ti = Math.floor(t / 2.4) % TREATS.length; const ci = Math.floor(t / 2.4) % COATS.length;
      label('treat', ti, TREATS); label('coat', ci, COATS);
      const others = Math.max(0, 1 - wTreat - wCoat - wMark);
      target.c.setRGB(0, 0, 0); target.m = 0; target.r = 0;
      for (const [f, wgt] of [[ALU, others], [TREATS[ti][1], wTreat], [COATS[ci][1], wCoat], [BLACK, wMark]]) {
        target.c.r += f.c.r * wgt; target.c.g += f.c.g * wgt; target.c.b += f.c.b * wgt; target.m += f.m * wgt; target.r += f.r * wgt;
      }
      const kf = 1 - Math.exp(-6 * dt);
      finish.color.lerp(target.c, kf); finish.metalness = damp(finish.metalness, target.m, 6, dt); finish.roughness = damp(finish.roughness, target.r, 6, dt);

      /* laser marking */
      const on = wMark > 0.5;
      const loop = (t % 11) / 11; const p = Math.min(1, loop / 0.72);   // write, hold, restart
      marking.draw(on ? p : 0);
      marking.mat.opacity = smooth(wMark * 1.4);
      laser.visible = wMark > 0.05;
      if (laser.visible) {
        const writing = on && p < 1;
        const lx = -L / 2 + 0.06 + p * (L - 0.12); const lz = Math.sin(t * 46) * (W / 2 - 0.08);
        const y0 = part.lidTopY + 0.02; const y1 = y0 + 1.7;
        head.position.set(lx, y1 + 0.24, 0); lens.position.set(lx, y1, 0);
        beam.position.set(lx, (y0 + y1) / 2, lz * 0.5); beam.scale.y = Math.hypot(y1 - y0, lz);
        beam.rotation.x = Math.atan2(lz, y1 - y0) * -1;
        spot.position.set(lx, y0, lz);
        beamMat.opacity = writing ? 0.9 * smooth(wMark) : 0;
        head.scale.setScalar(smooth(wMark)); lens.scale.setScalar(smooth(wMark));
      }

      plate.mesh.position.set(cur.x, cur.y - 1.5 * Math.max(0.5, cur.s), 0);
      plate.mat.uniforms.uAlpha.value = smooth(1 - st.weight('outro') - st.weight('cta') * 0.4);
      plate.mat.uniforms.uTime.value = t;
      dust.update(t);
      st.camera.position.x = st.pointer.x * 0.16; st.camera.position.y = st.pointer.y * 0.1; st.camera.lookAt(0, 0, 0);
    },
  };
}
