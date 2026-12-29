// WebGL stage shared by every page: renderer, studio lighting with real
// shadows, scroll-state tracking and the render loop. Each page picks one
// scene module through <body data-scene="…">.
//
// The stage has two grounds, matching the page: drawing paper, where models
// are rendered as lit metal with shadows, and blueprint blue, where they are
// rendered as white line work.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PAPER = new THREE.Color(0xe2e3e5);
export const BLUE = new THREE.Color(0x061b3d);       // dark sections
export const INK = new THREE.Color(0x131a23);
export const WHITE = new THREE.Color(0xeaf1ff);
export const MACHINE_GREY = 0x9aa2a3;       // RAL 7035-like light grey used on machine enclosures
export const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

const SCENES = {
  home: () => import('./scene-journey.js'),
  about: () => import('./scene-part.js'),
  process: () => import('./scene-process.js'),
  field: () => import('./scene-field.js'),
  metrology: () => import('./scene-metrology.js'),
  globe: () => import('./scene-globe.js'),
};

export class Stage {
  constructor(canvas, opts) {
    this.canvas = canvas;
    this.opts = opts;
    this.reduced = !!opts.reduced;
    this.coarse = matchMedia('(pointer: coarse)').matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.bg = PAPER.clone();
    this.scene.background = this.bg;
    this.scene.fog = new THREE.Fog(this.bg, 16, 42);
    this.blue = 0;

    // Soft studio reflections so the metals read as metal, without shipping an HDR file.
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environmentIntensity = 1.0;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 90);
    this.camera.position.set(0, 0, 11);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9bcb6, 0.42));
    const key = new THREE.DirectionalLight(0xfffaf0, 2.3);
    key.position.set(-4.5, 9, 6);
    key.castShadow = true;
    const sz = this.coarse ? 1024 : 2048;
    key.shadow.mapSize.set(sz, sz);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7); fill.position.set(6, 3, -4);
    const rim = new THREE.DirectionalLight(0xffffff, 0.9); rim.position.set(5, 6, -8);   // picks out the back edges
    this.scene.add(key, key.target, fill, rim);
    this.key = key;

    this.pointer = new THREE.Vector2();     // smoothed, -1..1
    this._ptr = new THREE.Vector2();
    if (!this.coarse) addEventListener('pointermove', (e) => {
      this._ptr.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    }, { passive: true });

    this.time = 0;
    this.mix = { a: '', b: '', t: 0 };
    this.marks = [];
    this.quality = 1;
    this._slow = 0;
    this._v = new THREE.Vector3();

    this.resize();
    addEventListener('resize', () => this.resize());
    new ResizeObserver(() => this.measure()).observe(document.body);
  }

  resize() {
    const w = innerWidth; const h = innerHeight;
    this.w = w; this.h = h; this.aspect = w / h;
    this.mobile = this.aspect < 0.95 || w < 860;
    const dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 1.75) * (this.quality < 1 ? 0.7 : 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.measure();
    this.impl?.resize?.(this);
  }

  // 0 = drawing paper, 1 = blueprint. Scenes call this every frame.
  setBlue(k) {
    // ramp quickly, so light text on a dark section is readable as soon as it scrolls into view
    k = smooth(Math.min(1, Math.max(0, k) * 4));
    this.blue = k;
    this.bg.copy(PAPER).lerp(BLUE, k);
    this.scene.fog.color.copy(this.bg);
    this.key.intensity = 2.3 * (1 - k * 0.6);
    const on = k > 0.5;
    if (on !== this._onBlue) { this._onBlue = on; document.documentElement.classList.toggle('on-dark', on); }
  }

  // A plane that shows nothing but the shadows falling on it.
  addGround(y = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.2, transparent: true }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  // world position → CSS pixel position
  project(v, out) {
    this._v.copy(v).project(this.camera);
    out.x = (this._v.x * 0.5 + 0.5) * this.w; out.y = (-this._v.y * 0.5 + 0.5) * this.h; out.behind = this._v.z > 1;
    return out;
  }

  // Where each [data-gl] section sits in the document. A section "holds" its
  // state while it fills the viewport centre; between sections states blend.
  measure() {
    const vh = innerHeight; const sy = scrollY;
    this.marks = [...document.querySelectorAll('[data-gl]')].map((el) => {
      const r = el.getBoundingClientRect(); const top = r.top + sy; const half = Math.min(r.height, vh) / 2;
      return { name: el.dataset.gl, el, a: top + half, b: top + r.height - half, top, h: r.height };
    });
    // the last section must be fully reached at the end of the page, even when a footer follows it
    const last = this.marks[this.marks.length - 1];
    if (last) { last.a = Math.min(last.a, document.documentElement.scrollHeight - vh / 2 - 60); last.b = Math.max(last.a, last.b); }
  }

  _track() {
    const m = this.marks; const mix = this.mix;
    if (!m.length) return;
    const c = scrollY + innerHeight / 2;
    if (c <= m[0].b) { mix.a = mix.b = m[0].name; mix.t = 0; return; }
    for (let i = 0; i < m.length; i++) {
      const cur = m[i]; const next = m[i + 1];
      if (!next || c <= cur.b) { mix.a = mix.b = cur.name; mix.t = 0; return; }
      if (c < next.a) { mix.a = cur.name; mix.b = next.name; mix.t = smooth((c - cur.b) / Math.max(1, next.a - cur.b)); return; }
    }
  }

  // 0..1: how far the page has scrolled through a pinned section (0 before it, 1 after it)
  progress(name) {
    const m = this.marks.find((k) => k.name === name);
    if (!m) return 0;
    if (m.el.dataset.p !== undefined) return parseFloat(m.el.dataset.p) || 0;   // played by click (see the stepper in app.js)
    return Math.min(1, Math.max(0, (scrollY - m.top) / Math.max(1, m.h - innerHeight)));
  }

  weight(name) { const m = this.mix; return (m.a === name ? 1 - m.t : 0) + (m.b === name ? m.t : 0); }

  // Linear blend of the numeric fields of two named states.
  blend(table, out) {
    const a = table[this.mix.a] || table._ || Object.values(table)[0];
    const b = table[this.mix.b] || a;
    for (const k in a) out[k] = lerp(a[k], b[k] ?? a[k], this.mix.t);
    return out;
  }

  run(impl) {
    this.impl = impl;
    let last = performance.now();
    let first = true;
    return new Promise((resolve) => {
      const frame = (now) => {
        requestAnimationFrame(frame);
        if (document.hidden) { last = now; return; }
        const raw = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
        const dt = raw * (this.reduced ? 0.25 : 1);
        this.time += dt;
        this.pointer.lerp(this._ptr, 1 - Math.exp(-4 * raw));
        this._track();
        // sections marked "rest" cover the canvas completely: nothing to draw
        const covered = this.mix.a === 'rest' && this.mix.b === 'rest' && !first;
        if (!covered) { impl.update(this, dt, this.time); this.renderer.render(this.scene, this.camera); this._asleep = false; }
        else if (!this._asleep) { this._asleep = true; impl.sleep?.(this); }
        if (first) { first = false; resolve(); }
        // If the device cannot hold ~35 fps, drop shadows and resolution once.
        if (this.quality === 1 && this.time > 2) {
          this._slow = raw > 0.03 ? this._slow + 1 : Math.max(0, this._slow - 2);
          if (this._slow > 90) { this.quality = 0.7; this.key.castShadow = false; this.resize(); }
        }
      };
      requestAnimationFrame(frame);
    });
  }
}

