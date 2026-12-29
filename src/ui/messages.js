/** Words that appear over the scene, and the effects that come with them. */
import { whisper } from '../audio/sounds.js';
import { $ } from '../core/dom.js';
import { random } from '../core/random.js';
import { settings } from '../core/settings.js';
import { game, view } from '../core/state.js';
import { t } from '../i18n/index.js';
import { effects } from '../render/post.js';

const FANCY_LETTER = 0.13;
const SHAKY_LETTER = 0.2;

function letter(character) {
  const span = document.createElement('span');
  span.textContent = character;
  if (/\p{L}/u.test(character) && random() < FANCY_LETTER) span.classList.add('fancy');
  if (random() < SHAKY_LETTER) {
    span.classList.add('shaky');
    span.style.animationDelay = `${-random()}s`;
  }
  return span;
}

/** Writes a text letter by letter, as if it had been scratched. Screen readers get it whole. */
export function scratchText(element, text) {
  element.setAttribute('aria-label', text);
  const words = text.split(' ').map((word) => {
    const span = document.createElement('span');
    span.className = 'word';
    span.ariaHidden = 'true';
    span.append(...[...word].map(letter));
    return span;
  });
  element.replaceChildren(...words.flatMap((word, i) => (i ? [' ', word] : [word])));
}

/** @param {import('../i18n/translator.js').Message} message */
export function say(message, seconds = 3.6, isWhispered = true) {
  const text = t(message);
  scratchText($('say'), text);
  $('say').style.opacity = 1;
  game.sayLeft = seconds + text.length * 0.03;
  if (isWhispered) whisper(text, 0.13, random() * 1.4 - 0.7);
}

/** Someone says it under their breath: the rhythm can be heard, not the words. */
export const murmur = (message, volume, pan) => whisper(t(message), volume, pan);

export function fadeSpeech(dt) {
  if (game.sayLeft <= 0) return;
  game.sayLeft -= dt;
  if (game.sayLeft <= 0) $('say').style.opacity = 0;
}

/** Removes the words and the button at once, because something else needs attention. */
export function clearSpeech() {
  $('say').style.opacity = 0;
  game.sayLeft = 0;
  game.actionLabel = '';
  $('act').hidden = true;
}

export function fadeToBlack(opacity, milliseconds = 0) {
  $('black').style.transition = `opacity ${milliseconds}ms`;
  $('black').style.opacity = opacity;
}

export function glitch(seconds = 0.5, strength = 1) {
  effects.ca = Math.max(effects.ca, 2.4 * strength);
  effects.warp = Math.max(effects.warp, strength);
  if (settings.effects) effects.neg = 0.5 * strength;
  view.flickerLeft = Math.max(view.flickerLeft, seconds);
}

/** The last round is white: words need the opposite contrast. */
export const setWhiteRound = (isWhite) => document.body.classList.toggle('white', isWhite);
