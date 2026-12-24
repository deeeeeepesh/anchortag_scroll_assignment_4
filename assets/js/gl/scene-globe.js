// Contact page: where the parts come from and where they go.
// A globe drawn in ink on the drawing sheet: land as navy dots, Chennai marked in
// redline red, and export routes arcing to the United States.

import * as THREE from 'three';
import { damp } from './core.js';

const R = 2.7;
const CHENNAI = [13.08, 80.27];
// Spread across the continental US; illustrative routes, not customer locations.
const US = [[37.4, -121.9], [32.8, -96.8], [41.9, -87.6], [40.7, -74.0], [33.7, -84.4]];

const DESK = {
  hero: { x: 2.4, y: -0.55, s: 0.82 },
  form: { x: -3.4, y: -0.6, s: 1.25 },
};
const MOB = { hero: { x: 0, y: 1.55, s: 0.42 }, form: { x: 0, y: 0, s: 0.8 } };

function ll(lat, lon, r = R) {
  const phi = THREE.MathUtils.degToRad(90 - lat); const th = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}

function loadMask(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      resolve({ w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data });
    };
    img.onerror = reject; img.src = url;
  });
}

export async function create(stage) {
  const rig = new THREE.Group(); const globe = new THREE.Group(); rig.add(globe); stage.scene.add(rig);

  // paper-coloured core hides the far side; a back-face shell draws the ink outline
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.992, 64, 48), new THREE.MeshBasicMaterial({ color: 0xf1f2f0 })));
  rig.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, 96, 64), new THREE.MeshBasicMaterial({ color: 0x131a23, side: THREE.BackSide })));

  // land dots from a small equirectangular mask
  let mask = null;
  try { mask = await loadMask(`${stage.opts.root}assets/data/land-mask.png`); } catch (e) { /* graticule only */ }
  const pos = []; const kind = [];
  const step = stage.coarse ? 2.0 : 1.5;
  for (let lat = -84; lat <= 84; lat += step) {
    const n = Math.max(1, Math.round((360 / step) * Math.cos(THREE.MathUtils.degToRad(lat))));
    for (let i = 0; i < n; i++) {
      const lon = -180 + (i + 0.5) * (360 / n);
      let land = false;
      if (mask) {
        const px = Math.min(mask.w - 1, Math.floor(((lon + 180) / 360) * mask.w)); const py = Math.min(mask.h - 1, Math.floor(((90 - lat) / 180) * mask.h));
        land = mask.d[(py * mask.w + px) * 4] > 127;
      }
      if (!land && !(Math.round(lat / step) % 6 === 0 && i % 3 === 0)) continue;   // sparse ocean graticule
      const v = ll(lat, lon); pos.push(v.x, v.y, v.z); kind.push(land ? 1 : 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
  const dots = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uScale: { value: 1 }, uSize: { value: 1 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`attribute float kind; uniform float uScale; uniform float uSize; uniform float uTime; varying float vK; varying float vF;
      void main(){ vK = kind; vec4 mv = modelViewMatrix * vec4(position,1.0);
        vec3 n = normalize(normalMatrix * normalize(position)); vF = smoothstep(-0.05, 0.55, n.z);
        gl_Position = projectionMatrix * mv; gl_PointSize = (kind > 0.5 ? 3.4 : 1.8) * uScale * uSize * (9.0 / -mv.z); }`,
    fragmentShader: /* glsl */`varying float vK; varying float vF;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        vec3 c = mix(vec3(0.30, 0.35, 0.40), vec3(0.008, 0.19, 0.44), vK);
        gl_FragColor = vec4(c, smoothstep(0.5, 0.35, d) * (0.35 + 0.65 * vF) * (vK > 0.5 ? 1.0 : 0.55)); }`,
  }));
  globe.add(dots);

  // Chennai marker
  const home = ll(...CHENNAI, R * 1.002); const up = home.clone().normalize();
  const gold = new THREE.Color(0xc8371b);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), new THREE.MeshBasicMaterial({ color: gold })); pin.position.copy(home); globe.add(pin);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 6), new THREE.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.8 }));
  beam.position.copy(home).addScaledVector(up, 0.35); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); globe.add(beam);
  const pulses = [0, 1].map((i) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: gold, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    m.position.copy(home).addScaledVector(up, 0.004); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up); m.userData.o = i * 0.5; globe.add(m); return m;
  });

  // export routes
  const arcMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */`attribute float u; attribute float off; varying float vU; varying float vO; varying float vF;
      void main(){ vU = u; vO = off; vec3 n = normalize(normalMatrix * normalize(position)); vF = smoothstep(-0.25, 0.3, n.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`uniform float uTime; varying float vU; varying float vO; varying float vF;
      void main(){ float h = fract(uTime * 0.16 + vO); float d = h - vU; float tail = (d > 0.0 && d < 0.3) ? 1.0 - d / 0.3 : 0.0;
        vec3 c = mix(vec3(0.008, 0.19, 0.44), vec3(0.78, 0.22, 0.11), tail);
        gl_FragColor = vec4(c, (0.45 + tail * 0.55) * vF); }`,
  });
  US.forEach(([lat, lon], k) => {
    const a = ll(...CHENNAI).normalize(); const b = ll(lat, lon).normalize();
    const p = []; const u = []; const off = []; const n = 96; const ang = a.angleTo(b);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const v = a.clone().multiplyScalar(Math.sin((1 - t) * ang) / Math.sin(ang)).addScaledVector(b, Math.sin(t * ang) / Math.sin(ang));
      v.multiplyScalar(R * (1.003 + Math.sin(Math.PI * t) * (0.2 + k * 0.035)));
      p.push(v.x, v.y, v.z); u.push(t); off.push(k * 0.21);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(u, 1)); g.setAttribute('off', new THREE.Float32BufferAttribute(off, 1));
    globe.add(new THREE.Line(g, arcMat));
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), new THREE.MeshBasicMaterial({ color: 0x02306f }));
    end.position.copy(ll(lat, lon, R * 1.002)); globe.add(end);
  });

  const s = {}; const cur = { x: 0, y: 0, s: 1 }; let first = true;
  // Tilt the pole towards the viewer and sweep between India and North America,
  // so the routes can be followed over the top of the globe.
  rig.rotation.x = 0.62;

  return {
    update(st, dt, t) {
      st.setBlue(0);
      st.blend(st.mobile ? MOB : DESK, s);
      if (first) { Object.assign(cur, s); first = false; }
      for (const k in cur) cur[k] = damp(cur[k], s[k], 4, dt);
      rig.position.set(cur.x, cur.y, 0); rig.scale.setScalar(cur.s);
      rig.rotation.z = -0.12 + st.pointer.x * 0.04; rig.rotation.x = 0.62 - st.pointer.y * 0.1;
      globe.rotation.y = -1.4 + Math.sin(t * 0.13) * 1.15 + st.pointer.x * 0.25;
      dots.material.uniforms.uScale.value = st.renderer.getPixelRatio(); dots.material.uniforms.uSize.value = cur.s;
      arcMat.uniforms.uTime.value = t;
      for (const m of pulses) { const k = (t * 0.5 + m.userData.o) % 1; m.scale.setScalar(0.05 + k * 0.42); m.material.opacity = (1 - k) * 0.9; }
      st.camera.position.x = st.pointer.x * 0.16; st.camera.position.y = st.pointer.y * 0.1; st.camera.lookAt(0, 0, 0);
    },
  };
}
