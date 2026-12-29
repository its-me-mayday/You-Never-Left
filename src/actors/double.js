import { spatial, step, sting } from '../audio/sounds.js';
import { game, player } from '../core/state.js';
import { floorHeight } from '../domain/building.js';
import { angleDelta, clamp, hypot, lerp } from '../domain/math.js';
import { indexBeforeEnd } from '../domain/replay.js';
import { glitch } from '../ui/messages.js';
import { leaveFootprint } from '../world/traces.js';
import { animateHuman, double } from './human.js';

/** Plays a recorded walk back with the double. */
export const playback = {
  on: 0,
  r: null,
  k: 0,
  end: null,
  near: 0,
  feet: 0,
  sd: 0,
  side: 1,
  vis: 1,
};
export function playTrack(r, remain, o = {}) {
  const k = indexBeforeEnd(r, remain);
  Object.assign(
    playback,
    {
      on: 1,
      r,
      k,
      end: null,
      near: 2.4,
      feet: 0,
      sd: 0,
      vis: 1,
      rate: 1,
      onNear: null,
    },
    o,
  );
  if (o.from !== undefined) {
    playback.k = o.from;
  }
  double.visible = !!playback.vis;
  placeDouble(0);
}
const lastDoublePosition = {
  x: 0,
  z: 0,
};
function placeDouble(dt) {
  const r = playback.r;
  const k = Math.min(playback.k, r.length - 1.001);
  const i = Math.floor(k);
  const f = k - i;
  const a = r[i];
  const b = r[i + 1] || a;
  const x = lerp(a[0], b[0], f);
  const z = lerp(a[1], b[1], f);
  const d = hypot(x - lastDoublePosition.x, z - lastDoublePosition.z);
  lastDoublePosition.x = x;
  lastDoublePosition.z = z;
  double.position.set(x, game.round === 3 ? floorHeight(x, z) : 0, z);
  double.rotation.y = a[2] + angleDelta(a[2], b[2]) * f;
  if (dt) {
    const v = clamp(d / dt, 0, 3.2);
    animateHuman(double, dt, v);
    playback.sd += d;
    if (playback.sd > 0.72) {
      playback.sd = 0;
      playback.side *= -1;
      const s = spatial(x, z);
      step(0.5 * s.v, s.pan, playback.feet);
      if (playback.feet) {
        leaveFootprint(x, z, double.rotation.y, playback.side);
      }
    }
  }
}
export function hideDouble() {
  playback.on = 0;
  double.visible = false;
}
export function updateDouble(dt) {
  if (!playback.on) {
    return;
  }
  const act = playback.r;
  playback.k += dt * 10 * (playback.rate || 1);
  // Long pauses are shortened.
  if (playback.k < act.length - 6) {
    const i = playback.k | 0;
    if (hypot(act[i][0] - act[i + 5][0], act[i][1] - act[i + 5][1]) < 0.05) {
      playback.k += dt * 16;
    }
  }
  placeDouble(dt);
  const d = hypot(double.position.x - player.x, double.position.z - player.z);
  if (playback.k >= act.length - 1) {
    const e = playback.end;
    playback.on = 0;
    if (e) {
      e();
    } else {
      hideDouble();
    }
  } else if (playback.near && d < playback.near) {
    const e = playback.onNear || playback.end;
    glitch(0.8);
    sting(0.3);
    hideDouble();
    if (e) {
      e();
    }
  }
}
