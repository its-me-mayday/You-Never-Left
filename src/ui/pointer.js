/** Full screen and mouse capture. Browsers may refuse both, and the game goes on without. */
import { $, isTouch } from '../core/dom.js';

export const canvas = $('c');

const ignoreRefusal = (request) => {
  try {
    request()?.catch?.(() => {});
  } catch {
    /* not allowed here */
  }
};

export const isFullscreenSupported = () => Boolean(document.documentElement.requestFullscreen);

export function toggleFullscreen() {
  if (document.fullscreenElement) ignoreRefusal(() => document.exitFullscreen());
  else enterFullscreen();
}

export function enterFullscreen() {
  if (document.fullscreenElement || !isFullscreenSupported()) return;
  ignoreRefusal(() => document.documentElement.requestFullscreen({ navigationUI: 'hide' }));
}

export const isPointerLocked = () => document.pointerLockElement === canvas;

/** Captures the mouse to look around; touch screens do not need it. */
export function lockPointer() {
  if (!isTouch && !isPointerLocked()) ignoreRefusal(() => canvas.requestPointerLock());
}

export const unlockPointer = () => document.pointerLockElement && document.exitPointerLock();
