/** The report at the end of a night, and what can be done with it. */
import { $ } from '../core/dom.js';
import { spellDuration } from '../domain/duration.js';
import { codeOf } from '../domain/night-code.js';
import { fullName, roleOf, tellAbout } from '../domain/people.js';
import { nightName } from '../game/night-name.js';
import { challenge, linkToTonight, resultOfTonight } from '../game/night-results.js';
import { tonight } from '../game/progress.js';
import { t } from '../i18n/index.js';
import { msg } from '../i18n/translator.js';

const cell = (tag, content) => {
  const element = document.createElement(tag);
  element.textContent = t(content);
  return element;
};

/**
 * @typedef {import('../i18n/translator.js').Message} Message
 * @param {{ title: Message, rows: [Message, Message][], text: Message }} report
 */
export function writeEnd({ title, rows, text }) {
  $('endT').textContent = t(title);
  $('stats').replaceChildren(...rows.flatMap(([label, value]) => [cell('dt', label), cell('dd', value)]));
  $('endV').textContent = t(text);
  $('share').hidden = $('copy').hidden = true;
  $('again').hidden = Boolean(tonight.plan);
  $('next').hidden = false;
  $('next').textContent = t(nightName({ kind: 'next', plan: null }));
}

export function writeNightReport(rows) {
  const { person, seed } = tonight.plan;
  writeEnd({
    title: msg('night.outTitle', { first: person.first }),
    rows: [
      [
        'night.who',
        msg('night.whoValue', { name: fullName(person), role: roleOf(person), year: person.year }),
      ],
      ...rows,
    ],
    text: tellAbout(person, 'fate'),
  });
  $('share').hidden = $('copy').hidden = false;
  $('share').textContent = [t(msg('nights.shareCode', { code: codeOf(seed) })), comparison()]
    .join(' ')
    .trim();
}

/** Who was faster, when the night came from a friend's link. */
function comparison() {
  if (challenge.seed !== tonight.plan.seed || !challenge.seconds) return '';
  const isFaster = resultOfTonight().seconds < challenge.seconds;
  return t(msg(isFaster ? 'nights.won' : 'nights.lost', { time: spellDuration(challenge.seconds) }));
}

const invitation = () => {
  const { seconds, rating } = resultOfTonight();
  return t(
    msg('nights.invitation', {
      rating,
      time: spellDuration(seconds),
      code: codeOf(tonight.plan.seed),
      link: linkToTonight(),
    }),
  );
};

/** Where the clipboard is not allowed, the text is there to be copied by hand. */
$('copy').onclick = async () => {
  const text = invitation();
  try {
    await navigator.clipboard.writeText(text);
    $('share').textContent = t('nights.copied');
  } catch {
    $('share').textContent = text;
  }
};
