/** Finding evidence and reading it. */
import { tone } from '../audio/synth.js';
import { $, isTouch } from '../core/dom.js';
import { game, isMode } from '../core/state.js';
import { EVIDENCE } from '../domain/evidence.js';
import { documentAbout } from '../domain/people.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { t } from '../i18n/index.js';
import { msg } from '../i18n/translator.js';
import { clearSpeech, murmur } from '../ui/messages.js';
import { evidenceBook, saveEvidence, tonight } from './progress.js';
import { isUncovered } from './search.js';

export const isEvidenceVisible = (index) =>
  !isMode('home', 'end') &&
  game.round < LAST_ROUND &&
  evidenceBook.isLyingAround(index, game.step) &&
  isUncovered(index);

export function collectEvidence(index) {
  const { id } = EVIDENCE[index];
  evidenceBook.collect(index);
  saveEvidence();
  game.openEvidence = index;
  game.mode = 'doc';
  game.readDelay = 0.4;
  clearSpeech();
  writeDocument();
  $('doc').hidden = false;
  tone(392, 392, 0.5, 0.1, 'triangle', 0, 1);
  tone(466, 466, 0.6, 0.1, 'triangle', 0, 1, 0.14);
  tone(369, 366, 1.4, 0.1, 'triangle', 0, 1, 0.3);
  if (id === 'tape') murmur('whisper.stillHere', 0.3);
}

const documentOfStory = (id) => ({ text: `evidence.${id}.text`, diary: `evidence.${id}.diary` });

/** What a piece of evidence says, tonight. */
export const documentTonight = (id) =>
  tonight.plan ? documentAbout(tonight.plan.person, id) : documentOfStory(id);

function writeDocument() {
  const { id } = EVIDENCE[game.openEvidence];
  const { person } = tonight.plan ?? {};
  const { text, diary } = documentTonight(id);
  const progress = evidenceBook.isComplete
    ? t(person ? msg('night.complete', { first: person.first }) : 'evidence.complete')
    : t('evidence.progress', { found: evidenceBook.count, total: EVIDENCE.length });
  $('docN').textContent = t('evidence.found', { name: t(`evidence.${id}.name`) });
  $('docT').textContent = t(text);
  $('docM').textContent = t(diary);
  $('docC').textContent = `${progress} ${t(isTouch ? 'evidence.tapToContinue' : 'evidence.pressToContinue')}`;
}

export function closeDocument() {
  if (!isMode('doc') || game.readDelay > 0) return;
  $('doc').hidden = true;
  game.openEvidence = -1;
  game.mode = 'play';
}

$('doc').addEventListener('click', closeDocument);
