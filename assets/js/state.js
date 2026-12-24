/* Shared state between the DOM layer (app.js) and the WebGL layer (gl/main.js). */
export const state = {
  // viewport
  w: window.innerWidth,
  h: window.innerHeight,
  dpr: Math.min(window.devicePixelRatio || 1, 1.75),
  // scroll
  scrollY: 0,
  scrollMax: 1,
  progress: 0,          // 0..1 over the whole document
  heroT: 0,             // 0..1 as the hero leaves the viewport
  processT: 0,          // 0..1 across the manufacturing steps (home + manufacturing page)
  sectionT: 0,          // 0..1 position of the viewport inside the active "stage" section
  // pointer (normalised -1..1, y up)
  mx: 0,
  my: 0,
  pointerFine: window.matchMedia('(pointer: fine)').matches,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  // lifecycle flags
  glReady: false,
  ready: false,
  // page scene id
  scene: document.body.dataset.scene || 'home',
  // event hooks
  listeners: {},
  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); },
  emit(evt, data) { (this.listeners[evt] || []).forEach((fn) => fn(data)); },
};
