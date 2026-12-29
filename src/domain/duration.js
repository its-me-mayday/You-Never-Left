import { msg } from '../i18n/translator.js';

/** A duration as a message: "2 minutes and 5 seconds". */
export function spellDuration(totalSeconds) {
  const rounded = Math.round(totalSeconds);
  const seconds = msg('time.seconds', { count: rounded % 60 });
  const wholeMinutes = Math.floor(rounded / 60);
  if (!wholeMinutes) return seconds;
  const minutes = msg('time.minutes', { count: wholeMinutes });
  return rounded % 60 ? msg('time.both', { minutes, seconds }) : minutes;
}
