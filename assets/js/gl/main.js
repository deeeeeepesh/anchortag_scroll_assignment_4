/* ==========================================================================
   Progressive Industries — WebGL layer
   One fixed canvas behind the page. Procedural machined parts, brushed-metal
   PBR materials, particle field, bloom. The camera and the parts are driven
   by scroll position (state.stage / state.stageT) and the pointer.
   ========================================================================== */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { state } from '../state.js';
import * as Parts from './parts.js';

const stage = document.getElementById('stage');
const BG = 0x07090d;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

function markReady() {
  if (state.glReady) return;
  state.glReady = true;
  state.emit('gl-ready');
}


/* ========================================================================== */

function init() {
  const isNarrow = () => state.w < 900;
  const lowPower = !state.pointerFine || state.w * state.h * state.dpr > 3.6e6;

  /* ---- renderer ---- */
  const renderer = new THREE.WebGLRenderer({ antialias: state.dpr <= 1.5, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(state.dpr);
  renderer.setSize(state.w, state.h);
  renderer.setClearColor(BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  stage.appendChild(renderer.domElement);

  /* ---- scene / camera ---- */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, 0.042);

  const camera = new THREE.PerspectiveCamera(30, state.w / state.h, 0.1, 80);
  camera.position.set(4, 2.5, 7);
  const look = new THREE.Vector3(0, 0.5, 0);
  const camGoal = { pos: new THREE.Vector3(4, 2.5, 7), look: new THREE.Vector3(0, 0.5, 0) };

  /* ---- environment + lights ---- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.42;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xfff4e6, 1.6); key.position.set(4, 7, 3); scene.add(key);
  const rim = new THREE.PointLight(0x01b8dd, 60, 30, 2); rim.position.set(-5, 2.5, -4); scene.add(rim);
  const fill = new THREE.PointLight(0x2d5fd0, 30, 30, 2); fill.position.set(4, -2, -3); scene.add(fill);
  scene.add(new THREE.AmbientLight(0x1b2432, 0.6));

  /* ---- atmosphere: glow sprites, grid, particles ---- */
  scene.add(glow(0x022f6e, 26, new THREE.Vector3(6, 3, -14), 0.55));
  scene.add(glow(0x01b8dd, 16, new THREE.Vector3(-7, -3, -12), 0.28));

  const grid = new THREE.GridHelper(60, 60, 0x1b2535, 0x121926);
  grid.material.transparent = true; grid.material.opacity = 0.45; grid.position.y = -2.1;
  scene.add(grid);

  const particles = makeParticles(lowPower ? 500 : 1400);
  scene.add(particles);

  /* ---- content rig ---- */
  const rig = new THREE.Group();          // pointer parallax
  const world = new THREE.Group();        // scroll choreography
  rig.add(world); scene.add(rig);

  const mats = Parts.makeMaterials();
  const build = SCENES[state.scene] || SCENES.home;
  const sc = build({ world, mats, scene });

  /* ---- post ---- */
  let composer = null;
  if (!lowPower && !state.reducedMotion) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(state.w, state.h), 0.42, 0.6, 0.86);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    composer.setPixelRatio(state.dpr);
    composer.setSize(state.w, state.h);
  }

  /* ---- resize ---- */
  function onResize() {
    camera.aspect = state.w / state.h; camera.updateProjectionMatrix();
    renderer.setSize(state.w, state.h);
    composer && composer.setSize(state.w, state.h);
    layout();
    needsRender = true;
  }
  state.on('resize', onResize);

  const worldGoal = new THREE.Vector3();
  function layout() {
    // Base composition: object to the right of the copy on desktop, above it on mobile.
    const n = isNarrow();
    const s = n ? 0.42 : 0.62;
    world.scale.setScalar(s);
    worldGoal.set(n ? 0.2 : 2.6, n ? 2.3 : 0.1, 0);
    world.position.copy(worldGoal);
  }
  layout();
  // Per-section nudges so the part sits in free space, not under text
  const WORLD_OFFSETS = {
    hero: [0, 0, 0], intro: [0.4, -0.3, 0], process: [-3.2, -1.1, 0], parts: [0, 0.8, -2],
    industries: [1.2, -0.4, -2], quality: [0.6, -0.2, 0], location: [0.6, -0.6, 0], cta: [-1.2, 0.6, -2],
  };

  /* ---- loop ---- */
  const clock = new THREE.Clock();
  let needsRender = true;
  let hidden = false;
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (!hidden) clock.getDelta(); });
  state.on('scroll', () => { needsRender = true; });

  let frames = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (hidden) return;
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    if (state.reducedMotion && !needsRender && frames > 2) return;
    needsRender = false;

    // choreography
    sc.update({ t, dt, camGoal, isNarrow: isNarrow() });

    // world nudge per section
    const off = WORLD_OFFSETS[state.stage] || WORLD_OFFSETS.hero;
    const n = isNarrow();
    world.position.x = damp(world.position.x, worldGoal.x + (n ? off[0] * 0.3 : off[0]), 2.5, dt);
    world.position.y = damp(world.position.y, worldGoal.y + (n ? off[1] * 0.3 : off[1]), 2.5, dt);
    world.position.z = damp(world.position.z, worldGoal.z + off[2], 2.5, dt);

    // camera smoothing + pointer parallax
    const px = state.pointerFine ? state.mx : 0, py = state.pointerFine ? state.my : 0;
    camera.position.x = damp(camera.position.x, camGoal.pos.x, 3.2, dt);
    camera.position.y = damp(camera.position.y, camGoal.pos.y, 3.2, dt);
    camera.position.z = damp(camera.position.z, camGoal.pos.z, 3.2, dt);
    look.x = damp(look.x, camGoal.look.x, 3.2, dt);
    look.y = damp(look.y, camGoal.look.y, 3.2, dt);
    look.z = damp(look.z, camGoal.look.z, 3.2, dt);
    camera.lookAt(look);
    rig.rotation.y = damp(rig.rotation.y, px * 0.08, 4, dt);
    rig.rotation.x = damp(rig.rotation.x, -py * 0.05, 4, dt);

    particles.material.uniforms.uTime.value = t;
    particles.rotation.y = t * 0.012;
    rim.intensity = 60 + Math.sin(t * 0.7) * 8;

    if (composer) composer.render(); else renderer.render(scene, camera);
    frames++;
    if (frames === 2) markReady();
  }
  frame();
}

