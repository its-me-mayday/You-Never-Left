/** Bodies that follow the player, not always at the same time. */
import { PI } from '../core/random.js';
import { game, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { angleDelta, headingTo, hypot, lerp } from '../domain/math.js';
import { DARK_ROUND, DRAINED_ROUND } from '../domain/rounds.js';
import { canSee } from '../game/situation.js';
import { holdHandset, isHandsetInHand } from '../phone/phone-call.js';
import { animateHuman, playerBody, shadow } from './human.js';
import { caretaker, figures } from './statues.js';

const TRAIL_SECONDS = 3;
const SHADOW_DELAY = 1.3;
const pose = { arm: 0 };

/** Where the player was some seconds ago: [time, x, z, yaw, y]. */
function past(seconds) {
  const { trail } = game;
  return trail.findLast(([time]) => time <= view.clock - seconds) ?? trail[0];
}

function rememberTrail() {
  game.trail.push([view.clock, player.x, player.z, player.yaw, player.y]);
  while (game.trail.length > 2 && game.trail[0][0] < view.clock - TRAIL_SECONDS) game.trail.shift();
}

export function animateBodies(dt) {
  rememberTrail();
  animateReflectedBody(dt);
  animateShadow(dt);
  animateCaretaker(dt);
  figures.forEach((figure, i) => figure.visible && letBreathe(figure, i));
  if (view.underwater) figures.forEach((figure) => (figure.head.rotation.x = -0.4));
}

/** The player's own body is seen only in mirrors and in the water. */
function animateReflectedBody(dt) {
  const [, x, z, yaw, y] = past(view.reflectionLag);
  const speed = view.reflectionLag
    ? hypot(x - playerBody.position.x, z - playerBody.position.z) / Math.max(dt, 0.001)
    : player.speed;
  playerBody.position.set(x, y, z);
  playerBody.rotation.y = yaw + (view.mirrorTurnsBack && player.room === ROOM.CHANGING ? PI : 0);
  // Stand still long enough, and the reflection raises an arm on its own.
  const raisesArm =
    (shadow.on === 2 || game.round === DRAINED_ROUND) && player.speed < 0.1 && game.habits.standingFor > 1.6;
  pose.arm = lerp(pose.arm, raisesArm ? 2.5 : 0, Math.min(1, dt * 1.4));
  animateHuman(playerBody, dt, Math.min(speed, 3), pose);
  if (isHandsetInHand()) holdHandset(playerBody);
}

/** A second shadow that arrives late; in mode 2 it walks around the player when he stops. */
function animateShadow(dt) {
  shadow.visible = Boolean(shadow.on);
  if (!shadow.on) return;
  const [, x, z, yaw] = past(SHADOW_DELAY);
  const isStill = game.habits.standingFor > 1;
  const speed = hypot(x - shadow.position.x, z - shadow.position.z) / Math.max(dt, 0.001);
  const side = isStill ? 0.75 : 0.2;
  let target = [x + Math.cos(yaw) * side, z - Math.sin(yaw) * side];
  if (shadow.on === 2 && isStill) {
    const angle = view.clock * 0.8;
    target = [player.x + Math.cos(angle) * 1.1, player.z + Math.sin(angle) * 1.1];
  }
  const k = Math.min(1, dt * 3);
  shadow.position.x = lerp(shadow.position.x, target[0], k);
  shadow.position.z = lerp(shadow.position.z, target[1], k);
  shadow.rotation.y = yaw;
  animateHuman(shadow, dt, Math.min(speed, 2), { arm: shadow.on === 2 ? pose.arm * 0.6 : 0 });
}

/**
 * Even those who stand still breathe and sway. In the dark round they stop when they are
 * watched, and that is how one knows.
 */
function letBreathe(figure, i) {
  const { x, y, z } = figure.position;
  const isFrozen = game.round === DARK_ROUND && y === 0 && canSee(x, 1.2, z, 0.5);
  figure.sway = lerp(figure.sway ?? 0, isFrozen ? 0 : 1, 0.05);
  const phase = view.clock + i * 1.7;
  figure.rotation.z = Math.sin(phase * 0.55) * 0.014 * figure.sway;
  figure.rotation.x = Math.sin(phase * 0.41) * 0.01 * figure.sway;
  const chest = 1 + Math.sin(phase * 1.35) * 0.0035 * figure.sway;
  figure.c.scale.set(1, chest, chest);
}

/** He turns towards the player, but only when nobody is looking. */
function animateCaretaker(dt) {
  if (!caretaker.visible) return;
  letBreathe(caretaker, 0);
  const { x, z } = caretaker.position;
  if (canSee(x, 1.4, z, 0.75)) return;
  const wanted = headingTo(x, z, player.x, player.z);
  caretaker.rotation.y += angleDelta(caretaker.rotation.y, wanted) * Math.min(1, dt * 3);
}
