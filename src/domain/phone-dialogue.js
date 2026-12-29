/** What the voice on the phone says at the end of each round. It quotes real behaviour. */
import { msg } from '../i18n/translator.js';
import { spellDuration } from './duration.js';
import { longestStop } from './habits.js';
import { DARK_ROUND } from './rounds.js';

/** Things the player can say to the double at the end; the voice repeats them next time. */
export const GREETINGS = Object.freeze(['phone.firstNight', 'phone.dontTurn', 'phone.neverLeft']);
export const FIRST_GREETING = GREETINGS[0];

/** Figures standing in the pool in the dark round, not counting the lost selves. */
export const SWIMMERS = 12;
export const MAX_LOST_SELVES = 8;
const NOTICEABLE_STOP = 3;

/** A question and its possible answers, each with the lines that follow it. */
const ask = (question, ...options) => ({
  question,
  options: options.map(([text, replies]) => ({ text, replies })),
});

function afterFirstRound({ habits, greeting }) {
  const stop = longestStop(habits.stops);
  const count = habits.lookBacks;
  return [
    GREETINGS.includes(greeting) ? greeting : FIRST_GREETING,
    msg('phone.duration', { duration: spellDuration(habits.duration) }),
    stop && stop[3] >= NOTICEABLE_STOP
      ? msg(`phone.stopped${stop[2]}`, { duration: spellDuration(stop[3]) })
      : 'phone.neverStopped',
    ask(
      'phone.whoBehind',
      ['phone.nobody', ['phone.thenWhy']],
      ['phone.someone', ['phone.close']],
      [
        'phone.didNotTurn',
        count ? [msg('phone.turned', { count }), 'phone.counted'] : ['phone.true', 'phone.heDid'],
      ],
    ),
    'phone.again',
  ];
}

function afterSecondRound({ habits }) {
  const watched = Math.round(habits.watching);
  const count = habits.lookBacks;
  return [
    'phone.sure',
    'phone.heWasSure',
    ask(
      'phone.whoLike',
      ['phone.me', ['phone.no', 'phone.youLikeHim']],
      ['phone.noOne', ['phone.yourUniform', 'phone.whenWorn']],
      [
        'phone.didNotSee',
        [watched ? msg('phone.watched', { duration: spellDuration(watched) }) : 'phone.heSawYou'],
      ],
    ),
    count ? msg('phone.learning', { count }) : 'phone.neverTurned',
  ];
}

const afterThirdRound = () => [
  'phone.dryHands',
  ask(
    'phone.howLong',
    ['phone.fewSeconds', ['phone.stillTime', 'phone.doTheMath']],
    ['phone.noWater', ['phone.lungs']],
    ['phone.stillThere', ['phone.whoAnswers']],
  ),
  'phone.notAlone',
];

function afterDarkRound({ lostSelves }) {
  const real = SWIMMERS + Math.min(lostSelves, MAX_LOST_SELVES);
  const number = `number.${real}`;
  return [
    'phone.allBack',
    ask(
      'phone.howMany',
      [`number.${real - 1}`, [msg('phone.oneTurned', { number: msg(number) })]],
      [number, ['phone.exactly', 'phone.extraIsYou']],
      [`number.${real + 1}`, [msg('phone.number', { number: msg(number) }), 'phone.unlessYou']],
    ),
    'phone.freeSeat',
    'phone.yours',
  ];
}

/** @type {(null | ((context: any) => any[]))[]} */
const BY_ROUND = [null, afterFirstRound, afterSecondRound, afterThirdRound, afterDarkRound];

/**
 * @param {number} round
 * @param {{ habits: import('./habits.js').Habits, greeting?: string | null, lostSelves: number }} context
 */
export function phoneDialogue(round, context) {
  if (round < 1 || round > DARK_ROUND) throw new RangeError(`Nobody calls after round ${round}`);
  return BY_ROUND[round](context);
}
