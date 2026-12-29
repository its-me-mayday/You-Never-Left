/** What is always on screen: the goal, the round, what to do now and how anxious one is. */
import { $ } from '../core/dom.js';
import { game, isMode } from '../core/state.js';
import { anxietyBars } from '../domain/anxiety.js';
import { EVIDENCE } from '../domain/evidence.js';
import { describeObjective } from '../domain/objective.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { evidenceBook, tonight } from '../game/progress.js';
import { currentSituation } from '../game/situation.js';
import { t } from '../i18n/index.js';
import { isPlayerOnPhone } from '../phone/phone-call.js';
import { vending } from '../vending/steps.js';
import { updateKitBar } from './kit-bar.js';
import { isPointerLocked } from './pointer.js';

/** Calm, uneasy, afraid. */
const MOODS = ['#9fe0c0', '#c8e07a', '#ecd052', '#f0a03c', '#ff7448', '#ff4c3c'];
const SVG = 'http://www.w3.org/2000/svg';

let written = '';

const isSeated = () => game.mode === 'seat' || game.phase === 'seat';

function goal() {
  if (isSeated()) return t('hud.inBooth');
  if (!tonight.plan) return t('hud.goal');
  return t(evidenceBook.isComplete ? 'hud.letThemOut' : 'hud.nightGoal');
}

function progress() {
  if (isSeated() || game.phase === 'sealed') return '';
  if (game.round === LAST_ROUND) return t('hud.lastRound');
  return t('hud.round', { round: game.step, lights: game.lightsDone });
}

function updateHints() {
  const usesMouse = document.body.classList.contains('mouse');
  const canLook = isMode('play', 'seat');
  document.body.classList.toggle('lock', isPointerLocked());
  $('clickToLook').hidden = !usesMouse || isPointerLocked() || !canLook;
  $('keysHelp').hidden = !usesMouse || !isMode('play') || game.step > 1 || Boolean(tonight.plan);
  $('keysHelp').style.opacity = game.time < 16 && game.step === 1 && !game.actionLabel ? 1 : 0;
}

export function updateHud() {
  updateHints();
  const isVisible = isMode('play', 'seat', 'held') && !isPlayerOnPhone() && !vending.on;
  $('hud').hidden = $('osd').hidden = !isVisible || (game.phase === 'seat' && isMode('held'));
  updateKitBar(isVisible && isMode('play', 'held'));
  if (!isVisible) return;
  const isNight = game.phase === 'walk' && game.round < LAST_ROUND;
  $('slots').style.display = isSeated() || game.phase === 'sealed' ? 'none' : '';
  $('sig').style.display = isNight ? '' : 'none';
  drawSlots();
  drawAnxiety();
  const lines = [goal(), progress(), `> ${t(describeObjective(currentSituation()))}`];
  if (lines.join('\n') === written) return;
  written = lines.join('\n');
  [$('hudT').textContent, $('hudG').textContent, $('hudO').textContent] = lines;
}

/** One slot for each piece of evidence, empty until it is found. */
function drawSlots() {
  const label = t('hud.evidence', { found: evidenceBook.count, total: EVIDENCE.length });
  if ($('slots').getAttribute('aria-label') === label) return;
  $('slots').setAttribute('aria-label', label);
  [...$('slots').children].forEach((slot, i) => slot.classList.toggle('found', evidenceBook.has(i)));
}

/** The heart beats faster, and turns from green to red. */
function drawAnxiety() {
  const bars = anxietyBars(game.anxiety);
  const label = `${t('hud.anxiety')} ${bars}/${MOODS.length - 1}`;
  if ($('sig').getAttribute('aria-label') === label) return;
  $('sig').setAttribute('aria-label', label);
  $('sig').querySelector('em').textContent = t('hud.anxiety');
  $('sig').style.setProperty('--mood', MOODS[bars]);
  $('sig').style.setProperty('--pulse', `${1.25 - bars * 0.16}s`);
  $('sig')
    .querySelectorAll('.bars i')
    .forEach((bar, i) => bar.classList.toggle('on', i < bars));
}

$('slots').append(
  ...EVIDENCE.map(({ id }) => {
    const slot = document.createElementNS(SVG, 'svg');
    slot.setAttribute('viewBox', '0 0 24 24');
    const icon = document.createElementNS(SVG, 'use');
    icon.setAttribute('href', `#i-${id}`);
    slot.append(icon);
    return slot;
  }),
);
