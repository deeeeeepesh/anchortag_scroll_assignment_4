// Quality page: the part on a vision measuring machine, the type of
// instrument shown in the facility photographs. Granite base, moving XY
// stage, a fixed optical head with a ring light. The stage steps the part so
// that one feature after another sits under the lens, and the monitor shows
// the camera view with its cross-hair. No measurement values are shown,
// because none were supplied.

import * as THREE from 'three';
import { damp, smooth, lerp, metal, paint, box, cyl, mesh, MACHINE_GREY } from './core.js';
import { buildPart, CAV_X, CAV_Z } from './part.js';

const BOTTOM = 0.63;
const FEATURES = []; for (const z of CAV_Z) for (const x of CAV_X) FEATURES.push([x, -z]);

function buildMachine() {
  const g = new THREE.Group();
  const granite = new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.35, metalness: 0.1 });
  const grey = paint(MACHINE_GREY, 0.5); const dark = metal(0x23272d, 0.45); const steel = metal(0xb4bcc5, 0.25);
  box(g, grey, 5.4, 0.5, 4.0, 0, 0.25, 0);                           // stand
  box(g, granite, 5.0, 0.5, 3.6, 0, 0.75, 0);                        // granite base
  box(g, granite, 1.0, 3.6, 0.8, 0, 2.8, -1.7);                      // granite column
  const stage = new THREE.Group(); g.add(stage);
  box(stage, steel, 4.4, 0.16, 0.5, 0, 1.08, -1.2); box(stage, steel, 4.4, 0.16, 0.5, 0, 1.08, 1.2);   // stage frame
  box(stage, steel, 0.5, 0.16, 2.9, -1.95, 1.08, 0); box(stage, steel, 0.5, 0.16, 2.9, 1.95, 1.08, 0);
  const glass = mesh(stage, new THREE.BoxGeometry(3.4, 0.05, 1.9), new THREE.MeshStandardMaterial({ color: 0xbfe0e6, transparent: true, opacity: 0.45, roughness: 0.05 }), 0, 1.12, 0);
  glass.castShadow = false;
  cyl(stage, dark, 0.09, 0.09, 0.3, 2.35, 1.08, 0.9, 20).rotation.z = Math.PI / 2;    // X handwheel
  cyl(stage, dark, 0.09, 0.09, 0.3, -1.4, 1.08, 1.6, 20).rotation.x = Math.PI / 2;    // Y handwheel
  // optical head
  const lensY = 2.55;
  box(g, grey, 0.9, 1.5, 1.6, 0, 3.9, -0.75);
  cyl(g, dark, 0.2, 0.2, 0.75, 0, 2.95, 0);                          // zoom lens tube
  cyl(g, dark, 0.34, 0.34, 0.12, 0, lensY, 0);                       // ring light housing
  const ring = mesh(g, new THREE.TorusGeometry(0.25, 0.035, 8, 40), new THREE.MeshBasicMaterial({ color: 0xcfffe0, toneMapped: false }), 0, lensY - 0.07, 0);
  ring.rotation.x = Math.PI / 2; ring.castShadow = false;
  const light = new THREE.SpotLight(0x9dffc2, 30, 4, 0.34, 0.6, 1.2); light.position.set(0, lensY, 0); light.target.position.set(0, 0, 0); g.add(light, light.target);
  // monitor on an arm
  box(g, dark, 0.08, 1.7, 0.08, 2.9, 1.85, -1.3);
  const screen = document.createElement('canvas'); screen.width = 512; screen.height = 384;
  const tex = new THREE.CanvasTexture(screen); tex.colorSpace = THREE.SRGBColorSpace;
  const mon = new THREE.Group(); mon.position.set(2.9, 2.9, -1.2); mon.rotation.y = -0.45; g.add(mon);
  box(mon, dark, 1.9, 1.45, 0.08, 0, 0, 0);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 1.32), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.045; mon.add(face);
  return { g, stage, screen, tex, seatY: 1.145 + BOTTOM, light };
}

// what the camera sees: the tuning screw under the lens, with the cross-hair
function drawScreen(m, index, k) {
  const g = m.screen.getContext('2d'); const w = 512; const h = 384;
  g.fillStyle = '#10151b'; g.fillRect(0, 0, w, h);
  const ox = (1 - k) * 150;                                           // feature slides in as the stage moves
  g.save(); g.translate(w / 2 + ox, h / 2 + ox * 0.3);
  g.fillStyle = '#2a2f36'; g.fillRect(-400, -300, 800, 600);
  g.fillStyle = '#b79a52'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * Math.PI / 3) * 120, Math.sin(i * Math.PI / 3) * 120); g.fill();
  g.fillStyle = '#d9bd72'; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill();
  g.fillStyle = '#5c4d27'; g.fillRect(-60, -7, 120, 14);
  g.restore();
  g.strokeStyle = '#c8371b'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.beginPath(); g.arc(w / 2, h / 2, 66, 0, 7); g.stroke();
  g.fillStyle = '#eaf1ff'; g.font = '400 20px "Noto Sans Display", Arial, sans-serif';
  g.fillText(`FEATURE ${index + 1} OF ${FEATURES.length}`, 14, 28);
  g.fillText(k > 0.98 ? 'EDGE DETECT' : 'STAGE MOVING', 14, h - 14);
  m.tex.needsUpdate = true;
}

export function create(stage) {
  const rig = new THREE.Group(); stage.scene.add(rig);
  const ground = stage.addGround(0);
  const m = buildMachine(); rig.add(m.g);
  const part = buildPart(); rig.add(part.object);
  const off = new THREE.Vector2(); let shownKey = '';
  let spinA = 0;

  return {
    update(st, dt, t) {
      const wCta = st.weight('cta'); const k = 1 - smooth(wCta);
      st.setBlue(wCta);
      rig.position.set(st.mobile ? 0 : lerp(2.2, 2.6, wCta), st.mobile ? lerp(0.9, 1.6, wCta) : lerp(-1.6, -0.9, wCta), 0);
      rig.scale.setScalar((st.mobile ? 0.3 : 0.5) * lerp(1, st.mobile ? 1.5 : 2.3, wCta));
      rig.rotation.y = -0.5 + st.pointer.x * 0.15;
      ground.position.y = rig.position.y; ground.material.opacity = 0.22 * k;
      m.g.visible = k > 0.01; m.g.scale.setScalar(Math.max(0.001, k));

      // step from feature to feature: move, settle, dwell
      const per = 3.2; const i = Math.floor(t / per) % FEATURES.length; const u = (t / per) % 1;
      const prev = FEATURES[(i + FEATURES.length - 1) % FEATURES.length]; const cur = FEATURES[i];
      const mv = smooth(u / 0.35);
      off.set(-lerp(prev[0], cur[0], mv), -lerp(prev[1], cur[1], mv));
      m.stage.position.set(off.x, 0, off.y);
      const key = `${i}:${Math.round(mv * 24)}`;
      if (key !== shownKey && k > 0.01) { shownKey = key; drawScreen(m, i, mv); }
      m.light.intensity = 30 * k;

      spinA += dt * 0.1 * wCta;
      part.object.position.set(off.x * k, lerp(BOTTOM, m.seatY, k), off.y * k);
      part.object.rotation.y = spinA;
      part.setWire(wCta, 0.9, wCta);

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
    },
  };
}
