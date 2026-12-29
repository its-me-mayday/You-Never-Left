/** A night is a number, and a number can be written down and given to a friend. */

/** No I, L, O or U: nobody has to wonder which letter that was. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 6;
export const MAX_SEED = 32 ** LENGTH - 1;

const LOOKALIKES = { I: '1', L: '1', O: '0', U: 'V' };

/** @returns {string} such as `7K3-Q0M` */
export function codeOf(seed) {
  let left = seed;
  let code = '';
  for (let i = 0; i < LENGTH; i++) {
    code = ALPHABET[left % 32] + code;
    left = Math.floor(left / 32);
  }
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** @returns {number | null} null when it is not a code */
export function seedOf(code) {
  const letters = String(code ?? '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .replace(/[ILOU]/g, (letter) => LOOKALIKES[letter]);
  if (letters.length !== LENGTH) return null;
  const seed = [...letters].reduce((sum, letter) => sum * 32 + ALPHABET.indexOf(letter), 0);
  return seed > 0 ? seed : null;
}

/** The same date gives the same night to everyone. */
export function seedOfDay(date) {
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
  let hash = 2166136261;
  for (const letter of `nettuno ${day}`) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  return (hash % (MAX_SEED - 1)) + 1;
}