/* ========================================================================== */
/* helpers                                                                     */

function glow(color, size, pos, opacity) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); s.position.copy(pos);
  return s;
}

function makeParticles(count) {
  const pos = new Float32Array(count * 3);
  const scl = new Float32Array(count);
  const ph = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 6 + Math.random() * 16;
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.4) * 12;
    pos[i * 3 + 2] = Math.sin(a) * r - 4;
    scl[i] = 0.4 + Math.random() * 1.2;
    ph[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scl, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: state.dpr }, uColorA: { value: new THREE.Color(0xdfe7f2) }, uColorB: { value: new THREE.Color(0x01b8dd) } },
    vertexShader: `
      attribute float aScale; attribute float aPhase;
      uniform float uTime; uniform float uPixelRatio;
      varying float vAlpha; varying float vMix;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.25 + aPhase) * 0.5;
        p.x += cos(uTime * 0.18 + aPhase * 1.7) * 0.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 2.2 * aScale * uPixelRatio * (10.0 / -mv.z);
        vAlpha = smoothstep(34.0, 6.0, -mv.z) * (0.35 + 0.65 * fract(aPhase));
        vMix = step(1.2, aScale);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColorA; uniform vec3 uColorB;
      varying float vAlpha; varying float vMix;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.1, d) * vAlpha * 0.8;
        gl_FragColor = vec4(mix(uColorA, uColorB, vMix), a);
      }`,
  });
  return new THREE.Points(geo, mat);
}

