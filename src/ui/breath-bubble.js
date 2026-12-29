/** A bubble that fills and empties with the breath, and lets smaller ones go. */
import { $ } from '../core/dom.js';
import { random } from '../core/random.js';
import { isMode } from '../core/state.js';
import { Phase } from '../domain/breathing.js';
import { breathing, holdBreath } from '../game/breath.js';
import { t } from '../i18n/index.js';

const SMALLEST = 0.34;
const EVERY = 0.38;
let untilNext = 0;
let shown = null;

function letOneGo() {
  const bubble = document.createElement('b');
  bubble.style.left = `${35 + random() * 30}%`;
  bubble.style.setProperty('--size', `${8 + random() * 20}px`);
  bubble.style.setProperty('--drift', `${(random() - 0.5) * 90}px`);
  bubble.addEventListener('animationend', () => bubble.remove());
  $('breathBubbles').append(bubble);
  // Without animations nothing would ever remove them.
  if ($('breathBubbles').childElementCount > 14) $('breathBubbles').firstElementChild.remove();
}

export function updateBreathBubble(dt) {
  const isVisible = isMode('play') && breathing.isActive;
  if ($('breath').hidden === isVisible) $('breath').hidden = !isVisible;
  if (!isVisible) {
    shown = null;
    return;
  }
  const { phase, air } = breathing;
  // It swells quickly at first, as lungs do.
  $('breathBubble').style.transform = `scale(${SMALLEST + (1 - SMALLEST) * Math.sin((air * Math.PI) / 2)})`;
  if (phase !== shown) {
    shown = phase;
    $('breathWord').textContent = t(`breath.${phase}`);
    $('breath').dataset.phase = phase;
  }
  untilNext -= dt;
  if (phase !== Phase.OUT || untilNext > 0) return;
  untilNext = EVERY;
  letOneGo();
}

const button = $('breathe');
button.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  holdBreath(true);
});
for (const name of ['pointerup', 'pointercancel', 'pointerleave']) {
  button.addEventListener(name, () => holdBreath(false));
}
button.addEventListener('contextmenu', (event) => event.preventDefault());
