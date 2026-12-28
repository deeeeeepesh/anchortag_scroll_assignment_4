// Parts gallery (and 404): finished parts laid out in rows on the bench, the
// way a batch is set out for final inspection and photography. One group per
// family in the gallery. The view travels along the rows as the page scrolls.

import * as THREE from 'three';
import { damp, smooth, metal, paint } from './core.js';
import { buildPart } from './part.js';

const flat = (g) => { g.rotateX(-Math.PI / 2); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); return g; };
const stand = (g) => { g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); return g; };

function bracket() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(1.1, 0); s.lineTo(1.1, 0.14); s.lineTo(0.14, 0.14); s.lineTo(0.14, 0.8); s.lineTo(0, 0.8); s.lineTo(0, 0);
  return stand(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }));
}
function plate() {
  const s = new THREE.Shape();
  s.moveTo(-0.7, -0.45); s.lineTo(0.7, -0.45); s.lineTo(0.7, 0.45); s.lineTo(-0.7, 0.45); s.lineTo(-0.7, -0.45);
  for (const [x, y, r] of [[-0.52, -0.3, 0.07], [0.52, -0.3, 0.07], [-0.52, 0.3, 0.07], [0.52, 0.3, 0.07], [0, 0, 0.2]]) {
    const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p);
  }
  return flat(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 14 }));
}
function heatsink() {
  const s = new THREE.Shape();
  s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0.6, 0.12);
  for (let i = 0; i < 8; i++) { const x = 0.6 - i * (1.2 / 7.5); s.lineTo(x, 0.12); s.lineTo(x, 0.5); s.lineTo(x - 0.055, 0.5); s.lineTo(x - 0.055, 0.12); }
  s.lineTo(-0.6, 0.12); s.lineTo(-0.6, 0);
  return stand(new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: false }));
}
function panel() {
  const s = new THREE.Shape();
  s.moveTo(-0.9, -0.3); s.lineTo(0.9, -0.3); s.lineTo(0.9, 0.3); s.lineTo(-0.9, 0.3); s.lineTo(-0.9, -0.3);
  for (let i = 0; i < 5; i++) { const p = new THREE.Path(); const x = -0.6 + i * 0.3; p.moveTo(x - 0.09, -0.12); p.lineTo(x - 0.09, 0.12); p.lineTo(x + 0.09, 0.12); p.lineTo(x + 0.09, -0.12); p.lineTo(x - 0.09, -0.12); s.holes.push(p); }
  return flat(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }));
}
function enclosure() {
  const s = new THREE.Shape();
  s.moveTo(-0.6, -0.45); s.lineTo(0.6, -0.45); s.lineTo(0.6, 0.45); s.lineTo(-0.6, 0.45); s.lineTo(-0.6, -0.45);
  const p = new THREE.Path(); p.moveTo(-0.52, -0.37); p.lineTo(-0.52, 0.37); p.lineTo(0.52, 0.37); p.lineTo(0.52, -0.37); p.lineTo(-0.52, -0.37); s.holes.push(p);
  const g = flat(new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false }));
  return g;
}

// one row per gallery family: [geometry, material, footprint x, footprint z]
const ROWS = () => [
  [bracket(), metal(0xd3d9e0, 0.36), 1.1, 0.6],                 // brackets & clamps
  [enclosure(), metal(0xc9ced4, 0.42), 1.2, 0.9],               // RF/MF enclosures & covers
  [heatsink(), metal(0x1b1e23, 0.45, 0.8), 1.2, 1.0],           // aluminium extruded heat sinks
  [plate(), metal(0xf3c56b, 0.2), 1.4, 0.9],                    // high precision electroplated parts
  [enclosure(), paint(0x1b55d6, 0.5), 1.2, 0.9],                // powder coated enclosures
  [panel(), paint(0x23272d, 0.55), 1.8, 0.6],                   // printed panels
];

export function create(stage) {
  const rig = new THREE.Group(); stage.scene.add(rig);
  const bench = new THREE.Group(); rig.add(bench);
  const ground = stage.addGround(0);
  const cols = 4; const pitchX = 2.2; const pitchZ = 1.7;
  const dummy = new THREE.Object3D();
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  ROWS().forEach(([geo, mat], r) => {
    const m = new THREE.InstancedMesh(geo, mat, cols); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    for (let c = 0; c < cols; c++) {
      dummy.position.set((c - (cols - 1) / 2) * pitchX + rnd() * 0.08, 0, -r * pitchZ + rnd() * 0.08);
      dummy.rotation.set(0, rnd() * 0.12, 0); dummy.updateMatrix(); m.setMatrixAt(c, dummy.matrix);
    }
    bench.add(m);
  });
  const depth = 5 * pitchZ;

  // closing section: the assembly as a line drawing on blueprint
  const part = buildPart(); const spin = new THREE.Group(); spin.add(part.object); stage.scene.add(spin);
  let travel = 0;

  return {
    update(st, dt, t) {
      const wCta = st.weight('cta');
      st.setBlue(wCta);
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      travel = damp(travel, Math.min(1, scrollY / max * 1.6), 4, dt);

      const k = 1 - smooth(wCta);
      rig.visible = k > 0.01;
      rig.position.set(st.mobile ? 0 : 2.0, st.mobile ? 0.9 : -1.7, 0);
      rig.scale.setScalar((st.mobile ? 0.3 : 0.52) * Math.max(0.001, k));
      rig.rotation.y = -0.5 + st.pointer.x * 0.08;
      bench.position.z = -1 + travel * depth;
      ground.position.y = rig.position.y; ground.material.opacity = 0.24 * k;

      spin.visible = wCta > 0.01;
      spin.position.set(st.mobile ? 0 : 2.6, st.mobile ? 1.6 : -0.3, 0);
      spin.scale.setScalar((st.mobile ? 0.6 : 1.25) * smooth(wCta));
      spin.rotation.y = t * 0.1;
      part.setWire(1, 0.9, 1);

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
    },
  };
}
