/** Finding evidence and reading it. */
import { tone } from '../audio/synth.js';
import { $, isTouch } from '../core/dom.js';
import { game, isMode } from '../core/state.js';
import { EVIDENCE } from '../domain/evidence.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { t } from '../i18n/index.js';
import { clearSpeech, murmur } from '../ui/messages.js';
import { evidenceBook, saveEvidence } from './progress.js';
import { isUncovered } from './search.js';

export const isEvidenceVisible = (index) =>
  !isMode('home', 'end') &&
  game.round < LAST_ROUND &&
  evidenceBook.isLyingAround(index, game.round) &&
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

function writeDocument() {
  const { id } = EVIDENCE[game.openEvidence];
  const progress = evidenceBook.isComplete
    ? t('evidence.complete')
    : t('evidence.progress', { found: evidenceBook.count, total: EVIDENCE.length });
  $('docN').textContent = t('evidence.found', { name: t(`evidence.${id}.name`) });
  $('docT').textContent = t(`evidence.${id}.text`);
  $('docM').textContent = t(`evidence.${id}.diary`);
  $('docC').textContent = `${progress} ${t(isTouch ? 'evidence.tapToContinue' : 'evidence.pressToContinue')}`;
}

export function closeDocument() {
  if (!isMode('doc') || game.readDelay > 0) return;
  $('doc').hidden = true;
  game.openEvidence = -1;
  game.mode = 'play';
}

$('doc').addEventListener('click', closeDocument);
