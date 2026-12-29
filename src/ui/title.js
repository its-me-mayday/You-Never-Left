/** The title screen, with the pool behind it. */
import { hideDouble } from '../actors/double.js';
import { shadow } from '../actors/human.js';
import { clearFigures } from '../actors/statues.js';
import { $ } from '../core/dom.js';
import { game, isMode, player, view } from '../core/state.js';
import { stopDisturbances } from '../disturbances/kit.js';
import { ROOM } from '../domain/building.js';
import { stopListening } from '../game/calm.js';
import { endingsSeen, loadNight } from '../game/progress.js';
import { t, translator } from '../i18n/index.js';
import { stopKnocking } from '../interactions/knock.js';
import { releaseSwitch } from '../interactions/pull-switch.js';
import { hangUpAtOnce } from '../phone/phone-call.js';
import { sky, water } from '../render/reflections.js';
import { leaveMachine } from '../vending/machine.js';
import { setPoolSign } from '../world/pool.js';
import { clearSpeech, fadeToBlack, setWhiteRound } from './messages.js';

/** Puts the pool room back as it is on the title screen, whatever was happening. */
export function setTitleScene() {
  stopDisturbances();
  game.timers.clear();
  game.paintedRound = 1;
  $('call').classList.remove('vending', 'phone');
  leaveMachine();
  releaseSwitch();
  stopKnocking();
  hangUpAtOnce();
  game.anxiety = 0;
  stopListening();
  game.round = 1;
  game.lit.fill(1);
  sky.visible = false;
  water.visible = true;
  clearFigures();
  hideDouble();
  shadow.on = 0;
  view.underwater = 0;
  view.reflectionIsFree = false;
  view.watchersOnShore = true;
  setPoolSign('sign.poolTitle');
  player.y = 0;
  view.keyRoom = ROOM.POOL;
  game.fear = 0;
  game.fearTarget = 0;
}

function writeTitle() {
  const night = loadNight();
  const seen = endingsSeen();
  $('resume').hidden = !(night && night.round > 1);
  if (night) $('resume').textContent = t('page.resumeFrom', { round: night.round });
  $('nights').hidden = true;
  $('start').dataset.i18n = 'page.newGame';
  $('start').textContent = t('page.newGame');
  $('memo').textContent = seen ? t('page.endingsSeen', { count: seen }) : '';
}

export function goToTitle() {
  setWhiteRound(false);
  game.mode = 'home';
  $('home').hidden = false;
  $('end').hidden = true;
  $('menuB').hidden = $('dot').hidden = true;
  $('hud').hidden = $('osd').hidden = true;
  clearSpeech();
  fadeToBlack(0);
  Object.assign(player, { x: -6.6, z: -2.2, room: ROOM.POOL });
  setTitleScene();
  writeTitle();
}

translator.onChange(() => isMode('home', 'menu') && writeTitle());
