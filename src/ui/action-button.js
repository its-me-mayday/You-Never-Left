/** The button that says what can be done here. */
import { $ } from '../core/dom.js';
import { game } from '../core/state.js';
import { t } from '../i18n/index.js';

export function showAction(action) {
  const label = action?.label ?? '';
  game.action = action
    ? () => {
        game.action = null;
        action.run();
      }
    : null;
  if (label === game.actionLabel) return;
  game.actionLabel = label;
  $('act').hidden = !label;
  $('act').textContent = label ? t(label) : '';
}

export const performAction = () => game.action?.();

$('act').onclick = performAction;
