// Parts gallery (and 404): a slow field of machined components drifting in
// depth: brackets, drilled plates, heat-sink extrusions, standoffs. The
// camera travels down through the field as the page scrolls.

import * as THREE from 'three';
import { addDust, damp } from './core.js';

function bracket() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(1.1, 0); s.lineTo(1.1, 0.16); s.lineTo(0.16, 0.16); s.lineTo(0.16, 0.9); s.lineTo(0, 0.9); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
  g.center(); return g;
}
function plate() {
  const s = new THREE.Shape();
  s.moveTo(-0.7, -0.45); s.lineTo(0.7, -0.45); s.lineTo(0.7, 0.45); s.lineTo(-0.7, 0.45); s.lineTo(-0.7, -0.45);
  for (const [x, y, r] of [[-0.52, -0.3, 0.07], [0.52, -0.3, 0.07], [-0.52, 0.3, 0.07], [0.52, 0.3, 0.07], [0, 0, 0.2]]) {
    const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 14 });
  g.center(); return g;
}
function heatsink() {
  const s = new THREE.Shape();
  s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0.6, 0.12);
  for (let i = 0; i < 8; i++) { const x = 0.6 - i * (1.2 / 7.5); s.lineTo(x, 0.12); s.lineTo(x, 0.55); s.lineTo(x - 0.055, 0.55); s.lineTo(x - 0.055, 0.12); }
  s.lineTo(-0.6, 0.12); s.lineTo(-0.6, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: false });
  g.center(); return g;
}
function panel() {
  const s = new THREE.Shape();
  s.moveTo(-0.9, -0.3); s.lineTo(0.9, -0.3); s.lineTo(0.9, 0.3); s.lineTo(-0.9, 0.3); s.lineTo(-0.9, -0.3);
  for (let i = 0; i < 5; i++) { const p = new THREE.Path(); const x = -0.6 + i * 0.3; p.moveTo(x - 0.09, -0.12); p.lineTo(x - 0.09, 0.12); p.lineTo(x + 0.09, 0.12); p.lineTo(x + 0.09, -0.12); p.lineTo(x - 0.09, -0.12); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  g.center(); return g;
}

export function create(stage) {
  const M = (hex, m, r) => new THREE.MeshStandardMaterial({ color: hex, metalness: m, roughness: r });
  const kinds = [
    [bracket(), M(0xd3d9e0, 1, 0.36)],                                   // brackets & clamps
    [plate(), M(0xf3c56b, 1, 0.2)],                                      // electroplated parts
    [heatsink(), M(0x1a1d22, 0.8, 0.42)],                                // extruded heat sinks
    [panel(), M(0x1b55d6, 0.05, 0.48)],                                  // powder coated / panels
    [new THREE.CylinderGeometry(0.16, 0.16, 0.7, 6), M(0xd8b064, 1, 0.28)], // turned standoffs
  ];
  const per = stage.coarse ? 7 : 13;
  const root = new THREE.Group(); stage.scene.add(root);
  const items = [];
  const dummy = new THREE.Object3D();
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (const [geo, mat] of kinds) {
    const mesh = new THREE.InstancedMesh(geo, mat, per); mesh.frustumCulled = false; root.add(mesh);
    for (let i = 0; i < per; i++) {
      // keep the centre column a little clearer so the headline stays readable
      let x = rnd(-9, 9); if (Math.abs(x) < 1.6) x += Math.sign(x || 1) * 1.8;
      items.push({ mesh, i, p: new THREE.Vector3(x, rnd(-20, 5), rnd(-11, 2.5)), r: new THREE.Euler(rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)), v: new THREE.Vector3(rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.2, 0.2)), s: rnd(0.55, 1.25), f: rnd(0, 6.3) });
    }
  }
  const dust = addDust(stage, stage.coarse ? 200 : 520, [20, 14, 12]);
  let camY = 0;

  return {
    update(st, dt, t) {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const prog = scrollY / max;
      camY = damp(camY, -prog * 13, 4, dt);
      for (const it of items) {
        dummy.position.set(it.p.x + Math.sin(t * 0.2 + it.f) * 0.3, it.p.y + Math.cos(t * 0.17 + it.f) * 0.35, it.p.z);
        dummy.rotation.set(it.r.x + t * it.v.x, it.r.y + t * it.v.y, it.r.z + t * it.v.z);
        dummy.scale.setScalar(it.s * (st.mobile ? 0.7 : 1));
        dummy.updateMatrix(); it.mesh.setMatrixAt(it.i, dummy.matrix);
      }
      root.children.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
      dust.points.position.y = camY; dust.update(t);
      st.camera.position.set(st.pointer.x * 0.5, camY + st.pointer.y * 0.3, 10);
      st.camera.lookAt(st.pointer.x * 0.15, camY, 0);
    },
  };
}
