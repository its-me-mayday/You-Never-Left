/** What is always on screen: the goal, the round, what to do now and how close the evidence is. */
import { hiss } from '../audio/synth.js';
import { $ } from '../core/dom.js';
import { random } from '../core/random.js';
import { game, isMode, player } from '../core/state.js';
import { EVIDENCE } from '../domain/evidence.js';
import {
  describeDirection,
  describeObjective,
  evidenceSignal,
  objectiveTarget,
  secondsBeforeArrow,
} from '../domain/objective.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { evidenceAt, isEvidenceVisible } from '../game/evidence-search.js';
import { evidenceBook } from '../game/progress.js';
import { currentSituation, distanceTo } from '../game/situation.js';
import { t } from '../i18n/index.js';
import { isPlayerOnPhone } from '../phone/phone-call.js';
import { vending } from '../vending/steps.js';
import { isPointerLocked } from './pointer.js';

const FULL_BAR = '▮';
const EMPTY_BAR = '▯';
const BARS = 5;

let written = '';
let tickIn = 0;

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

function arrow(situation) {
  if (!isMode('play') || game.isPinned || game.roomTime < secondsBeforeArrow(situation)) return '';
  const target = objectiveTarget(situation);
  return target ? `  ${t(describeDirection(player, target))}` : '';
}

/** Bars for the nearest evidence in this room, with a tick that gets faster. */
function signal(dt) {
  if (!isMode('play')) return 0;
  const distance = Math.min(
    ...EVIDENCE.map((item, index) => {
      if (item.room !== player.room || !isEvidenceVisible(index)) return Infinity;
      const [x, , z] = evidenceAt(index);
      return distanceTo(x, z);
    }),
  );
  const bars = evidenceSignal(distance);
  if (!bars) return 0;
  tickIn -= dt;
  if (tickIn < 0) {
    tickIn = 0.25 + distance * 0.22;
    hiss(3400 + random() * 900, 3, 0.05, 0.05 + 0.03 * bars, 0, 0.1);
  }
  return bars;
}

function updateHints() {
  const usesMouse = document.body.classList.contains('mouse');
  const canLook = isMode('play', 'seat');
  document.body.classList.toggle('lock', isPointerLocked());
  $('clickToLook').hidden = !usesMouse || isPointerLocked() || !canLook;
  $('keysHelp').hidden = !usesMouse || !isMode('play') || game.round > 1;
  $('keysHelp').style.opacity = game.time < 16 && game.round === 1 && !game.actionLabel ? 1 : 0;
}

export function updateHud(dt) {
  updateHints();
  const isVisible = isMode('play', 'seat', 'held') && !isPlayerOnPhone() && !vending.on;
  $('hud').hidden = $('osd').hidden = !isVisible || (game.phase === 'seat' && isMode('held'));
  if (!isVisible) return;
  const situation = currentSituation();
  const bars = signal(dt);
  const lines = [
    goal(),
    progress(),
    `> ${t(describeObjective(situation))}${arrow(situation)}`,
    bars ? `${t('hud.evidenceNear')} ${FULL_BAR.repeat(bars)}${EMPTY_BAR.repeat(BARS - bars)}` : '',
  ];
  if (lines.join('\n') === written) return;
  written = lines.join('\n');
  [$('hudT').textContent, $('hudG').textContent, $('hudO').textContent, $('sig').textContent] = lines;
}
