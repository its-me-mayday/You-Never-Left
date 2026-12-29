import * as THREE from 'three';
import { playerBody, setBodyVisible } from '../actors/human.js';
import { figures, statueMaterial } from '../actors/statues.js';
import { settings } from '../core/settings.js';
import { game, isMode, player, view } from '../core/state.js';
import { headingTo } from '../domain/math.js';
import { hideFromMirrors } from '../hands/first-person.js';
import { doors, rooms } from '../world/building.js';
import { switches } from '../world/switches.js';
import {
  blendMaterial,
  bloomMaterial,
  effects,
  finalMaterial,
  screenCamera,
  screenQuad,
  screenScene,
} from './post.js';
import { mirror, renderReflection, sky, water } from './reflections.js';
import { bloomTargets, camera, frameTargets, renderer, scene, sceneTarget } from './renderer.js';

let frameIndex = 0;
export function drawFrame() {
  const r = player.room;
  const home = isMode('home', 'end');
  const vr = home ? 3 : r;
  rooms.forEach((o, i) => {
    const di = doors.find((d) => d.r.includes(i) && d.r.includes(vr));
    o.g.visible = i === vr || !!(di && di.o > 0.01);
  });
  doors.forEach((d) => (d.g.visible = d.r.some((i) => rooms[i].g.visible)));
  switches.forEach((s, i) => {
    if (s) {
      s.g.visible = rooms[i].g.visible;
    }
  });
  renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(null);
  /* the reflection shows things that are not in the room */
  let m = null;
  if (vr === 3) {
    m = sky.visible ? sky : water.visible && camera.position.y > -0.1 ? water : null;
  } else if (vr === 1 && (player.z > 2.4 || player.x < -10)) {
    m = mirror;
  }
  const mp = playerBody.position.clone();
  const mr = playerBody.rotation.y;
  const keep = figures.map((f) => f.visible);
  if (m) {
    setBodyVisible(playerBody, !view.noReflection && !home && game.mode !== 'seat');
    playerBody.visible = !home;
    if (view.noReflection) {
      playerBody.visible = false;
    }
    if (m === sky && view.reflectionIsFree) {
      playerBody.position.set(-6, 0, -7);
      playerBody.rotation.y = headingTo(-6, -7, player.x, player.z);
    }
    if (m === water && view.watchersOnShore) {
      (home
        ? [[-1.5, -14.7]]
        : [
            [-0.5, -9.4],
            [2.4, -10.6],
            [5, -9.2],
            [7.9, -10.2],
          ]
      )
        .slice(0, home ? 1 : 4)
        .forEach((a, i) => {
          const f = figures[10 + i];
          f.position.set(a[0], 0, a[1]);
          f.rotation.y = headingTo(...a, camera.position.x, camera.position.z);
          f.head.rotation.set(0, 0, i === 2 ? 0.5 : 0);
          f.visible = true;
        });
    }
    if (m === water && view.watchersOnShore && !home) {
      statueMaterial.emissive.setHex(0x3f8078);
    }
    const showHands = hideFromMirrors();
    renderReflection(m);
    showHands();
    statueMaterial.emissive.setHex(0);
    playerBody.position.copy(mp);
    playerBody.rotation.y = mr;
    playerBody.visible = true;
    figures.forEach((f, i) => (f.visible = keep[i]));
    renderer.shadowMap.needsUpdate = true;
  }
  setBodyVisible(playerBody, false);
  playerBody.visible = !home && game.mode !== 'seat' && game.phase !== 'seat';
  renderer.setRenderTarget(sceneTarget);
  renderer.clear();
  renderer.render(scene, camera);
  const A = frameTargets[frameIndex];
  const B = frameTargets[frameIndex ^ 1];
  frameIndex ^= 1;
  const tm = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  screenQuad.material = blendMaterial;
  blendMaterial.uniforms.a.value = sceneTarget.texture;
  blendMaterial.uniforms.b.value = B.texture;
  blendMaterial.uniforms.k.value = effects.mem;
  renderer.setRenderTarget(A);
  renderer.render(screenScene, screenCamera);
  screenQuad.material = bloomMaterial;
  for (let k = 0; k < 4; k++) {
    bloomMaterial.uniforms.a.value = k ? bloomTargets[(k + 1) % 2].texture : A.texture;
    bloomMaterial.uniforms.s.value = k ? 0 : 1;
    const w = k < 2 ? 1.2 : 3;
    const z = bloomTargets[0];
    bloomMaterial.uniforms.d.value.set(k % 2 ? 0 : w / z.width, k % 2 ? w / z.height : 0);
    renderer.setRenderTarget(bloomTargets[k % 2]);
    renderer.render(screenScene, screenCamera);
  }
  finalMaterial.uniforms.bl.value = bloomTargets[1].texture;
  screenQuad.material = finalMaterial;
  const u = finalMaterial.uniforms;
  u.a.value = A.texture;
  u.t.value = view.clock % 100;
  u.ca.value = effects.ca;
  u.warp.value = effects.warp;
  u.un.value = effects.under;
  u.fl.value = effects.flash;
  u.sat.value = effects.sat;
  u.neg.value = effects.neg;
  u.vig.value = game.round === 5 && !home ? 0.2 : 1 + game.fear * 0.35;
  u.gr.value = 0.04 + game.fear * 0.03 + game.anxiety * 0.05;
  u.as.value = camera.aspect;
  u.ret.value = settings.retro ? 1 : 0;
  renderer.setRenderTarget(null);
  renderer.render(screenScene, screenCamera);
  renderer.toneMapping = tm;
}
