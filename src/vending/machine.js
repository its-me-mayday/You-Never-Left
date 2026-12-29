/** Buying a drink: something different, and wrong, comes out every time. */
import * as THREE from 'three';
import { caretaker } from '../actors/statues.js';
import { $ } from '../core/dom.js';
import { PI, random } from '../core/random.js';
import { after, game, player, view } from '../core/state.js';
import { storage } from '../core/storage.js';
import { angleDelta } from '../domain/math.js';
import { Sequence } from '../domain/sequence.js';
import { ShuffleBag } from '../domain/shuffle-bag.js';
import { msg } from '../i18n/translator.js';
import { camera, vec } from '../render/renderer.js';
import { startDialogue } from '../ui/dialogue.js';
import { clearSpeech, fadeToBlack, glitch, say } from '../ui/messages.js';
import { lockPointer } from '../ui/pointer.js';
import { lobby } from '../world/vending-machine.js';
import { FLAVOURS } from './flavours.js';
import { OUTCOMES, OUTCOME_IDS } from './outcomes.js';
import { can, rightHand } from './props.js';
import { HAND_TURN, restoreMachine, vending } from './steps.js';

const { bag, tasted } = storage.get('vending', { bag: [], tasted: [] });
const outcomes = new ShuffleBag(OUTCOME_IDS, { random, remaining: bag });
const tastedOutcomes = new Set(tasted.filter((id) => OUTCOME_IDS.includes(id)));

export const tastedCount = () => tastedOutcomes.size;

/** Set by the tests to try one outcome. */
let forced = null;
export const forceOutcome = (id) => (forced = id);

let sequence = null;
/** The clock does not move while the player is drinking. */
let startedAt = 0;

/** The one with the caretaker needs him in the booth. */
const isPossible = (id) => id !== 'alreadyServed' || caretaker.visible;

export function buyDrink() {
  startedAt = game.time;
  game.mode = 'held';
  clearSpeech();
  vending.on = 2;
  vending.cam = [-1.72, 0, 2.0, PI / 2, -0.2];
  restoreMachine();
  after(0.7, () => {
    $('call').classList.add('phone', 'vending');
    startDialogue([askFlavour()], pourDrink);
  });
}

const askFlavour = () => ({
  question: 'vending.choose',
  options: FLAVOURS.map(({ name }) => ({ text: msg('report.plain', { value: name }) })),
  onPick: (index) => (vending.flavour = index),
});

function pourDrink() {
  $('call').classList.remove('phone', 'vending');
  game.mode = 'held';
  const id = forced ?? outcomes.draw(isPossible);
  Object.assign(vending, { on: 1, isHolding: 0, hand: null, spin: 0 });
  sequence = new Sequence(OUTCOMES[id](), {
    onStep: () => Object.assign(vending, { raise: 0, cue: 0 }),
    onEnd: () => finishDrink(id),
  });
  sequence.start();
}

function finishDrink(id) {
  leaveMachine();
  lobby.flap.rotation.x = -0.16;
  view.underwater = 0;
  fadeToBlack(0, 200);
  tastedOutcomes.add(id);
  storage.set('vending', { bag: outcomes.remaining, tasted: [...tastedOutcomes] });
  Object.assign(player, { x: -2.36, y: 0, z: 1.98 });
  game.time = startedAt;
  game.trail = [];
  game.mode = 'play';
  glitch(0.3, 0.4);
  say(`vending.${id}`, 4.5);
  lockPointer();
}

/** Puts everything back in its place, even halfway through. */
export function leaveMachine() {
  if (!vending.on && !vending.zoom) return;
  vending.on = 0;
  vending.zoom = 0;
  sequence = null;
  restoreMachine();
}

export function moveBuyer(dt) {
  if (!vending.on || !vending.cam) {
    return;
  }
  const k = 1 - Math.exp(-dt * (vending.on === 2 ? 5 : 7));
  const [x, y, z, w, p] = vending.cam;
  player.x += (x - player.x) * k;
  player.y += (y - player.y) * k;
  player.z += (z - player.z) * k;
  player.yaw += angleDelta(player.yaw, w) * k;
  player.pitch += (p - player.pitch) * k;
}

/** Hands and can, once the camera is in place. */
export function animateVending(dt) {
  lobby.machineDim = vending.on === 1 ? vending.brightness : 1;
  const fov = (innerWidth < innerHeight ? 78 : 70) * (1 - vending.zoom);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (vending.on === 1) {
    camera.updateMatrixWorld();
    sequence.update(dt);
  }
  // The last step may have just ended.
  if (vending.on === 1) followHand(dt);
  else rightHand.visible = false;
}

function followHand(dt) {
  const k = 1 - Math.exp(-dt * 11);
  vending.p.lerp(vending.tp, k);
  vending.q.slerp(vending.tq, k);
  rightHand.visible = Boolean(vending.hand);
  rightHand.I.visible = vending.hand === 'I';
  rightHand.G.visible = vending.hand === 'G';
  rightHand.position.copy(vending.p);
  rightHand.quaternion.copy(vending.q).multiply(HAND_TURN);
  if (!vending.isHolding) return;
  const spin = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, vending.spin, 0));
  can.visible = true;
  can.position.copy(vending.p).add(vec(0, vending.raise, 0).applyQuaternion(vending.q));
  can.quaternion.copy(vending.q).multiply(spin);
}
