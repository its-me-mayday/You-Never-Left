/** The report shown when the night is over. */
import { msg } from '../i18n/translator.js';
import { spellDuration } from './duration.js';
import { EVIDENCE } from './evidence.js';

export const Ending = Object.freeze({ ESCAPED: 'B', STAYED: 'A' });

export function rate(ending, repeats) {
  if (ending !== Ending.ESCAPED) return 'C';
  if (repeats === 0) return 'S';
  return repeats < 4 ? 'A' : 'B';
}

const plain = (value) => msg('report.plain', { value });

/** Pairs of messages: label and value. */
export const reportRows = ({ ending, totals, evidenceCount, repeats }) => [
  ['report.duration', spellDuration(totals.duration)],
  ['report.still', spellDuration(totals.still)],
  ['report.lookBacks', plain(totals.lookBacks)],
  ['report.watching', spellDuration(totals.watching)],
  ['report.evidence', msg('report.evidenceValue', { found: evidenceCount, total: EVIDENCE.length })],
  ['report.repeats', plain(repeats)],
  ['report.rating', plain(rate(ending, repeats))],
];

export const endingTexts = (ending) =>
  ending === Ending.ESCAPED
    ? { title: 'ending.titleGood', text: 'ending.textGood' }
    : { title: 'ending.titleBad', text: 'ending.textBad' };
