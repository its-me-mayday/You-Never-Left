/** The diary in the pause menu: one page for each piece of evidence. */
import { $ } from '../core/dom.js';
import { EVIDENCE } from '../domain/evidence.js';
import { evidenceBook } from '../game/progress.js';
import { t } from '../i18n/index.js';
import { tastedCount } from '../vending/machine.js';
import { OUTCOME_IDS } from '../vending/outcomes.js';

const ROOM_NAMES = ['lobby', 'changing', 'showers', 'pool', 'pumps'];

const line = (text, { tag = 'span', isFaint = false } = {}) => {
  const element = document.createElement(tag);
  if (isFaint) element.className = 'faint';
  element.textContent = text;
  return element;
};

function page({ id, room, round }, index) {
  const number = index + 1;
  return evidenceBook.has(index)
    ? line(t('diary.page', { number, text: t(`evidence.${id}.diary`) }))
    : line(t('diary.missing', { number, room: t(`rooms.${ROOM_NAMES[room]}`), round }), { isFaint: true });
}

export function writeDiary() {
  const total = EVIDENCE.length;
  const [tasted, drinks] = [tastedCount(), OUTCOME_IDS.length];
  $('diary').replaceChildren(
    line(t('diary.title', { found: evidenceBook.count, total }), { tag: 'b' }),
    ...EVIDENCE.map(page),
    line(t(tasted < drinks ? 'diary.drinks' : 'diary.drinksDone', { tasted, total: drinks }), {
      isFaint: true,
    }),
  );
}
