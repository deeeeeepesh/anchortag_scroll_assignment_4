// Home + About: the hero part. It assembles on load, turns slowly on a
// measuring plate, opens into an exploded view as you scroll, and dissolves
// into a blueprint drawing behind the content sections.

import * as THREE from 'three';
import { addDust, addPlate, damp, smooth } from './core.js';
import { buildPart } from './part.js';

// x/y: position, s: scale, e: explode amount, w: blueprint amount,
// la: blueprint line brightness, rx: tilt, sp: spin speed, pl: plate visibility
const TABLES = {
  home: {
    desk: {
      hero:    { x: 2.35, y: 0.25, s: 1.0,  e: 0.0,  w: 0, la: 1,    rx: 0.42, sp: 0.22, pl: 1 },
      explode: { x: 2.2,  y: 0.1,  s: 0.92, e: 1.0,  w: 0, la: 1,    rx: 0.3,  sp: 0.12, pl: 0.6 },
      wire:    { x: 0.0,  y: 0.0,  s: 1.9,  e: 0.45, w: 1, la: 0.35, rx: 0.6,  sp: 0.05, pl: 0 },
      cta:     { x: 0.0,  y: -0.1, s: 1.45, e: 0.25, w: 1, la: 0.55, rx: 0.5,  sp: 0.1,  pl: 0.5 },
    },
    mob: {
      hero:    { x: 0, y: 1.8, s: 0.54,  e: 0.0,  w: 0, la: 1,    rx: 0.45, sp: 0.22, pl: 0.8 },
      explode: { x: 0, y: 1.2,  s: 0.52, e: 0.9,  w: 0.5, la: 0.5, rx: 0.3,  sp: 0.12, pl: 0.4 },
      wire:    { x: 0, y: 0.0,  s: 0.95, e: 0.45, w: 1, la: 0.3,  rx: 0.6,  sp: 0.05, pl: 0 },
      cta:     { x: 0, y: 0.0,  s: 0.8,  e: 0.25, w: 1, la: 0.4,  rx: 0.5,  sp: 0.1,  pl: 0.3 },
    },
  },
  about: {
    desk: {
      hero:    { x: 2.3,  y: 0.2,  s: 0.95, e: 0.85, w: 0, la: 1,    rx: 0.34, sp: 0.16, pl: 0.9 },
      wire:    { x: -2.6, y: 0.0,  s: 1.5,  e: 0.4,  w: 1, la: 0.4,  rx: 0.6,  sp: 0.05, pl: 0 },
      explode: { x: 0.0,  y: 0.0,  s: 1.55, e: 1.0,  w: 1, la: 0.7,  rx: 0.4,  sp: 0.08, pl: 0.3 },
      cta:     { x: 0.0,  y: -0.1, s: 1.4,  e: 0.0,  w: 1, la: 0.55, rx: 0.5,  sp: 0.1,  pl: 0.5 },
    },
    mob: {
      hero:    { x: 0, y: 1.5, s: 0.55, e: 0.8, w: 0, la: 1,   rx: 0.4, sp: 0.16, pl: 0.7 },
      wire:    { x: 0, y: 0.0, s: 0.9,  e: 0.4, w: 1, la: 0.3, rx: 0.6, sp: 0.05, pl: 0 },
      explode: { x: 0, y: 0.0, s: 0.85, e: 1.0, w: 1, la: 0.5, rx: 0.4, sp: 0.08, pl: 0.2 },
      cta:     { x: 0, y: 0.0, s: 0.8,  e: 0.0, w: 1, la: 0.4, rx: 0.5, sp: 0.1,  pl: 0.3 },
    },
  },
};

export function create(stage, name) {
  const table = TABLES[name] || TABLES.home;
  const part = buildPart();
  const rig = new THREE.Group();          // position / scale / pointer tilt
  const spin = new THREE.Group();         // continuous rotation
  spin.add(part.object); rig.add(spin); stage.scene.add(rig);

  const plate = addPlate(stage);
  const dust = addDust(stage, stage.coarse ? 220 : 520);
  const s = {}; const cur = { x: 0, y: 0, s: 1, e: 0, w: 0, la: 1, rx: 0.4, pl: 1 };
  let angle = -0.7; let intro = 0; let first = true;

  return {
    update(st, dt, t) {
      st.blend(st.mobile ? table.mob : table.desk, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k of ['x', 'y', 's', 'e', 'w', 'la', 'rx', 'pl']) cur[k] = damp(cur[k], s[k], 5, dt);

      intro = Math.min(1, intro + dt / 2.6);                 // assemble-on-load
      const k = 1 - smooth(intro);
      angle += dt * s.sp + dt * k * 1.6;

      rig.position.set(cur.x, cur.y, 0);
      rig.scale.setScalar(cur.s * (1 - k * 0.12));
      rig.rotation.x = cur.rx - st.pointer.y * 0.16;
      rig.rotation.z = -st.pointer.x * 0.04;
      spin.rotation.y = angle + st.pointer.x * 0.35;
      part.object.position.y = Math.sin(t * 0.7) * 0.05;

      part.setExplode(cur.e + k * 1.35);
      part.setWire(cur.w, cur.la);

      plate.mesh.position.set(cur.x, cur.y - 1.15 * cur.s - 0.35, 0);
      plate.mat.uniforms.uAlpha.value = cur.pl * (1 - k);
      plate.mat.uniforms.uTime.value = t;
      dust.update(t);
      st.camera.position.x = st.pointer.x * 0.18; st.camera.position.y = st.pointer.y * 0.12;
      st.camera.lookAt(0, 0, 0);
    },
  };
}