/** Lerp a material's look toward a "process stage" preset. */
const LOOKS = {
  raw:       { color: new THREE.Color(0x8f969f), roughness: 0.62, metalness: 1 },
  machined:  { color: new THREE.Color(0xaeb4bd), roughness: 0.3, metalness: 1 },
  treated:   { color: new THREE.Color(0xb2b7bf), roughness: 0.55, metalness: 0.95 },
  plated:    { color: new THREE.Color(0xd9b25a), roughness: 0.22, metalness: 1 },
  marked:    { color: new THREE.Color(0xaeb4bd), roughness: 0.32, metalness: 1 },
  anodised:  { color: new THREE.Color(0x1f4f74), roughness: 0.36, metalness: 0.9 },
};
function applyLook(mat, look, k, dt) {
  mat.color.lerp(look.color, 1 - Math.exp(-k * dt));
  mat.roughness = damp(mat.roughness, look.roughness, k, dt);
  mat.metalness = damp(mat.metalness, look.metalness, k, dt);
}

/** Smoothly move fins out and back (explode) by amount e in 0..1. */
function explodeFins(group, e, t) {
  const fins = group.userData.fins || [];
  const n = fins.length;
  fins.forEach((f, i) => {
    const r = f.userData.rest;
    if (group.userData.kind === 'radial') {
      const a = f.userData.a;
      const k = 1 + e * (0.9 + 0.25 * Math.sin(t * 1.5 + i));
      f.position.set(Math.cos(a) * r.x * k - Math.sin(a) * r.z * k, r.y, Math.sin(a) * r.x * k + Math.cos(a) * r.z * k);
      // rest positions were set with rotation baked in, so rebuild from angle
      const base = Math.hypot(r.x, r.z);
      f.position.set(Math.cos(a) * base * k, r.y + e * Math.sin(i * 0.8 + t) * 0.15, Math.sin(a) * base * k);
    } else {
      const c = (i - (n - 1) / 2) / ((n - 1) / 2);         // -1..1 across the sink
      f.position.y = r.y + e * (0.55 + 0.35 * Math.abs(c)) * (1 + 0.08 * Math.sin(t * 2 + i));
      f.position.x = r.x + e * c * 0.75;
      f.rotation.z = e * c * 0.18;
    }
  });
  if (group.userData.lid) {
    const l = group.userData.lid; l.position.y = l.userData.rest.y + e * 0.9 + Math.sin(t * 0.8) * 0.04;
  }
}

/* ========================================================================== */
/* scenes                                                                      */

const STAGE_CAMERAS = {
  // camera position / look-at per named page section
  hero:       { pos: [4.2, 2.6, 9.6],  look: [0.9, 0.5, 0] },
  intro:      { pos: [-2.4, 2.6, 9.4], look: [0.9, 0.6, 0] },
  process:    { pos: [2.2, 3.2, 8.4],  look: [0.6, 0.3, 0] },
  parts:      { pos: [0.0, 3.0, 11.0], look: [0.9, 0.6, 0] },
  industries: { pos: [-1.5, 1.4, 11.5],look: [0.9, 0.8, 0] },
  quality:    { pos: [2.4, 5.0, 7.6],  look: [1.0, 0.2, 0] },
  location:   { pos: [0.5, 7.5, 8.0],  look: [0.9, 0.0, 0] },
  cta:        { pos: [0.0, 2.0, 13.5], look: [0.9, 0.8, 0] },
};

function setCam(camGoal, name, offset = [0, 0, 0]) {
  const c = STAGE_CAMERAS[name] || STAGE_CAMERAS.hero;
  camGoal.pos.set(c.pos[0] + offset[0], c.pos[1] + offset[1], c.pos[2] + offset[2]);
  camGoal.look.set(c.look[0], c.look[1], c.look[2]);
}

