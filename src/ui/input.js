/** Keyboard, mouse and touch. */
import { $ } from '../core/dom.js';
import { settings } from '../core/settings.js';
import { input, isMode, player } from '../core/state.js';
import { clamp, hypot } from '../domain/math.js';
import { holdBreath } from '../game/breath.js';
import { ITEMS, useItem } from '../game/calm.js';
import { closeDocument } from '../game/evidence-search.js';
import { keys } from '../game/movement.js';
import { performAction } from './action-button.js';
import { pendingQuestion, pickOption, skipLine } from './dialogue.js';
import { pauseGame, resumeGame } from './menu.js';
import { canvas, isPointerLocked, lockPointer, toggleFullscreen } from './pointer.js';

const ACT_KEYS = ['KeyE', 'Space', 'Enter'];
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];
const BREATH_KEYS = ['Digit3', 'KeyR'];
const MAX_PITCH = 1.35;
const MOUSE_SPEED = 0.0022;
const FINGER_SPEED = 0.0052;
const STICK_RADIUS = 48;
/** The left part of the screen moves, the rest looks. */
const STICK_AREA = 0.45;

const look = { pointer: null, x: 0, y: 0 };
const stickCentre = { x: 0, y: 0 };

function turnView(dx, dy, speed) {
  const k = (speed * settings.sensitivity) / 10;
  player.yaw -= dx * k;
  player.pitch = clamp(player.pitch - dy * k, -MAX_PITCH, MAX_PITCH);
}

function onKeyDown(event) {
  const { code, repeat, target } = event;
  if (/^(INPUT|SELECT)$/.test(target.tagName)) return;
  keys[code] = true;
  if (code.startsWith('Arrow')) event.preventDefault();
  if (ACT_KEYS.includes(code)) {
    onActKey(event);
    return;
  }
  if (isMode('call')) {
    if (pendingQuestion() && DIGITS.includes(code)) pickOption(DIGITS.indexOf(code));
    return;
  }
  if (repeat) return;
  if (BREATH_KEYS.includes(code)) holdBreath(true);
  if (DIGITS.includes(code)) useItem(ITEMS[DIGITS.indexOf(code)]);
  if (code === 'KeyF') toggleFullscreen();
  if (code === 'KeyP') {
    if (isMode('menu')) resumeGame();
    else pauseGame();
  }
}

function onActKey(event) {
  // A focused button already reacts to Enter and Space.
  if (event.target.tagName === 'BUTTON' && event.code !== 'KeyE') return;
  if (!isMode('doc', 'call', 'play', 'seat')) return;
  event.preventDefault();
  if (!event.repeat) confirm();
}

function confirm() {
  if (isMode('doc')) closeDocument();
  else if (isMode('call')) skipLine();
  else if (isMode('play', 'seat')) performAction();
}

function grabStick({ pointerId, clientX, clientY }) {
  input.stickId = pointerId;
  Object.assign(stickCentre, { x: clientX, y: clientY });
  const stick = $('stick');
  stick.hidden = false;
  stick.style.left = `${clientX}px`;
  stick.style.top = `${clientY}px`;
  stick.firstElementChild.style.transform = '';
}

function moveStick({ clientX, clientY }) {
  let x = clientX - stickCentre.x;
  let y = clientY - stickCentre.y;
  const scale = Math.min(1, STICK_RADIUS / (hypot(x, y) || 1));
  x *= scale;
  y *= scale;
  input.moveX = x / STICK_RADIUS;
  input.moveY = y / STICK_RADIUS;
  $('stick').firstElementChild.style.transform = `translate(${x * 0.7}px,${y * 0.7}px)`;
}

const grabLook = ({ pointerId, clientX, clientY }) =>
  Object.assign(look, { pointer: pointerId, x: clientX, y: clientY });

function onPointerDown(event) {
  if (!isMode('play', 'seat')) return;
  if (event.pointerType === 'mouse') {
    if (isPointerLocked()) performAction();
    else {
      lockPointer();
      grabLook(event);
    }
    return;
  }
  document.body.classList.remove('mouse');
  const isStick = event.clientX < innerWidth * STICK_AREA && isMode('play');
  if (isStick && input.stickId === null) grabStick(event);
  else if (look.pointer === null) grabLook(event);
}

function onPointerMove(event) {
  if (event.pointerId === input.stickId) moveStick(event);
  else if (event.pointerId === look.pointer && !isPointerLocked() && isMode('play', 'seat')) {
    turnView(event.clientX - look.x, event.clientY - look.y, FINGER_SPEED);
    grabLook(event);
  }
}

function onPointerUp({ pointerId }) {
  if (pointerId === input.stickId) {
    Object.assign(input, { stickId: null, moveX: 0, moveY: 0 });
    $('stick').hidden = true;
  }
  if (pointerId === look.pointer) look.pointer = null;
}

function onMouseMove({ movementX, movementY }) {
  if (!isPointerLocked() || !isMode('play', 'seat')) return;
  // Some browsers now and then report a huge jump.
  turnView(clamp(movementX, -160, 160), clamp(movementY, -160, 160), MOUSE_SPEED);
}

export function listenToInput() {
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', ({ code }) => {
    keys[code] = false;
    if (BREATH_KEYS.includes(code)) holdBreath(false);
  });
  addEventListener('blur', () => {
    Object.keys(keys).forEach((code) => (keys[code] = false));
    holdBreath(false);
  });
  addEventListener('mousedown', () => isPointerLocked() && isMode('doc', 'call') && confirm());
  addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  addEventListener('pointermove', onPointerMove);
  addEventListener('pointerup', onPointerUp);
  addEventListener('pointercancel', onPointerUp);
}
