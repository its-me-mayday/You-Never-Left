/** Who is still inside calls at the end of each round. */
import { msg } from '../i18n/translator.js';
import { spellDuration } from './duration.js';
import { otherName, tellAbout } from './people.js';
import { shuffle } from './rng.js';

const option = (text, ...replies) => ({ text, replies });

const asksForName = ({ person, habits, random }) => {
  const right = option(msg('people.plain', { value: person.first }), 'calls.rightName', 'calls.sayItAgain');
  const wrong = option(msg('people.plain', { value: otherName(person, random) }), 'calls.wrongName');
  return [
    'calls.anyone',
    msg('phone.duration', { duration: spellDuration(habits.duration) }),
    {
      question: 'calls.whatName',
      options: [...shuffle([right, wrong], random), option('calls.dontKnow', 'calls.lookForIt')],
    },
    'calls.again',
  ];
};

const hearsSteps = ({ person, habits }) => [
  'calls.steps',
  habits.lookBacks ? msg('phone.learning', { count: habits.lookBacks }) : 'phone.neverTurned',
  {
    question: 'calls.scared',
    options: [
      option('calls.yes', 'calls.meToo', 'calls.itPasses'),
      option('calls.no', 'calls.liar'),
      option('calls.andYou', tellAbout(person, 'habit')),
    ],
  },
];

const asksForYear = ({ person }) => [
  tellAbout(person, 'voice'),
  {
    question: 'calls.whatYear',
    options: [
      option(msg('people.plain', { value: person.year }), 'calls.thankYou', 'calls.butNo'),
      option('calls.aLongTime', 'calls.iThought'),
      option('calls.stillTonight', 'calls.thenHurry'),
    ],
  },
];

const waitsAtTheDoor = ({ person }) => [
  msg('calls.closeNow', { first: person.first }),
  tellAbout(person, 'reason'),
  {
    question: 'calls.willYouOpen',
    options: [option('calls.yes', 'calls.iWillCount'), option('calls.ifIFindIt', 'calls.youAlways')],
  },
];

const CALLS = [asksForName, hearsSteps, asksForYear, waitsAtTheDoor];

/** @param {number} step of the night, from 1 to 4 */
export const nightCall = (step, context) => CALLS[step - 1](context);
