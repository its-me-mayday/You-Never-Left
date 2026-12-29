/** The game's translator, and what follows the language when the player changes it. */
import { safeLocalStorage, GameStorage } from '../domain/storage.js';
import en from './locales/en.js';
import it from './locales/it.js';
import { pickLanguage, Translator } from './translator.js';

const catalogues = { it, en };
const storage = new GameStorage(safeLocalStorage());

const wanted = () => [
  new URLSearchParams(globalThis.location?.search).get('lang'),
  storage.get('language', null),
  ...(globalThis.navigator?.languages ?? []),
];

export const translator = new Translator(catalogues, pickLanguage(wanted(), Object.keys(catalogues), 'en'));

/** @type {(message: import('./translator.js').Message, params?: object) => string} */
export const t = (message, params) => translator.text(message, params);
/** Each language in its own words. */
export const languageName = (language) => catalogues[language].meta.name;
export const tLines = (key) => translator.lines(key);

export function changeLanguage(language) {
  storage.set('language', language);
  translator.setLanguage(language);
}

/** Fills every element that has `data-i18n`; `data-i18n-label` sets its accessible name. */
export function translatePage(root = document) {
  document.documentElement.lang = translator.language;
  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-i18n]')))
    element.textContent = t(element.dataset.i18n);
  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-i18n-label]'))) {
    element.setAttribute('aria-label', t(element.dataset.i18nLabel));
  }
}
