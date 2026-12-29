/**
 * Text lookup. A message is either a key or `{ key, params }`; a parameter may itself be a
 * message. Rules return messages and never sentences, so that they know nothing about languages.
 *
 * Catalogue values are strings with `{placeholders}`, `{ one, other }` for plurals chosen by
 * `count`, or arrays of strings for texts painted on several lines.
 */

/** @typedef {string | { key: string, params?: Record<string, any> }} Message */

export const msg = (key, params) => ({ key, params });

const resolve = (catalogue, key) => key.split('.').reduce((node, part) => node?.[part], catalogue);

export class Translator {
  #catalogues;
  #language;
  #listeners = new Set();

  constructor(catalogues, language) {
    this.#catalogues = catalogues;
    this.#language = language;
  }

  get language() {
    return this.#language;
  }

  get languages() {
    return Object.keys(this.#catalogues);
  }

  setLanguage(language) {
    if (!this.#catalogues[language]) throw new RangeError(`Unknown language: ${language}`);
    if (language === this.#language) return;
    this.#language = language;
    for (const listener of this.#listeners) listener(language);
  }

  /** @returns {() => void} stops listening */
  onChange(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /**
   * @param {Message} message
   * @param {Record<string, any>} [params]
   * @returns {string}
   */
  text(message, params) {
    const key = typeof message === 'string' ? message : message.key;
    const values = params ?? (typeof message === 'string' ? undefined : message.params) ?? {};
    let entry = this.#entry(key);
    if (typeof entry === 'object') entry = entry[this.#pluralForm(values.count)] ?? entry.other;
    if (typeof entry !== 'string') throw new Error(`Not a text: ${key}`);
    return this.#fill(entry, values, key);
  }

  #fill(text, values, key) {
    return text.replace(/\{(\w+)\}/g, (_, name) => this.#value(values[name], name, key));
  }

  /** The lines of a text that is painted on more than one line. */
  lines(message) {
    const { key, params = {} } = typeof message === 'string' ? { key: message } : message;
    const entry = this.#entry(key);
    if (!Array.isArray(entry)) return [this.text(message)];
    return entry.map((line) => this.#fill(line, params, key));
  }

  #entry(key) {
    const entry = resolve(this.#catalogues[this.#language], key);
    if (entry === undefined) throw new Error(`Missing text: ${key} (${this.#language})`);
    return entry;
  }

  #value(value, name, key) {
    if (value === undefined) throw new Error(`Missing parameter ${name} for ${key}`);
    return typeof value === 'object' ? this.text(value) : String(value);
  }

  #pluralForm(count) {
    return new Intl.PluralRules(this.#language).select(count);
  }
}

/** First supported language among the wanted ones, in order. */
export function pickLanguage(wanted, supported, fallback) {
  for (const tag of wanted) {
    const language = tag?.toLowerCase().split('-')[0];
    if (supported.includes(language)) return language;
  }
  return fallback;
}
