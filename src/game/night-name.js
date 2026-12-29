/** What the night that is being played is called. */
import { codeOf } from '../domain/night-code.js';
import { msg } from '../i18n/translator.js';
import { nextNight, tonight } from './progress.js';

export function nightName({ kind, plan } = tonight, number = nextNight.number) {
  if (kind === 'daily') return 'night.daily';
  if (kind === 'friend') return msg('night.fromFriend', { code: codeOf(plan.seed) });
  return msg('night.numbered', { number });
}
