/** The player's eyes. */
import { settings } from '../core/settings.js';
import { game, isMode, player, view } from '../core/state.js';
import { EYE_HEIGHT } from '../domain/gaze.js';
import { Weighted } from '../domain/math.js';
import { breathing } from '../game/breath.js';
import { headTiltWhileDrinking } from '../hands/first-person.js';
import { camera } from './renderer.js';

const SEATED_EYES = 1.55;

const stride = new Weighted();
const lungs = new Weighted();
const height = new Weighted(EYE_HEIGHT);

export function placeCamera(dt) {
  const { clock } = view;
  if (isMode('home', 'end')) {
    camera.position.set(-6.2, 1.5, -3 + Math.sin(clock * 0.07) * 0.5);
    camera.rotation.set(-0.13, -1.12 + Math.sin(clock * 0.09) * 0.1, 0);
    return;
  }
  const isSeated = isMode('seat') || game.phase === 'seat';
  const bob = isSeated ? 0 : 0.024 * stride.follow(Math.min(1, player.speed / 2), 0.35, dt);
  // A deep breath lifts the shoulders.
  const chest = breathing.isActive ? breathing.air * 0.022 : Math.sin(clock * 1.1) * 0.006;
  const lift = lungs.follow(chest, 0.25, dt);
  const unease = settings.effects ? Math.sin(clock * 0.43) * 0.02 * game.fear : 0;
  camera.position.set(
    player.x,
    player.y +
      height.follow(isSeated ? SEATED_EYES : EYE_HEIGHT, 0.4, dt) +
      Math.sin(player.bob) * bob +
      lift,
    player.z,
  );
  camera.rotation.set(
    player.pitch + headTiltWhileDrinking(),
    player.yaw,
    Math.sin(player.bob * 0.5) * bob * 0.35 + unease + view.tilt,
  );
}

export function swayUnderwater() {
  if (view.underwater) camera.position.y += Math.sin(view.clock * 1.3) * 0.06;
}
