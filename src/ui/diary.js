/** The diary in the pause menu: one page for each piece of evidence. */
import { $ } from '../core/dom.js';
import { EVIDENCE } from '../domain/evidence.js';
import { documentTonight } from '../game/evidence-search.js';
import { evidenceBook } from '../game/progress.js';
import { t } from '../i18n/index.js';
import { tastedCount } from '../vending/machine.js';
import { OUTCOME_IDS } from '../vending/outcomes.js';

const line = (text, { tag = 'span', isFaint = false } = {}) => {
  const element = document.createElement(tag);
  if (isFaint) element.className = 'faint';
  element.textContent = text;
  return element;
};

function page({ id }, index) {
  const number = index + 1;
  return evidenceBook.has(index)
    ? line(t('diary.page', { number, text: t(documentTonight(id).diary) }))
    : line(t('diary.missing', { number }), { isFaint: true });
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
