import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { pixelRatio, settings } from '../core/settings.js';
import { t } from '../i18n/index.js';

export let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas: $('c'),
    powerPreference: 'high-performance',
  });
} catch (e) {
  $('start').textContent = t('page.loadFailed');
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputEncoding = THREE.LinearEncoding;
renderer.autoClear = true;
const LOWEST_DETAIL = 0.6;
/** Pixels drawn for each CSS pixel right now. */
const detail = { ratio: pixelRatio() };
export const resetDetail = () => (detail.ratio = pixelRatio());
export function reduceDetail() {
  if (detail.ratio <= LOWEST_DETAIL) return;
  detail.ratio = Math.max(LOWEST_DETAIL, detail.ratio * 0.78);
  resize();
}
export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x020608, 0.03);
scene.background = new THREE.Color(0x020406);
export const camera = new THREE.PerspectiveCamera(72, 1, 0.06, 60);
camera.rotation.order = 'YXZ';
export const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const targetOptions = {
  stencilBuffer: true,
  /* 24-bit depth */ minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
};
const makeTarget = (w, h, ms) => {
  const t =
    ms && renderer.capabilities.isWebGL2
      ? new THREE.WebGLMultisampleRenderTarget(w, h, targetOptions)
      : new THREE.WebGLRenderTarget(w, h, targetOptions);
  t.texture.encoding = THREE.sRGBEncoding;
  return t;
};
export const targetSize = new THREE.Vector2();
export let bloomTargets = [];
export let sceneTarget;
export let frameTargets = [];
export let mirrorTarget;
export function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setPixelRatio(detail.ratio);
  renderer.setSize(w, h, false);
  const hb = Math.floor(h * detail.ratio);
  const H = settings.retro
    ? Math.max(2, Math.round(hb / Math.max(2, Math.round(hb / (w < h ? 560 : 640)))))
    : Math.max(2, (h * detail.ratio) | 0);
  const W = settings.retro ? Math.round((H * w) / h) : Math.max(2, (w * detail.ratio) | 0);
  [sceneTarget, mirrorTarget, ...frameTargets].forEach((r) => r && r.dispose());
  sceneTarget = makeTarget(W, H, true);
  mirrorTarget = makeTarget(W >> 1, H >> 1);
  frameTargets = [makeTarget(W, H), makeTarget(W, H)];
  bloomTargets.forEach((t) => t.dispose());
  bloomTargets = [0, 1].map(() => makeTarget(Math.max(2, W >> 2), Math.max(2, H >> 2)));
  if (settings.retro) {
    frameTargets.forEach((t) => (t.texture.magFilter = THREE.NearestFilter));
  }
  targetSize.set(W, H);
  camera.aspect = w / h;
  camera.fov = w < h ? 78 : 70;
  camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);
