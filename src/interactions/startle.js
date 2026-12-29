/** Someone was already in there. */
import { breath } from '../audio/sounds.js';
import { player } from '../core/state.js';
import { EYE_HEIGHT } from '../domain/gaze.js';
import { smoothstep } from '../domain/math.js';
import { vec } from '../render/renderer.js';
import { glitch } from '../ui/messages.js';
import { react } from './kit.js';
import { aimArm, arms, eye } from './props.js';

const isLow = ({ kind }) => kind === 'drain' || kind === 'towel';

/** An eye where it is flat, an arm where there is room for one. */
export function startleFrom(place) {
  if (isLow(place)) openEyeAt(place);
  else reachOut(place);
}

function openEyeAt({ at: [x, y, z] }) {
  eye.position.set(x, y + 0.012, z);
  eye.rotation.set(-Math.PI / 2, 0, Math.atan2(player.x - x, player.z - z));
  react(
    5,
    (t) => {
      eye.visible = true;
      const isShut = t < 0.5 || t > 4.6 || t % 1.9 < 0.12;
      eye.scale.set(1.9, isShut ? 0.08 : 1.9, 1);
    },
    () => {
      eye.visible = false;
      eye.rotation.set(0, 0, 0);
    },
  );
}

function reachOut({ at: [x, y, z] }) {
  const [arm] = arms;
  const from = vec(x, y + 0.15, z);
  const face = vec(player.x, player.y + EYE_HEIGHT - 0.35, player.z);
  const way = face.clone().sub(from);
  aimArm(arm, way.clone().negate(), vec(0, -1, 0));
  glitch(0.25, 0.5);
  breath(0.5, 0);
  react(
    1.6,
    (t) => {
      const out = smoothstep(0.1, 0.35, t) * (1 - smoothstep(0.95, 1.4, t));
      arm.visible = out > 0.02;
      arm.position.copy(from).addScaledVector(way, out * 0.62 - 0.05);
      arm.position.x += Math.sin(t * 31) * 0.008;
    },
    () => (arm.visible = false),
  );
}
