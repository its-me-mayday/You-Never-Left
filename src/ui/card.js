/** The card between one round and the next. */
import { $ } from '../core/dom.js';
import { roundCard } from '../domain/rounds.js';
import { t } from '../i18n/index.js';

export function showCard(round) {
  const { title, text } = roundCard(round);
  $('cardT').textContent = t(title);
  $('cardP').textContent = t(text);
  $('card').hidden = false;
}

export const hideCard = () => ($('card').hidden = true);
