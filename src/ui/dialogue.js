/** Lines on a dark background, one at a time, with questions in between. */
import { clack, whisper } from '../audio/sounds.js';
import { $ } from '../core/dom.js';
import { game } from '../core/state.js';
import { t } from '../i18n/index.js';
import { clearSpeech, scratchText } from './messages.js';
import { lockPointer } from './pointer.js';

const BUTTONS = [0, 1, 2, 3].map((i) => $(`a${i}`));
const READING_TIME = 1.9;
const SECONDS_PER_LETTER = 0.052;
/** Protects from skipping a line with the tap that closed the previous one. */
const SHORTEST_LINE = 0.45;

let queue = [];
let question = null;
let whenDone = null;

/**
 * @typedef {import('../i18n/translator.js').Message} Message
 * @typedef {{ question: Message, options: { text: Message, replies?: Message[] }[],
 *   onPick?: (index: number) => void }} Question
 */

export const pendingQuestion = () => question;

/** @param {(Message | Question)[]} lines */
export function startDialogue(lines, onDone) {
  game.mode = 'call';
  queue = lines.slice();
  whenDone = onDone;
  $('call').hidden = false;
  clearSpeech();
  if (document.pointerLockElement && lines.some((line) => line.question)) document.exitPointerLock();
  nextLine();
}

export function updateDialogue(dt) {
  game.lineMinimum -= dt;
  game.lineLeft -= dt;
  if (game.lineLeft <= 0) nextLine();
}

/** A line that is still being said, so that whoever speaks can move. */
export const isSpeaking = () =>
  game.mode === 'call' && !question && game.lineMinimum > SHORTEST_LINE - READING_TIME;

function nextLine() {
  BUTTONS.forEach((button) => (button.hidden = true));
  if (!queue.length) {
    finishDialogue();
    return;
  }
  const line = queue.shift();
  question = line.question ? line : null;
  const text = t(question ? question.question : line);
  scratchText($('callP'), text);
  whisper(text, 0.26, 0);
  game.lineMinimum = SHORTEST_LINE;
  game.lineLeft = question ? Infinity : READING_TIME + text.length * SECONDS_PER_LETTER;
  if (question) showOptions(question);
}

function finishDialogue() {
  $('call').hidden = true;
  question = null;
  game.mode = 'play';
  const callback = whenDone;
  whenDone = null;
  callback?.();
}

function showOptions(asked) {
  asked.options.forEach(({ text, replies = [] }, index) => {
    const button = BUTTONS[index];
    button.hidden = false;
    button.textContent = t(text);
    button.onclick = (event) => {
      event.stopPropagation();
      if (game.lineMinimum > 0 || question !== asked) return;
      clack(0.3);
      lockPointer();
      asked.onPick?.(index);
      queue.unshift(...replies);
      nextLine();
    };
  });
}

/** Keyboard shortcut for an option, counted from 0. */
export const pickOption = (index) => BUTTONS[index] && !BUTTONS[index].hidden && BUTTONS[index].click();

/** Goes on, if the line has been there long enough and is not a question. */
export function skipLine() {
  if (game.mode === 'call' && !question && game.lineMinimum <= 0) nextLine();
}

$('call').addEventListener('click', skipLine);
