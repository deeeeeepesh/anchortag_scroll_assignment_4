// Quality page: the part under inspection. A scan line sweeps the part the
// way the vision measuring system does, dimension lines frame it like a
// drawing, and a touch probe steps from feature to feature.

import * as THREE from 'three';
import { addDust, addPlate, damp, smooth, CYAN } from './core.js';
import { buildPart, L, W, SCREW_X, SCREW_Z } from './part.js';

const DESK = {
  hero:  { x: 2.3,  y: 0.15, s: 1.0,  rx: 0.5,  w: 0.55, la: 1,   scan: 1,   probe: 0 },
  scan:  { x: 2.6,  y: 0.0,  s: 1.25, rx: 0.6,  w: 0.8,  la: 0.9, scan: 1,   probe: 0 },
  probe: { x: 0.0,  y: 0.0,  s: 1.6,  rx: 0.75, w: 1.0,  la: 0.4, scan: 0.3, probe: 1 },
  cta:   { x: 0.0,  y: 0.0,  s: 1.35, rx: 0.55, w: 0.7,  la: 0.7, scan: 1,   probe: 1 },
};
const MOB = Object.fromEntries(Object.entries(DESK).map(([k, v]) => [k, { ...v, x: 0, y: k === 'hero' || k === 'scan' ? 1.5 : 0, s: v.s * 0.55 }]));

function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = '500 34px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#19c3ea'; g.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
  s.scale.set(0.8, 0.2, 1); return s;
}

