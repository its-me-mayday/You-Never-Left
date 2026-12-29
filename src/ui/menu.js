/** Pause, options and language. */
import { applyVolume, resumeAudio, startAudio, suspendAudio } from '../audio/synth.js';
import { $ } from '../core/dom.js';
import { changeSetting, settings } from '../core/settings.js';
import { game, isMode } from '../core/state.js';
import { describeObjective } from '../domain/objective.js';
import { tonight } from '../game/progress.js';
import { currentSituation } from '../game/situation.js';
import { changeLanguage, languageName, t, translatePage, translator } from '../i18n/index.js';
import { resetDetail, resize } from '../render/renderer.js';
import { writeDiary } from './diary.js';
import {
  isFullscreenSupported,
  isPointerLocked,
  lockPointer,
  toggleFullscreen,
  unlockPointer,
} from './pointer.js';
import { goToTitle } from './title.js';

let modeBeforePause = 'play';

function whereNow() {
  if (modeBeforePause === 'home') return '';
  if (modeBeforePause === 'seat' || game.phase === 'seat') return t('menu.whereSeated');
  const objective = t(describeObjective(currentSituation()));
  const now = t('menu.whereNow', {
    round: game.step,
    objective: objective[0].toLowerCase() + objective.slice(1),
  });
  return tonight.plan ? `${now} ${t(`night.rule.${tonight.plan.rule}`)}` : now;
}

function open(from) {
  modeBeforePause = from;
  game.mode = 'menu';
  $('menu').hidden = false;
  $('quit').hidden = from === 'home';
  $('where').textContent = whereNow();
  writeDiary();
}

export function pauseGame() {
  if (!isMode('play', 'seat')) return;
  open(game.mode);
  unlockPointer();
  suspendAudio();
}

function openOptions() {
  $('home').hidden = true;
  open('home');
}

export function resumeGame() {
  if (!isMode('menu')) return;
  $('menu').hidden = true;
  game.mode = modeBeforePause;
  startAudio();
  if (modeBeforePause === 'home') $('home').hidden = false;
  else lockPointer();
}

function quit() {
  $('menu').hidden = true;
  goToTitle();
  startAudio();
}

function bindRange(id, name, onChange = () => {}) {
  $(id).value = settings[name];
  $(id).oninput = ({ target }) => {
    changeSetting(name, Number(target.value));
    onChange();
  };
}

function bindCheckbox(id, name, onChange = () => {}) {
  $(id).checked = settings[name];
  $(id).onchange = ({ target }) => {
    changeSetting(name, target.checked);
    onChange();
  };
}

function bindLanguage() {
  $('language').replaceChildren(
    ...translator.languages.map((language) => {
      const option = document.createElement('option');
      option.value = language;
      option.lang = language;
      option.textContent = languageName(language);
      return option;
    }),
  );
  $('language').value = translator.language;
  $('language').onchange = ({ target }) => changeLanguage(target.value);
  $('switchLanguage').onclick = () => {
    const { languages, language } = translator;
    changeLanguage(languages[(languages.indexOf(language) + 1) % languages.length]);
  };
}

function followLanguage() {
  translatePage();
  $('language').value = translator.language;
  if (!isMode('menu')) return;
  $('where').textContent = whereNow();
  writeDiary();
}

bindRange('sens', 'sensitivity');
bindRange('vol', 'volume', applyVolume);
bindCheckbox('fxM', 'effects');
bindCheckbox('ret', 'retro', () => {
  resetDetail();
  resize();
});
bindLanguage();
translator.onChange(followLanguage);
translatePage();

$('opz').onclick = openOptions;
$('menuB').onclick = pauseGame;
$('cont').onclick = resumeGame;
$('quit').onclick = quit;
$('full').hidden = !isFullscreenSupported();
$('full').onclick = toggleFullscreen;

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    if (!isMode('menu')) resumeAudio();
  } else if (isMode('play', 'seat')) pauseGame();
  else suspendAudio();
});

/** Esc frees the mouse, and that is also how one pauses. */
let wasLocked = false;
document.addEventListener('pointerlockchange', () => {
  if (wasLocked && !document.pointerLockElement && isMode('play') && !document.hidden) pauseGame();
  wasLocked = isPointerLocked();
});
