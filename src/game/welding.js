import * as THREE from 'three';
import { spatial } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { random } from '../core/random.js';
import { game } from '../core/state.js';
import { clamp } from '../domain/math.js';
import { scene } from '../render/renderer.js';
import { makeTexture } from '../render/textures.js';
import { rooms } from '../world/building.js';

function glowTexture() {
  return (
    glowTexture.t ||
    (glowTexture.t = makeTexture(32, 32, (g) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 32, 32);
      const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      q.addColorStop(0, '#fff');
      q.addColorStop(0.15, '#c8e8a0');
      q.addColorStop(0.3, '#182010');
      q.addColorStop(1, '#000');
      g.fillStyle = q;
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#dff';
      g.fillRect(15, 2, 2, 28);
      g.fillRect(2, 15, 28, 2);
    }))
  );
}

const sparks = new THREE.Points(
  new THREE.BufferGeometry(),
  new THREE.PointsMaterial({
    color: 0xffd890,
    size: 0.035,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  }),
);
const sparkStates = [];
sparks.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3).fill(-9), 3));
sparks.frustumCulled = false;
sparks.visible = false;
scene.add(sparks);
for (let i = 0; i < 90; i++) {
  sparkStates.push([0, 0, 0, random()]);
}
const weldingArc = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTexture(),
    color: 0xcfe4ff,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    fog: false,
  }),
);
weldingArc.visible = false;
scene.add(weldingArc);
export function animateWelding(dt) {
  const on = game.phase === 'sealed' && game.sealedTime > 1.6 && game.sealedTime < 9;
  if (game.phase === 'sealed' && game.mode !== 'menu') {
    game.sealedTime += dt;
  }
  sparks.visible = weldingArc.visible = on;
  const m = rooms[0].weld;
  if (game.phase === 'sealed') {
    m.visible = game.sealedTime > 1.6;
    const k = clamp((game.sealedTime - 1.6) / 7, 0.02, 1);
    m.scale.y = k;
    m.position.y = 0.1 + 1.05 * k;
    m.material.color
      .setRGB(1.6, 0.5 + 0.4 * random() * (on ? 1 : 0), 0.12)
      .multiplyScalar(on ? 1 : clamp(1.6 - (game.sealedTime - 9) * 0.25, 0.25, 1));
  }
  // The drops follow the torch up, and stay.
  const top = m.visible ? m.position.y + 1.05 * m.scale.y : 0;
  rooms[0].weldUpTo(top);
  if (!on) {
    return;
  }
  const y = 0.1 + 2.1 * clamp((game.sealedTime - 1.6) / 7, 0, 1);
  const a = sparks.geometry.attributes.position;
  weldingArc.position.set(-1.5, y, 6.72);
  weldingArc.scale.setScalar(0.5 + random() * 1.1);
  for (let i = 0; i < 90; i++) {
    const v = sparkStates[i];
    v[3] -= dt * 1.6;
    if (v[3] < 0) {
      v[3] = 0.4 + random() * 0.6;
      a.setXYZ(i, -1.5, y, 6.72);
      v[0] = (random() - 0.5) * 2.4;
      v[1] = random() * 1.8;
      v[2] = -random() * 2.2;
    }
    v[1] -= dt * 6;
    a.setXYZ(i, a.getX(i) + v[0] * dt, Math.max(0.02, a.getY(i) + v[1] * dt), a.getZ(i) + v[2] * dt);
  }
  a.needsUpdate = true;
  weldSoundIn -= dt;
  if (weldSoundIn < 0) {
    weldSoundIn = 0.05;
    const q = spatial(-1.5, 6.8);
    hiss(3200 + random() * 2600, 1.2, 0.09, 0.16 * q.v, q.pan, 0.3);
    if (random() < 0.3) {
      tone(120, 110, 0.09, 0.09 * q.v, 'sawtooth', q.pan, 0.2);
    }
  }
}
let weldSoundIn = 0;
