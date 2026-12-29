/** The card between one round and the next. */
import { $ } from '../core/dom.js';
import { t } from '../i18n/index.js';

/** @param {{ title: import('../i18n/translator.js').Message, text: import('../i18n/translator.js').Message }} card */
export function showCard({ title, text }) {
  $('cardT').textContent = t(title);
  $('cardP').textContent = t(text);
  $('card').hidden = false;
}

export const hideCard = () => ($('card').hidden = true);
