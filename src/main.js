/** Starts the game and keeps it going. */
import { $, isTouch } from './core/dom.js';
import { game, isMode } from './core/state.js';
import { debug, exposeDebug } from './debug.js';
import { clamp } from './domain/math.js';
import { simulate } from './game/simulation.js';
import { animateWorld } from './render/animate.js';
import { drawFrame } from './render/draw.js';
import { reduceDetail } from './render/renderer.js';
import { snapVertices } from './render/vertex-jitter.js';
import { updateBreathBubble } from './ui/breath-bubble.js';
import { updateHud } from './ui/hud.js';
import { listenToInput } from './ui/input.js';
import { openFriendsLink } from './ui/nights.js';
import { goToTitle } from './ui/title.js';
import { buildWorld } from './world/build.js';

const MIN_STEP = 0.001;
const MAX_STEP = 0.05;
/** Every so many frames, a device that cannot keep up gets a coarser picture. */
const WATCHED_FRAMES = 90;
const SLOW_FRAMES = 55;

export function tick(dt) {
  updateHud();
  updateBreathBubble(dt);
  if (isMode('doc')) game.readDelay -= dt;
  if (isMode('play', 'held', 'call', 'seat')) simulate(dt);
  if (!isMode('menu')) animateWorld(dt);
}

let last = 0;
let frames = 0;
let slowFrames = 0;

function loop(now) {
  requestAnimationFrame(loop);
  if (debug.isPaused) return;
  const elapsed = (now - last) / 1000 || 0.016;
  last = now;
  tick(clamp(elapsed, MIN_STEP, MAX_STEP));
  if (!isMode('menu')) drawFrame();
  watchSpeed(elapsed);
}

function watchSpeed(elapsed) {
  // Half a second or more is a tab that was in the background, not a slow device.
  if (elapsed > 0.034 && elapsed < 0.5) slowFrames++;
  if (++frames <= WATCHED_FRAMES) return;
  if (slowFrames > SLOW_FRAMES) reduceDetail();
  frames = slowFrames = 0;
}

snapVertices();
buildWorld();
listenToInput();
document.body.classList.toggle('mouse', !isTouch);
$('boot').addEventListener('animationend', ({ target }) => target.remove());
goToTitle();
openFriendsLink();
exposeDebug(tick);
requestAnimationFrame(loop);
