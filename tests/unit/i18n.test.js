import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../src/i18n/locales/en.js';
import it_ from '../../src/i18n/locales/it.js';
import { msg, pickLanguage, Translator } from '../../src/i18n/translator.js';

const flatten = (node, path = '') =>
  Object.entries(node).flatMap(([key, value]) => {
    const here = path ? `${path}.${key}` : key;
    const isLeaf = typeof value === 'string' || Array.isArray(value) || 'other' in value;
    return isLeaf ? [[here, value]] : flatten(value, here);
  });
const strings = (value) => (typeof value === 'string' ? [value] : Object.values(value));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).toSorted();

describe('the catalogues', () => {
  const italian = new Map(flatten(it_));
  const english = new Map(flatten(en));

  it('have the same texts', () => expect([...english.keys()]).toEqual([...italian.keys()]));

  it.each([...italian.keys()])('%s has the same shape and parameters', (key) => {
    const [a, b] = [italian.get(key), english.get(key)];
    if (typeof a === 'string') expect(typeof b).toBe('string');
    else expect(Object.keys(b)).toEqual(Object.keys(a));
    strings(a).forEach((text, i) => {
      expect(placeholders(strings(b)[i])).toEqual(placeholders(text));
      if (text) expect(strings(b)[i].trim()).not.toBe('');
    });
  });

  it('never use long dashes', () => {
    for (const text of [...italian.values(), ...english.values()].flatMap(strings))
      expect(text).not.toMatch(/[–—]/);
  });
});

describe('the source code', () => {
  const files = readdirSync('src', { recursive: true })
    .filter((name) => name.endsWith('.js') && !name.startsWith('i18n'))
    .map((name) => [name, readFileSync(`src/${name}`, 'utf8')]);
  const keys = new Set(flatten(it_).map(([key]) => key));
  const sections = Object.keys(it_).join('|');

  it('only asks for texts that exist', () => {
    const used = files.flatMap(([, code]) =>
      [...code.matchAll(new RegExp(`'((?:${sections})\\.[a-zA-Z0-9.]+)'`, 'g'))].map((m) => m[1]),
    );
    expect(used.length).toBeGreaterThan(150);
    expect(used.filter((key) => !keys.has(key))).toEqual([]);
  });

  it('has no accented words, so no Italian text outside the catalogue', () => {
    const accented = files.filter(([name, code]) => !name.includes('flavours') && /[àèéìòù]/i.test(code));
    expect(accented.map(([name]) => name)).toEqual([]);
  });

  it('has a translation for every text in the page', () => {
    const page = readFileSync('index.html', 'utf8');
    const used = [...page.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(20);
    expect(used.filter((key) => !keys.has(key))).toEqual([]);
  });
});

describe('Translator', () => {
  const samples = {
    en: {
      hello: 'Hello {name}',
      door: { one: '{count} door', other: '{count} doors' },
      sign: ['NO', 'ENTRY'],
    },
    it: { hello: 'Ciao {name}', door: { other: '{count} porte' }, sign: ['VIETATO', 'ENTRARE'] },
  };
  let translator;
  beforeEach(() => (translator = new Translator(samples, 'en')));

  it('fills in parameters, which may be messages too', () => {
    expect(translator.text('hello', { name: 'Luca' })).toBe('Hello Luca');
    expect(translator.text(msg('hello', { name: msg('door', { count: 2 }) }))).toBe('Hello 2 doors');
  });
  it('picks plurals by the rules of the language', () => {
    expect([0, 1, 2].map((count) => translator.text('door', { count }))).toEqual([
      '0 doors',
      '1 door',
      '2 doors',
    ]);
    translator.setLanguage('it');
    expect(translator.text('door', { count: 1 })).toBe('1 porte');
  });
  it('gives the lines of a sign', () => {
    expect(translator.lines('sign')).toEqual(['NO', 'ENTRY']);
    expect(new Translator({ en: { exit: 'EXIT' } }, 'en').lines('exit')).toEqual(['EXIT']);
  });
  it('tells about a change of language, until asked to stop', () => {
    const listener = vi.fn();
    const stop = translator.onChange(listener);
    translator.setLanguage('en');
    expect(listener).not.toHaveBeenCalled();
    translator.setLanguage('it');
    expect(listener).toHaveBeenCalledWith('it');
    stop();
    translator.setLanguage('en');
    expect(listener).toHaveBeenCalledOnce();
    expect([translator.language, translator.languages]).toEqual(['en', ['en', 'it']]);
  });
  it('fails loudly on mistakes', () => {
    expect(() => translator.text('nope.nothing')).toThrow('Missing text: nope.nothing (en)');
    expect(() => translator.text('hello')).toThrow('Missing parameter name');
    expect(() => translator.text('sign')).toThrow('Not a text');
    expect(() => translator.setLanguage('fr')).toThrow(RangeError);
  });
});

describe('the language of the player', () => {
  it('is the first one available', () => {
    const pick = (...wanted) => pickLanguage(wanted, ['it', 'en'], 'en');
    expect([pick(null, 'it-CH', 'en'), pick('EN-gb'), pick('fr', 'de'), pick()]).toEqual([
      'it',
      'en',
      'en',
      'en',
    ]);
  });

  describe('when the game starts', () => {
    beforeEach(() => vi.resetModules());
    afterEach(() => vi.unstubAllGlobals());
    const start = async ({ search = '', languages = [], saved } = {}) => {
      const data = new Map(saved ? [['ynl-language', JSON.stringify(saved)]] : []);
      vi.stubGlobal('localStorage', {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => data.set(k, v),
      });
      vi.stubGlobal('location', { search });
      vi.stubGlobal('navigator', { languages });
      return { data, ...(await import('../../src/i18n/index.js')) };
    };

    it('comes from the address, then from the last choice, then from the browser', async () => {
      expect((await start({ search: '?lang=en', saved: 'it' })).translator.language).toBe('en');
      vi.resetModules();
      expect((await start({ saved: 'it', languages: ['en'] })).translator.language).toBe('it');
      vi.resetModules();
      expect((await start({ languages: ['it-IT'] })).translator.language).toBe('it');
      vi.resetModules();
      expect((await start({ languages: null })).translator.language).toBe('en');
    });

    it('is remembered when changed', async () => {
      const { data, changeLanguage, languageName, t } = await start({ languages: ['it'] });
      changeLanguage('en');
      expect(data.get('ynl-language')).toBe('"en"');
      expect([t('menu.quit'), languageName('it')]).toEqual(['Quit', 'Italiano']);
    });
  });
});
