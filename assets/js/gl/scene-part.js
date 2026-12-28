// Home + About: the finished assembly on the studio floor. On the home page
// the scroll opens it into an exploded assembly view with numbered balloons;
// on dark sections it is redrawn as line work.

import * as THREE from 'three';
import { damp, smooth } from './core.js';
import { buildPart } from './part.js';

// x/y: position, s: scale, e: explode, w: line-drawing amount, la: line strength,
// bl: blueprint ground, sp: turntable speed
const T = (x, y, s, e, w, la, bl, sp) => ({ x, y, s, e, w, la, bl, sp });
const TABLES = {
  home: {
    desk: {
      hero:  T(-2.1, -1.3, 0.78, 0, 0, 1, 0, 0.2),
      story: T(-2.1, -1.3, 0.78, 0, 0, 1, 0, 0.03),
      rest:  T(-2.1, -1.3, 0.78, 1, 0, 1, 0, 0.03),
      cta:   T(2.6, -0.5, 1.25, 0, 1, 0.9, 1, 0.1),
    },
    mob: {
      hero:  T(0, -2.1, 0.46, 0, 0, 1, 0, 0.2),
      story: T(0, 0.9, 0.42, 0, 0, 1, 0, 0.03),
      rest:  T(0, 0.9, 0.42, 1, 0, 1, 0, 0.03),
      cta:   T(0, 1.6, 0.6, 0, 1, 0.8, 1, 0.1),
    },
  },
  about: {
    desk: {
      hero: T(2.5, -1.8, 0.66, 0.9, 0, 1, 0, 0.08),
      rest: T(2.5, -1.8, 0.66, 0.9, 0, 1, 0, 0.04),
      wire: T(0, -0.6, 1.7, 1, 1, 0.22, 1, 0.04),
      cta:  T(2.6, -0.5, 1.25, 0, 1, 0.9, 1, 0.1),
    },
    mob: {
      hero: T(0, 0.9, 0.42, 0.9, 0, 1, 0, 0.08),
      rest: T(0, 0.9, 0.42, 0.9, 0, 1, 0, 0.04),
      wire: T(0, 0, 0.85, 1, 1, 0.2, 1, 0.04),
      cta:  T(0, 1.6, 0.6, 0, 1, 0.8, 1, 0.1),
    },
  },
};
const BOTTOM = 0.63;   // distance from the part's origin down to the fin tips

function buildBalloons(part) {
  const NS = 'http://www.w3.org/2000/svg';
  const root = document.createElement('div'); root.className = 'balloons'; root.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', '100%'); svg.setAttribute('height', '100%'); svg.style.position = 'absolute';
  root.append(svg);
  const items = part.callouts.map(([no, label, piece, local]) => {
    const line = document.createElementNS(NS, 'line'); line.setAttribute('stroke', '#022f6e'); line.setAttribute('stroke-width', '1');
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '2.5'); dot.setAttribute('fill', '#022f6e');
    svg.append(line, dot);
    const el = document.createElement('div'); el.className = 'balloon'; el.innerHTML = `<b>${no}</b><span>${label}</span>`;
    root.append(el);
    return { line, dot, el, obj: part.byName[piece].obj, local: new THREE.Vector3(...local), w: new THREE.Vector3(), p: {} };
  });
  document.body.append(root);
  return { root, items };
}

export function create(stage, name) {
  const table = TABLES[name] || TABLES.home;
  const part = buildPart();
  const rig = new THREE.Group(); const spin = new THREE.Group();
  spin.add(part.object); rig.add(spin); stage.scene.add(rig);
  const ground = stage.addGround(0);
  const bal = buildBalloons(part);
  const s = {}; const cur = {}; let first = true; let angle = -0.65; let intro = 0;
  const centre = new THREE.Vector3(); const c2 = {};

  return {
    sleep() { bal.root.style.opacity = '0'; },
    update(st, dt, t) {
      st.blend(st.mobile ? table.mob : table.desk, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k in s) cur[k] = damp(cur[k], s[k], 5, dt);

      intro = Math.min(1, intro + dt / 2.2);                 // parts come together on load
      const k = 1 - smooth(intro);
      // on the home page the scroll through the "story" section opens the assembly
      const ws = st.weight('story'); const ps = st.progress('story');
      const e = cur.e * (1 - ws) + smooth(ps / 0.6) * ws + k * 1.1;
      angle += dt * s.sp;

      st.setBlue(s.bl);
      rig.position.set(cur.x, cur.y, 0);
      rig.scale.setScalar(cur.s);
      spin.rotation.y = angle + ps * 2.4 + st.pointer.x * 0.3;
      part.object.position.y = BOTTOM + 0.85 * e;            // keep the lowest piece on the floor
      part.setExplode(e);
      part.setWire(cur.w, cur.la, cur.bl);
      ground.position.y = cur.y;
      ground.material.opacity = 0.22 * (1 - cur.w);

      st.camera.position.set(st.pointer.x * 0.25, 4.3 + st.pointer.y * 0.2, 10.3);
      st.camera.lookAt(0, 0, 0);
      st.camera.updateMatrixWorld();

      // balloons
      const a = smooth((e - 0.5) / 0.4) * (1 - cur.w) * (1 - k) * (1 - st.weight('rest')) * (1 - st.weight('wire')) * (1 - st.weight('cta'));
      bal.root.style.opacity = a.toFixed(3);
      if (a > 0.01) {
        rig.updateMatrixWorld(true);
        centre.set(0, BOTTOM + 0.85 * e, 0); spin.localToWorld(centre); st.project(centre, c2);
        for (const it of bal.items) {
          it.w.copy(it.local); it.obj.localToWorld(it.w); st.project(it.w, it.p);
          let dx = it.p.x - c2.x; let dy = it.p.y - c2.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
          const r = st.mobile ? 34 : 64; const bx = it.p.x + dx * r; const by = it.p.y + dy * r * 0.7;
          it.el.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
          it.line.setAttribute('x1', it.p.x); it.line.setAttribute('y1', it.p.y); it.line.setAttribute('x2', bx); it.line.setAttribute('y2', by);
          it.dot.setAttribute('cx', it.p.x); it.dot.setAttribute('cy', it.p.y);
        }
      }
    },
  };
}
