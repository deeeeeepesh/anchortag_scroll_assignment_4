// WebGL stage shared by every page: renderer, lighting, post-processing,
// pointer + scroll tracking, and the render loop. Each page picks one scene
// module through <body data-scene="…">.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const BG = 0x05070b;
export const CYAN = 0x19c3ea;
export const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

const SCENES = {
  home: () => import('./scene-part.js'),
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
    renderer.setClearColor(BG, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BG);
    this.scene.fog = new THREE.Fog(BG, 11, 30);

    // Soft studio reflections so the metals read as metal, without shipping an HDR file.
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.6;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    this.camera.position.set(0, 0, 10);

    const key = new THREE.DirectionalLight(0xfff1dd, 1.3); key.position.set(4, 6, 5);
    const rim = new THREE.DirectionalLight(CYAN, 2.6); rim.position.set(-6, 2.5, -4);
    const fill = new THREE.DirectionalLight(0x8a96aa, 0.35); fill.position.set(0, -4, 3);
    this.scene.add(key, rim, fill);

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

    this._setupPost();
    this.resize();
    addEventListener('resize', () => this.resize());
    new ResizeObserver(() => this.measure()).observe(document.body);
  }

  _setupPost() {
    this.usePost = !this.coarse && innerWidth > 860;
    if (!this.usePost) return;
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.6, 1.0);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize() {
    const w = innerWidth; const h = innerHeight;
    this.w = w; this.h = h; this.aspect = w / h;
    this.mobile = this.aspect < 0.95 || w < 860;
    const dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 2) * (this.quality < 1 ? 0.7 : 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    if (this.composer) { this.composer.setPixelRatio(dpr); this.composer.setSize(w, h); }
    // world-space size of the viewport at z = 0
    this.viewH = 2 * this.camera.position.z * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.viewW = this.viewH * this.aspect;
    this.measure();
    this.impl?.resize?.(this);
  }

  // Where each [data-gl] section sits in the document. A section "holds" its
  // state while it fills the viewport centre; between sections states blend.
  measure() {
    const vh = innerHeight; const sy = scrollY;
    this.marks = [...document.querySelectorAll('[data-gl]')].map((el) => {
      const r = el.getBoundingClientRect(); const top = r.top + sy; const half = Math.min(r.height, vh) / 2;
      return { name: el.dataset.gl, a: top + half, b: top + r.height - half };
    });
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
        impl.update(this, dt, this.time);
        if (this.composer && this.quality === 1) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
        if (first) { first = false; resolve(); }
        // If the device cannot hold ~35 fps, drop bloom and resolution once.
        if (this.quality === 1 && this.time > 2) {
          this._slow = raw > 0.03 ? this._slow + 1 : Math.max(0, this._slow - 2);
          if (this._slow > 90) { this.quality = 0.7; this.resize(); }
        }
      };
      requestAnimationFrame(frame);
    });
  }
}

/* ---------- shared scene dressing ---------- */

// Fine drifting particles: metal dust in the light.
export function addDust(stage, count = 500, spread = [16, 10, 10]) {
  const pos = new Float32Array(count * 3); const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread[0];
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
    pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2] - 1;
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uColor: { value: new THREE.Color(0x9fdcf0) } },
    vertexShader: /* glsl */`
      attribute float seed; uniform float uTime; uniform float uScale; varying float vA;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.25 + seed * 40.0) * 0.35;
        p.x += cos(uTime * 0.18 + seed * 20.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.5 + seed * 3.5) * uScale * (9.0 / -mv.z);
        vA = (0.25 + 0.75 * seed) * smoothstep(22.0, 6.0, -mv.z) * (0.6 + 0.4 * sin(uTime * 1.5 + seed * 60.0));
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(uColor, smoothstep(0.5, 0.05, d) * vA * 0.55);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  stage.scene.add(pts);
  return { points: pts, update(t) { mat.uniforms.uTime.value = t; mat.uniforms.uScale.value = stage.renderer.getPixelRatio(); } };
}

// A faintly lit measuring grid under the model, like a granite surface plate.
export function addPlate(stage, size = 26) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(CYAN) }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uAlpha; uniform float uTime; varying vec2 vP;
      float grid(vec2 p, float s) { vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s); return 1.0 - min(min(g.x, g.y), 1.0); }
      void main() {
        float r = length(vP);
        float a = grid(vP, 0.5) * 0.22 + grid(vP, 2.5) * 0.5;
        float ring = smoothstep(0.06, 0.0, abs(r - 2.9)) * 0.6 + smoothstep(0.04, 0.0, abs(r - 4.4)) * 0.25;
        float pulse = smoothstep(0.5, 0.0, abs(r - mod(uTime * 1.2, 12.0))) * 0.25;
        a = (a + ring + pulse) * smoothstep(${(size * 0.42).toFixed(1)}, 1.0, r);
        gl_FragColor = vec4(uColor, a * uAlpha * 0.5);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2;
  stage.scene.add(mesh);
  return { mesh, mat };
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