const SCENES = {
  /* ---- Home: full choreography through every section ---- */
  home({ world, mats }) {
    const hs = Parts.heatSink({ material: mats.aluminium.clone() });
    hs.position.set(0, -0.3, 0);
    world.add(hs);

    const sat = new THREE.Group(); world.add(sat);
    const enc = Parts.enclosure({ material: mats.aluminiumDark }); enc.position.set(-3.6, -1.2, -3.2); enc.rotation.set(0.2, 0.6, 0.1); sat.add(enc);
    const br = Parts.bracket({ material: mats.aluminium }); br.position.set(3.8, 2.4, -2.6); br.rotation.set(0.5, -0.4, 0.3); sat.add(br);
    const pr = Parts.profile({ kind: 'U', material: mats.aluminiumDark }); pr.position.set(-2.4, 2.4, -3.4); pr.rotation.set(0.3, 0.2, 0.9); sat.add(pr);
    const pn = Parts.panel({ material: mats.powderCoat }); pn.position.set(3.0, -2.0, -4.2); pn.rotation.set(-1.1, 0.3, 0.4); sat.add(pn);

    // marking stripe shown during the "marking" step
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.08), mats.accent.clone());
    mark.rotation.x = -Math.PI / 2; mark.position.set(0, 0.29, 0.75); mark.material.opacity = 0; hs.add(mark);

    const finMat = hs.userData.fins[0].material;
    let explode = 0;

    return {
      update({ t, dt, camGoal, isNarrow }) {
        const stg = state.stage || 'hero';
        const st = state.stageT || 0;
        setCam(camGoal, stg, isNarrow ? [-1.2, 0.8, 2.0] : [0, 0, 0]);

        // hero: dolly as the hero scrolls out
        if (stg === 'hero') {
          camGoal.pos.y += state.heroT * 3.2; camGoal.pos.z -= state.heroT * 1.2;
        }
        // idle motion
        hs.rotation.y = damp(hs.rotation.y, t * 0.12 + state.heroT * 1.4 + (stg === 'parts' ? st * 2.2 : 0), 2, dt);
        hs.rotation.z = Math.sin(t * 0.4) * 0.03;
        hs.position.y = -0.3 + Math.sin(t * 0.6) * 0.06;

        sat.rotation.y = t * 0.05;
        const satScale = stg === 'hero' ? 1 - state.heroT * 0.4 : (stg === 'process' || stg === 'quality') ? 0.35 : 1;
        sat.scale.setScalar(damp(sat.scale.x, satScale, 2.5, dt));
        sat.children.forEach((c, i) => { c.rotation.x += dt * 0.08 * (i % 2 ? 1 : -1); c.rotation.y += dt * 0.05; });

        // process: explode by step progress, material by active step
        const targetExplode = stg === 'process' ? Math.sin(clamp(state.processT) * Math.PI) : 0;
        explode = damp(explode, targetExplode, 3, dt);
        explodeFins(hs, explode, t);
        const stepLook = ['raw', 'machined', 'treated', 'plated', 'marked'][state.activeStep || 0] || 'machined';
        applyLook(finMat, stg === 'process' ? LOOKS[stepLook] : LOOKS.machined, 2.5, dt);
        mark.material.opacity = damp(mark.material.opacity, stg === 'process' && stepLook === 'marked' ? 0.95 : 0, 4, dt);

        // quality: slow top-down inspection drift
        if (stg === 'quality') camGoal.pos.x += Math.sin(t * 0.3) * 0.6;
        // cta: slow orbit
        if (stg === 'cta') { camGoal.pos.x += Math.sin(t * 0.2) * 2.2; camGoal.pos.z += Math.cos(t * 0.2) * 0.8; }
      },
    };
  },

  /* ---- About: radial extrusion + rolled sections ---- */
  about({ world, mats }) {
    const r = Parts.radialHeatSink({ material: mats.aluminium.clone() }); r.position.set(0, 0.4, 0); r.rotation.z = 0.35; world.add(r);
    const p1 = Parts.profile({ kind: 'T', len: 4, material: mats.aluminiumDark }); p1.position.set(-2.8, -1.2, -2.2); p1.rotation.set(0.4, 0.3, 0.6); world.add(p1);
    const p2 = Parts.profile({ kind: 'U', len: 3.2, size: 0.4, material: mats.gold }); p2.position.set(3.0, 1.8, -2.6); p2.rotation.set(0.9, -0.2, 0.4); world.add(p2);
    let explode = 0;
    return {
      update({ t, dt, camGoal, isNarrow }) {
        const p = state.progress;
        const a = p * Math.PI * 0.9 + t * 0.05;
        camGoal.pos.set(Math.sin(a) * 9.5 + 1, 2.4 + p * 2.5, Math.cos(a) * 9.5);
        camGoal.look.set(isNarrow ? 0.2 : 1.0, 0.5, 0);
        if (isNarrow) { camGoal.pos.z += 2.5; camGoal.pos.y += 0.8; }
        r.rotation.y = t * 0.15; r.rotation.x = Math.sin(t * 0.3) * 0.1;
        explode = damp(explode, p > 0.25 && p < 0.7 ? 1 : 0, 2.5, dt);
        explodeFins(r, explode * 0.9, t);
        p1.rotation.z += dt * 0.05; p2.rotation.x += dt * 0.04;
      },
    };
  },

  /* ---- Manufacturing: same assembly as home, process-driven ---- */
  manufacturing({ world, mats }) {
    const hs = Parts.heatSink({ material: mats.aluminium.clone() }); hs.position.set(0, -0.3, 0); world.add(hs);
    const enc = Parts.enclosure({ material: mats.aluminiumDark }); enc.position.set(-3.2, -1.0, -2.0); enc.rotation.set(0.3, 0.5, 0.1); world.add(enc);
    const pr = Parts.profile({ kind: 'U', material: mats.aluminiumDark }); pr.position.set(3.2, 2.0, -3.0); pr.rotation.set(0.3, 0.2, 0.9); world.add(pr);
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.08), mats.accent.clone());
    mark.rotation.x = -Math.PI / 2; mark.position.set(0, 0.29, 0.75); mark.material.opacity = 0; hs.add(mark);
    const finMat = hs.userData.fins[0].material;
    let explode = 0;
    return {
      update({ t, dt, camGoal, isNarrow }) {
        const stg = state.stage || 'hero';
        setCam(camGoal, stg === 'process' ? 'process' : stg === 'cta' ? 'cta' : 'hero', isNarrow ? [-1.2, 0.8, 2.0] : [0, 0, 0]);
        if (stg === 'hero') { camGoal.pos.y += state.heroT * 2.5; }
        hs.rotation.y = t * 0.1 + state.processT * 1.5;
        const target = stg === 'process' ? Math.sin(clamp(state.processT) * Math.PI) : 0;
        explode = damp(explode, target, 3, dt);
        explodeFins(hs, explode, t);
        const stepLook = ['raw', 'machined', 'treated', 'plated', 'marked'][state.activeStep || 0] || 'machined';
        applyLook(finMat, stg === 'process' ? LOOKS[stepLook] : LOOKS.machined, 2.5, dt);
        mark.material.opacity = damp(mark.material.opacity, stg === 'process' && stepLook === 'marked' ? 0.95 : 0, 4, dt);
        enc.rotation.y += dt * 0.06; pr.rotation.x += dt * 0.05;
        explodeFins(enc, explode * 0.6, t);
      },
    };
  },

  /* ---- Parts gallery: ring of components ---- */
  parts({ world, mats }) {
    const ring = new THREE.Group(); world.add(ring);
    const items = [
      Parts.heatSink({ w: 2.0, d: 1.4, fins: 9, finH: 0.8, material: mats.aluminium }),
      Parts.enclosure({ w: 2.0, d: 1.3, h: 0.5, material: mats.aluminiumDark }),
      Parts.bracket({ material: mats.aluminium }),
      Parts.panel({ material: mats.powderCoat }),
      Parts.radialHeatSink({ r: 0.4, finLen: 0.6, h: 1.1, fins: 18, material: mats.aluminium }),
      Parts.profile({ kind: 'T', len: 2.2, material: mats.gold }),
    ];
    const R = 4.2;
    items.forEach((it, i) => {
      const a = (i / items.length) * Math.PI * 2;
      it.position.set(Math.cos(a) * R, Math.sin(i * 1.7) * 0.6, Math.sin(a) * R);
      it.rotation.set(0.3, -a, 0.15);
      ring.add(it);
    });
    return {
      update({ t, dt, camGoal, isNarrow }) {
        const p = state.progress;
        ring.rotation.y = damp(ring.rotation.y, t * 0.06 + p * Math.PI * 1.6, 3, dt);
        items.forEach((it, i) => { it.rotation.x = 0.3 + Math.sin(t * 0.5 + i) * 0.15; it.position.y = Math.sin(t * 0.6 + i * 1.3) * 0.5; });
        camGoal.pos.set(isNarrow ? 0.2 : 1.2, 4.4 - p * 1.6, isNarrow ? 14 : 12);
        camGoal.look.set(isNarrow ? 0.2 : 1.2, 0.3, 0);
      },
    };
  },

  /* ---- Quality: inspection scan over an enclosure ---- */
  quality({ world, mats }) {
    const enc = Parts.enclosure({ w: 3.0, d: 2.0, h: 0.7, material: mats.aluminium.clone() }); enc.position.set(0, -0.4, 0); world.add(enc);
    const hs = Parts.heatSink({ w: 2.2, d: 1.5, fins: 10, finH: 0.9, material: mats.aluminiumDark }); hs.position.set(-3.4, -1.2, -2.4); hs.rotation.y = 0.8; world.add(hs);
    // scanning laser line + measurement ring
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.02), new THREE.MeshBasicMaterial({ color: 0x01b8dd, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    scan.rotation.x = -Math.PI / 2; scan.position.y = 0.95; enc.add(scan);
    const scanGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.25), new THREE.MeshBasicMaterial({ color: 0x01b8dd, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    scanGlow.rotation.x = -Math.PI / 2; scanGlow.position.y = 0.95; enc.add(scanGlow);
    const ringGeo = new THREE.TorusGeometry(2.4, 0.01, 8, 128);
    const ring1 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x5fd8ee, transparent: true, opacity: 0.35 })); ring1.rotation.x = Math.PI / 2; ring1.position.y = 0.2; world.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.008, 8, 128), new THREE.MeshBasicMaterial({ color: 0x5fd8ee, transparent: true, opacity: 0.18 })); ring2.rotation.x = Math.PI / 2 + 0.3; world.add(ring2);
    return {
      update({ t, dt, camGoal, isNarrow }) {
        const p = state.progress;
        const z = Math.sin(t * 0.7) * 0.95;
        scan.position.z = z; scanGlow.position.z = z;
        ring1.rotation.z = t * 0.2; ring2.rotation.z = -t * 0.12;
        enc.rotation.y = t * 0.08 + p * 1.2;
        explodeFins(enc, 0.2 + Math.sin(t * 0.5) * 0.1, t);
        hs.rotation.y += dt * 0.05;
        camGoal.pos.set(2.8 - p * 2, 4.4 + p * 1.5, 8.6 + (isNarrow ? 3 : 0));
        camGoal.look.set(isNarrow ? 0.2 : 1.0, 0.2, 0);
      },
    };
  },

  /* ---- Contact / 404: quiet drift ---- */
  contact({ world, mats }) {
    const br = Parts.bracket({ material: mats.aluminium }); br.position.set(0.4, 0.8, 0); br.rotation.set(0.4, 0.3, 0.2); world.add(br);
    const pn = Parts.panel({ material: mats.anodised }); pn.position.set(-2.6, -1.0, -2.0); pn.rotation.set(-0.9, 0.2, 0.3); world.add(pn);
    const pr = Parts.profile({ kind: 'U', len: 3, material: mats.aluminiumDark }); pr.position.set(2.8, -1.4, -3.2); pr.rotation.set(0.5, 0.1, 0.9); world.add(pr);
    return {
      update({ t, dt, camGoal, isNarrow }) {
        const p = state.progress;
        br.rotation.y = t * 0.15; br.rotation.x = 0.4 + Math.sin(t * 0.4) * 0.15; br.position.y = 0.8 + Math.sin(t * 0.7) * 0.1;
        pn.rotation.z += dt * 0.04; pr.rotation.x += dt * 0.05;
        camGoal.pos.set(Math.sin(t * 0.1) * 1.5 + 1, 2.4 + p * 2, 11 + (isNarrow ? 3 : 0));
        camGoal.look.set(isNarrow ? 0.2 : 1.2, 0.5, 0);
      },
    };
  },
};
SCENES.notfound = SCENES.contact;

/* ---- boot (after all declarations) ---- */
if (!stage || !supportsWebGL()) {
  stage && stage.classList.add('no-webgl');
  markReady();
} else {
  try { init(); } catch (err) { console.warn('[gl] init failed, using fallback', err); stage.classList.add('no-webgl'); markReady(); }
}
