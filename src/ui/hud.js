/** What is always on screen: the goal, the round, what to do now and how anxious one is. */
import { $ } from '../core/dom.js';
import { game, isMode } from '../core/state.js';
import { anxietyBars } from '../domain/anxiety.js';
import { EVIDENCE } from '../domain/evidence.js';
import { describeObjective } from '../domain/objective.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { evidenceBook } from '../game/progress.js';
import { currentSituation } from '../game/situation.js';
import { t } from '../i18n/index.js';
import { isPlayerOnPhone } from '../phone/phone-call.js';
import { vending } from '../vending/steps.js';
import { updateKitBar } from './kit-bar.js';
import { isPointerLocked } from './pointer.js';

const FULL_BAR = '▮';
const EMPTY_BAR = '▯';
const BARS = 5;

let written = '';

const isSeated = () => game.mode === 'seat' || game.phase === 'seat';

function goal() {
  if (isSeated()) return t('hud.inBooth');
  if (game.phase === 'sealed') return t('hud.goal');
  return t('hud.goalWithEvidence', { found: evidenceBook.count, total: EVIDENCE.length });
}

function progress() {
  if (isSeated() || game.phase === 'sealed') return '';
  if (game.round === LAST_ROUND) return t('hud.lastRound');
  return t('hud.round', { round: game.round, lights: game.lightsDone });
}

function updateHints() {
  const usesMouse = document.body.classList.contains('mouse');
  const canLook = isMode('play', 'seat');
  document.body.classList.toggle('lock', isPointerLocked());
  $('clickToLook').hidden = !usesMouse || isPointerLocked() || !canLook;
  $('keysHelp').hidden = !usesMouse || !isMode('play') || game.round > 1;
  $('keysHelp').style.opacity = game.time < 16 && game.round === 1 && !game.actionLabel ? 1 : 0;
}

export function updateHud() {
  updateHints();
  const isVisible = isMode('play', 'seat', 'held') && !isPlayerOnPhone() && !vending.on;
  $('hud').hidden = $('osd').hidden = !isVisible || (game.phase === 'seat' && isMode('held'));
  updateKitBar(isVisible && isMode('play', 'held'));
  if (!isVisible) return;
  const bars = anxietyBars(game.anxiety);
  const isNight = game.phase === 'walk' && game.round < LAST_ROUND;
  const lines = [
    goal(),
    progress(),
    `> ${t(describeObjective(currentSituation()))}`,
    isNight ? `${t('hud.anxiety')} ${FULL_BAR.repeat(bars)}${EMPTY_BAR.repeat(BARS - bars)}` : '',
  ];
  if (lines.join('\n') === written) return;
  written = lines.join('\n');
  [$('hudT').textContent, $('hudG').textContent, $('hudO').textContent, $('sig').textContent] = lines;
}
