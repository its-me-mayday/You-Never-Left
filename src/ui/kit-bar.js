/** What the caretaker carries: a button for each thing, with what is left of it. */
import { $ } from '../core/dom.js';
import { game } from '../core/state.js';
import { TAPE_SECONDS } from '../domain/equipment.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { ITEMS, equipment, useItem } from '../game/calm.js';
import { t } from '../i18n/index.js';

const left = {
  thermos: () => t('kit.sips', { count: equipment.sips }),
  walkman() {
    if (equipment.isPlaying)
      return t('kit.playing', { seconds: Math.ceil(equipment.battery * TAPE_SECONDS) });
    return equipment.battery < 1 ? `${Math.floor(equipment.battery * 100)}%` : t('kit.ready');
  },
};

export function updateKitBar(isVisible) {
  const isUseful = isVisible && game.phase === 'walk' && game.round < LAST_ROUND;
  $('kit').hidden = !isUseful;
  if (!isUseful) return;
  if ($('breathe').textContent !== t('breath.button')) $('breathe').textContent = t('breath.button');
  for (const id of ITEMS) {
    const text = `${t(`kit.${id}`)} ${left[id]()}`;
    if ($(id).textContent !== text) $(id).textContent = text;
  }
}

ITEMS.forEach((id) => ($(id).onclick = () => useItem(id)));
