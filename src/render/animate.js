/** Moves everything that is on screen, after the game has taken its step. */
import { animateBodies } from '../actors/bodies.js';
import { animateFaces } from '../actors/faces.js';
import { playAmbience } from '../audio/ambience.js';
import { $ } from '../core/dom.js';
import { random } from '../core/random.js';
import { game, view } from '../core/state.js';
import { animateDisturbances } from '../disturbances/director.js';
import { lerp } from '../domain/math.js';
import { animateWelding } from '../game/welding.js';
import { animateHands } from '../hands/first-person.js';
import { moveToGlass } from '../interactions/knock.js';
import { animateSparks } from '../interactions/props.js';
import { animatePull, moveToSwitch } from '../interactions/pull-switch.js';
import { animatePhone, walkToPhone } from '../phone/phone-call.js';
import { animateMovedDoor } from '../surreal/doors.js';
import { animateCopies } from '../surreal/switches.js';
import { animateTilt } from '../surreal/tilt.js';
import { animateVending, moveBuyer } from '../vending/machine.js';
import { animateEvidence } from '../world/evidence-view.js';
import { animateFixtures } from '../world/fixtures.js';
import { placeCamera, swayUnderwater } from './camera-rig.js';
import { animateLights, animateTorch } from './lighting.js';
import { animatePicture } from './picture.js';
import { causticUniforms } from './textures.js';

/** How quickly a value gets where it is going, whatever the frame rate. */
export function animateWorld(dt) {
  animateDisturbances(dt);
  walkToPhone();
  moveBuyer(dt);
  moveToSwitch(dt);
  moveToGlass(dt);
  animateWelding(dt);
  view.clock += dt;
  causticUniforms.t.value = view.clock;
  animateBodies(dt);
  animateFixtures(dt);
  animateLights(dt);
  animateTorch();
  animateTilt(dt);
  animateMovedDoor();
  animateCopies();
  placeCamera(dt);
  // The hands are placed in front of the camera, so they come after it.
  animatePhone(dt);
  animateVending(dt);
  animatePull();
  animateHands(dt);
  animateSparks(dt);
  swayUnderwater();
  game.fear = lerp(game.fear, game.fearTarget, Math.min(1, dt * (game.fearTarget > game.fear ? 2 : 0.6)));
  flickerTimecode(dt);
  animateEvidence();
  animateFaces(dt);
  animatePicture(dt);
  playAmbience(dt);
}

/** The recorder on screen keeps losing the seconds. */
function flickerTimecode(dt) {
  if (random() < dt * 0.5) $('osdS').textContent = random() < 0.8 ? '00' : '97';
}