/* ---------- helpers shared by the scenes ---------- */

export const metal = (hex, roughness = 0.4, metalness = 1) => new THREE.MeshStandardMaterial({ color: hex, metalness, roughness });
// Smooth paints (machine enamel, powder coat) get a lacquer layer; rough ones (wood, card) stay matt.
export const paint = (hex, roughness = 0.55) => roughness <= 0.55
  ? new THREE.MeshPhysicalMaterial({ color: hex, metalness: 0, roughness, clearcoat: 0.55, clearcoatRoughness: 0.28 })
  : new THREE.MeshStandardMaterial({ color: hex, metalness: 0, roughness });

export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
// Boxes are bevelled, as real sheet metal and castings are: the edges catch the light.
export const box = (parent, mat, w, h, d, x = 0, y = 0, z = 0) => {
  const m = Math.min(w, h, d);
  return mesh(parent, m < 0.03 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(0.03, m * 0.2)), mat, x, y, z);
};
export const cyl = (parent, mat, r1, r2, h, x = 0, y = 0, z = 0, seg = 28) => mesh(parent, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);

// Small pieces thrown by a process (chips, powder, blast media): instanced, lit, with gravity.
export function particles(parent, count, geo, mat) {
  const inst = new THREE.InstancedMesh(geo, mat, count); inst.frustumCulled = false; inst.castShadow = false; parent.add(inst);
  const p = new Float32Array(count * 3); const v = new Float32Array(count * 3); const life = new Float32Array(count); const rot = new Float32Array(count * 3);
  const d = new THREE.Object3D(); let head = 0;
  return {
    inst,
    emit(x, y, z, vx, vy, vz, l = 1) { const i = head = (head + 1) % count; p.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); life[i] = l; rot.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3); },
    update(dt, gravity = 6, fade = 1.2, floor = -Infinity) {
      for (let i = 0; i < count; i++) {
        const j = i * 3;
        if (life[i] > 0) {
          life[i] -= dt * fade; v[j + 1] -= gravity * dt;
          p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
          if (p[j + 1] < floor) { p[j + 1] = floor; v[j] *= 0.5; v[j + 1] = 0; v[j + 2] *= 0.5; }
          d.position.set(p[j], p[j + 1], p[j + 2]); d.rotation.set(rot[j] + life[i] * 9, rot[j + 1], rot[j + 2] + life[i] * 7);
          d.scale.setScalar(Math.min(1, life[i] * 3));
        } else d.scale.setScalar(0);
        d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

export async function boot(canvas, name, opts) {
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WebGL not supported');
  const stage = new Stage(canvas, opts);
  const mod = await (SCENES[name] || SCENES.field)();
  const impl = await mod.create(stage, name);
  await stage.run(impl);
  return stage;
}
