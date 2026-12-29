/** What the caretaker carries: a tile for each thing, with what is left of it. */
import { $ } from '../core/dom.js';
import { game } from '../core/state.js';
import { SURREAL_LEVEL } from '../domain/anxiety.js';
import { SIPS } from '../domain/equipment.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { breathing } from '../game/breath.js';
import { ITEMS, equipment, useItem } from '../game/calm.js';
import { t } from '../i18n/index.js';

/** For each tile: its words, its gauge, and whether it is in use or used up. */
const TILES = {
  thermos: () => ({
    name: t('kit.thermos'),
    left: t('kit.sips', { count: equipment.sips }),
    pips: equipment.sips,
    isSpent: !equipment.sips,
  }),
  walkman() {
    const { isPlaying, battery, secondsLeft } = equipment;
    const charge = `${Math.floor(battery * 100)}%`;
    return {
      name: isPlaying ? t('kit.playing', { seconds: Math.ceil(secondsLeft) }) : t('kit.walkman'),
      left: isPlaying
        ? t('kit.playing', { seconds: Math.ceil(secondsLeft) })
        : battery < 1
          ? charge
          : t('kit.ready'),
      level: battery,
      isSpent: !isPlaying && battery < 1,
      isBusy: isPlaying,
    };
  },
  breathe: () => ({
    name: t('breath.name'),
    left: t('breath.howTo'),
    level: breathing.air,
    isBusy: breathing.isActive,
  }),
};

const setText = (element, text) => element.textContent !== text && (element.textContent = text);

function draw(id, { name, left, pips, level, isSpent = false, isBusy = false }) {
  const tile = $(id);
  setText(tile.querySelector('b'), name);
  const label = name === left ? `${t(`kit.${id}`)} ${left}` : `${name} ${left}`;
  if (tile.getAttribute('aria-label') !== label) tile.setAttribute('aria-label', label);
  tile.classList.toggle('spent', isSpent);
  tile.classList.toggle('busy', isBusy);
  const gauge = tile.querySelector('.gauge');
  if (pips === undefined) gauge.style.setProperty('--level', level.toFixed(2));
  else [...gauge.children].forEach((pip, i) => pip.classList.toggle('on', i < pips));
}

export function updateKitBar(isVisible) {
  const isUseful = isVisible && game.phase === 'walk' && game.round < LAST_ROUND;
  $('kit').hidden = !isUseful;
  if (!isUseful) return;
  $('kit').classList.toggle('needed', game.anxiety > SURREAL_LEVEL && !game.isSheltered);
  for (const [id, describe] of Object.entries(TILES)) draw(id, describe());
}

const sipGauge = $('thermos').querySelector('.gauge');
sipGauge.append(...Array.from({ length: SIPS }, () => document.createElement('u')));
for (const id of ['walkman', 'breathe']) $(id).querySelector('.gauge').classList.add('level');
ITEMS.forEach((id) => ($(id).onclick = () => useItem(id)));