export function create(stage) {
  const part = buildPart();
  const rig = new THREE.Group(); const spin = new THREE.Group();
  spin.add(part.object); rig.add(spin); stage.scene.add(rig);

  /* --- scan band: patch the metal shader so a light line travels over the surface --- */
  const scan = { uScan: { value: 0 }, uScanOn: { value: 1 } };
  for (const k in part.mats) {
    const m = part.mats[k];
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uScan = scan.uScan; sh.uniforms.uScanOn = scan.uScanOn;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform float uScan; uniform float uScanOn;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat band = smoothstep(0.09, 0.0, abs(vObj.x - uScan)); totalEmissiveRadiance += vec3(0.15, 1.0, 0.75) * band * 2.5 * uScanOn; diffuseColor.a = max(diffuseColor.a, band * uScanOn);');
    };
  }
  const planeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 1.0, 0.7), transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), planeMat); plane.rotation.y = Math.PI / 2;
  stage.scene.add(plane);

  /* --- dimension lines (drawn in the part's own space) --- */
  const dimMat = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.9, depthTest: false });
  const pts = [];
  const seg = (a, b) => pts.push(...a, ...b);
  const y0 = -0.75; const off = 0.45; const tk = 0.08;
  // length
  seg([-L / 2, y0, W / 2 + off], [L / 2, y0, W / 2 + off]);
  seg([-L / 2, y0, W / 2 + 0.1], [-L / 2, y0, W / 2 + off + tk]); seg([L / 2, y0, W / 2 + 0.1], [L / 2, y0, W / 2 + off + tk]);
  // width
  seg([L / 2 + off + 0.35, y0, -W / 2], [L / 2 + off + 0.35, y0, W / 2]);
  seg([L / 2 + 0.1, y0, -W / 2], [L / 2 + off + 0.35 + tk, y0, -W / 2]); seg([L / 2 + 0.1, y0, W / 2], [L / 2 + off + 0.35 + tk, y0, W / 2]);
  // height
  seg([-L / 2 - off - 0.35, -0.63, W / 2], [-L / 2 - off - 0.35, 0.63, W / 2]);
  seg([-L / 2 - 0.1, -0.63, W / 2], [-L / 2 - off - 0.35 - tk, -0.63, W / 2]); seg([-L / 2 - 0.1, 0.63, W / 2], [-L / 2 - off - 0.35 - tk, 0.63, W / 2]);
  const dimGeo = new THREE.BufferGeometry(); dimGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const dims = new THREE.LineSegments(dimGeo, dimMat); part.group.add(dims);
  const labels = [
    [label('160.00'), [0, y0, W / 2 + off + 0.22]],
    [label('100.00'), [L / 2 + off + 0.75, y0, 0]],
    [label('63.00'), [-L / 2 - off - 0.8, 0, W / 2]],
  ];
  for (const [s, p] of labels) { s.position.set(...p); part.group.add(s); }

  /* --- touch probe --- */
  const probe = new THREE.Group(); part.group.add(probe);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8c0ca, metalness: 1, roughness: 0.25 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x1b1f26, metalness: 1, roughness: 0.4 });
  const ruby = new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff1133, emissiveIntensity: 1.6, roughness: 0.15 });
  const stylus = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 8), steel); stylus.position.y = 0.4;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 20), ruby); ball.position.y = 0.05;
  const bodyP = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.5, 20), darkM); bodyP.position.y = 1.0;
  const quill = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), darkM); quill.position.y = 1.95;
  probe.add(stylus, ball, bodyP, quill);
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.25, 0.35).multiplyScalar(2), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), ringMat); ring.rotation.x = -Math.PI / 2; part.group.add(ring);
  const targets = [];
  for (const z of SCREW_Z) for (const x of (z === 0 ? [...SCREW_X].reverse() : SCREW_X)) targets.push(new THREE.Vector3(x, part.lidTopY + 0.06, z));
  let ti = 0; let phase = 0; let ping = 1;
  const from = targets[0].clone(); const pos = targets[0].clone();

  const plate = addPlate(stage); const dust = addDust(stage, stage.coarse ? 200 : 420);
  const s = {}; const cur = { x: 0, y: 0, s: 1, rx: 0.5, w: 0.5, la: 1, scan: 1, probe: 0 }; let first = true;

  return {
    update(st, dt, t) {
      st.blend(st.mobile ? MOB : DESK, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k in cur) cur[k] = damp(cur[k], s[k], 5, dt);

      rig.position.set(cur.x, cur.y, 0); rig.scale.setScalar(cur.s);
      rig.rotation.x = cur.rx - st.pointer.y * 0.14;
      spin.rotation.y = -0.55 + Math.sin(t * 0.22) * 0.4 + st.pointer.x * 0.3;
      part.setWire(cur.w, cur.la);
      dimMat.opacity = 0.85 * cur.la;
      for (const [sp] of labels) sp.material.opacity = cur.la;

      // scan sweep, in world space so the light plane and the surface band agree
      const sweep = Math.sin(t * 0.8) * (2.1 * cur.s);
      scan.uScan.value = cur.x + sweep; scan.uScanOn.value = cur.scan;
      plane.position.set(cur.x + sweep, cur.y, 0); plane.scale.setScalar(cur.s); planeMat.opacity = 0.07 * cur.scan;

      // probe: travel → touch → retract
      phase += dt * 1.1;
      const target = targets[ti];
      if (phase < 1) { pos.lerpVectors(from, target, smooth(phase)); pos.y = target.y + 0.45; }
      else if (phase < 1.5) { pos.copy(target); pos.y = target.y + 0.45 * (1 - smooth((phase - 1) / 0.5)); if (phase > 1.45 && ping >= 1) { ping = 0; ring.position.set(target.x, part.lidTopY + 0.01, target.z); } }
      else if (phase < 2) { pos.copy(target); pos.y = target.y + 0.45 * smooth((phase - 1.5) / 0.5); }
      else { phase = 0; from.copy(target); from.y = target.y; ti = (ti + 1) % targets.length; }
      probe.position.copy(pos); probe.scale.setScalar(Math.max(0.001, smooth(cur.probe))); probe.visible = cur.probe > 0.02;
      ping = Math.min(1, ping + dt * 1.6);
      ring.scale.setScalar(0.05 + ping * 0.35); ringMat.opacity = (1 - ping) * cur.probe;

      plate.mesh.position.set(cur.x, cur.y - 1.2 * cur.s - 0.3, 0); plate.mat.uniforms.uTime.value = t; plate.mat.uniforms.uAlpha.value = 0.9;
      dust.update(t);
      st.camera.position.x = st.pointer.x * 0.16; st.camera.position.y = st.pointer.y * 0.1; st.camera.lookAt(0, 0, 0);
    },
  };
}
