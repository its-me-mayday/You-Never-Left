/** Bodies that follow the player, not always at the same time. */
import { PI } from '../core/random.js';
import { game, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { angleDelta, clamp, headingTo, hypot, lerp, portion } from '../domain/math.js';
import { DARK_ROUND, DRAINED_ROUND } from '../domain/rounds.js';
import { canSee } from '../game/situation.js';
import { armsFromOutside } from '../hands/first-person.js';
import { holdHandset, isHandsetInHand } from '../phone/phone-call.js';
import { animateHuman, playerBody, shadow } from './human.js';
import { caretaker, figures } from './statues.js';

const TRAIL_SECONDS = 3;
const SHADOW_DELAY = 1.3;
const pose = { arm: 0, left: 0, right: 0, both: 0, head: 0 };
/** Farther than this the neck does not turn, and the body has to. */
const NECK = 0.75;
let shoulders = 0;
let pace = 0;

/** Where the player was some seconds ago: [time, x, z, yaw, y]. */
function past(seconds) {
  const { trail } = game;
  const wanted = view.clock - seconds;
  const index = trail.findLastIndex(([time]) => time <= wanted);
  if (index < 0) return trail[0];
  const before = trail[index];
  const next = trail[index + 1];
  if (!next) return before;
  const k = clamp((wanted - before[0]) / (next[0] - before[0] || 1), 0, 1);
  const [, x, z, yaw, y] = before;
  return [
    wanted,
    lerp(x, next[1], k),
    lerp(z, next[2], k),
    yaw + angleDelta(yaw, next[3]) * k,
    lerp(y, next[4], k),
  ];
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
  // The head turns first, and the body comes after it, sooner when walking.
  const turn = angleDelta(shoulders, yaw);
  shoulders += turn * portion(speed > 0.3 ? 9 : 3.5, dt);
  const left = clamp(angleDelta(shoulders, yaw), -NECK, NECK);
  shoulders = yaw - left;
  pose.head = left;
  playerBody.rotation.y = shoulders + (view.mirrorTurnsBack && player.room === ROOM.CHANGING ? PI : 0);
  // Stand still long enough, and the reflection raises an arm on its own.
  const raisesArm =
    (shadow.on === 2 || game.round === DRAINED_ROUND) && player.speed < 0.1 && game.habits.standingFor > 1.6;
  pose.arm = lerp(pose.arm, raisesArm ? 2.5 : 0, portion(1.4, dt));
  const arms = armsFromOutside();
  pose.left = lerp(pose.left, raisesArm ? 0 : arms.torch, portion(5, dt));
  pose.right = lerp(pose.right, arms.right, portion(6, dt));
  pose.both = lerp(pose.both, arms.both, portion(6, dt));
  playerBody.torch.isWorn = pose.left > 0.2;
  pace = lerp(pace, Math.min(speed, 3), portion(9, dt));
  animateHuman(playerBody, dt, pace, pose);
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
  const k = portion(3, dt);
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
  caretaker.rotation.y += angleDelta(caretaker.rotation.y, wanted) * portion(3, dt);
}
