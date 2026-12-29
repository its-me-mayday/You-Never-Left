/** The nights after the first: the next one, the one of the day, a friend's, and who got out. */
import { $ } from '../core/dom.js';
import { random } from '../core/random.js';
import { isMode } from '../core/state.js';
import { archiveProgress, chooseSeed } from '../domain/archive.js';
import { spellDuration } from '../domain/duration.js';
import { codeOf, seedOf, seedOfDay } from '../domain/night-code.js';
import { planNight } from '../domain/night-plan.js';
import { fullName, roleOf } from '../domain/people.js';
import { nightName } from '../game/night-name.js';
import { challenge, isDailyDone } from '../game/night-results.js';
import { startNight } from '../game/opening.js';
import { archive, endingsSeen } from '../game/progress.js';
import { t, translator } from '../i18n/index.js';
import { msg } from '../i18n/translator.js';

/** The other nights begin when the first one is over. */
const isUnlocked = () => endingsSeen() > 0;

const enterNext = () => startNight('next', chooseSeed(archive.nights, random));

function line({ seed, seconds, rating }) {
  const { person } = planNight(seed);
  const item = document.createElement('li');
  item.textContent = t(
    msg('nights.archived', {
      name: fullName(person),
      role: roleOf(person),
      year: person.year,
      time: spellDuration(seconds),
      rating,
      code: codeOf(seed),
    }),
  );
  return item;
}

function write() {
  $('nextT').textContent = t(nightName({ kind: 'next', plan: null }));
  $('nextP').textContent = t(isUnlocked() ? 'nights.nextText' : 'nights.locked');
  $('playNext').hidden = !isUnlocked();
  $('dailyP').textContent = t(isDailyDone() ? 'nights.dailyDone' : 'nights.dailyText');
  const progress = archiveProgress(archive.nights);
  $('archiveP').textContent = progress.people
    ? t(msg('nights.progress', { ...progress, count: progress.people }))
    : t('nights.nobody');
  $('archive').replaceChildren(...archive.nights.map(line).reverse());
}

export function openNights() {
  $('home').hidden = true;
  $('nights').hidden = false;
  $('codeError').textContent = '';
  write();
}

function close() {
  $('nights').hidden = true;
  $('home').hidden = false;
}

function enterFriendsNight() {
  const seed = seedOf($('code').value);
  if (seed) startNight('friend', seed);
  else $('codeError').textContent = t('nights.wrongCode');
}

/** A link from a friend opens this screen with the code already written. */
export function openFriendsLink() {
  const query = new URLSearchParams(location.search);
  const seed = seedOf(query.get('night'));
  if (!seed) return;
  const seconds = Number(query.get('t'));
  Object.assign(challenge, { seed, seconds: seconds > 0 && seconds < 86400 ? Math.round(seconds) : null });
  $('code').value = codeOf(seed);
  openNights();
  writeChallenge();
}

function writeChallenge() {
  $('friendP').textContent = t(
    challenge.seconds
      ? msg('nights.challenge', { time: spellDuration(challenge.seconds) })
      : 'nights.friendText',
  );
}

$('more').onclick = openNights;
$('nightsBack').onclick = close;
$('playNext').onclick = $('next').onclick = enterNext;
$('playDaily').onclick = () => startNight('daily', seedOfDay(new Date()));
$('friend').onsubmit = (event) => {
  event.preventDefault();
  enterFriendsNight();
};
translator.onChange(() => {
  if (!isMode('home', 'menu')) return;
  write();
  writeChallenge();
});
