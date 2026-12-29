import { placeFigure } from '../actors/statues.js';
import { breath, clack, creak, drip, slam, spatial, step, sting } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { after, game, player } from '../core/state.js';
import { clamp, headingTo, hypot, lerp } from '../domain/math.js';
import { canSee } from '../game/situation.js';
import { water } from '../render/reflections.js';
import { murmur, say } from '../ui/messages.js';
import { rooms } from '../world/building.js';
import { lockers } from '../world/changing-room.js';
import { showerHeads } from '../world/showers.js';
import { leaveFootprint } from '../world/traces.js';
import { during, pressPalm, someoneBehindDoor } from './kit.js';
import { drainEye, lockerHand, rippleAt, silhouette, silhouetteMaterial, splashAt } from './props.js';

/**
 * Unscripted things, by room. Each entry is a function that starts one of them; `during` runs
 * a callback for some seconds and once more at the end, with `isOver` set, to tidy up.
 */
export const DISTURBANCES = {
  0: [
    someoneBehindDoor(0),
    () => {
      let v = 0;
      during(20, (t, dt, e) => {
        if (e || v > 1.4) {
          silhouette.position.y = -9;
          silhouette.scale.setScalar(1);
          silhouetteMaterial.color.setHex(0x020304);
          return;
        }
        const see = canSee(-1.1, 1.4, 6.8, 0.93);
        if (!v && see && t < 1) {
          return;
        }
        silhouette.scale.setScalar(2.3);
        silhouetteMaterial.color.setHex(0x3c4a58);
        silhouette.position.set(-1.12, 0.98, 6.822);
        silhouette.rotation.set(0, PI, 0);
        if (see) {
          v += dt;
          if (v < 0.1) {
            sting(0.12);
          }
        }
      });
    },
  ],
  1: [
    () => {
      for (let i = 0; i < 8; i++) {
        after(i * 0.45 + random() * 0.15, () =>
          pressPalm(
            i,
            -10.4 + i * 0.42 + random() * 0.1,
            1.2 + ((i * 7) % 5) * 0.17,
            6.822,
            PI,
            (random() - 0.5) * 0.7,
            i % 2 ? 1 : -1,
          ),
        );
      }
      after(4.6, () => say('disturbance.printsInside'));
    },
    () => {
      const l = lockers[29];
      let v = 0;
      let s = 0;
      l.add(lockerHand);
      lockerHand.visible = true;
      creak(0.2);
      during(14, (t, dt, e) => {
        if (e) {
          l.to = 0;
          return;
        }
        if (s) {
          return;
        }
        l.to = l.face * -Math.min(0.62, t * 0.3);
        if (canSee(-7.6, 1.2, 3, 0.9) && t > 1.2) {
          v += dt;
        }
        if (v > 1.6 || t > 11) {
          s = 1;
          l.to = 0;
          l.rotation.y = 0;
          lockerHand.visible = false;
          const q = spatial(-7.6, 3);
          slam(1.1 * q.v, q.pan);
        }
      });
    },
    someoneBehindDoor(0),
  ],
  2: [
    () => {
      const z = showerHeads.reduce((a, b) => (Math.abs(b - player.z) < Math.abs(a - player.z) ? b : a), -4);
      const x = -13.3;
      drainEye.position.set(x, 0.0095, z);
      drainEye.rotation.z = -PI / 2;
      let c = 0;
      after(0.5, () => say('disturbance.drain'));
      during(15, (t, dt, e) => {
        if (e || c > 1) {
          drainEye.position.y = -9;
          return;
        }
        drainEye.scale.y = t % 3.1 < 0.13 || c ? 0.06 : 1;
        if (hypot(player.x - x, player.z - z) < 1.15) {
          c += dt * 4;
          if (c >= 1 && c - dt * 4 < 1) {
            hiss(300, 0.8, 0.8, 0.4, 0, 0.8);
            tone(200, 60, 0.5, 0.3, 'sine', 0, 0.7);
          }
        }
      });
    },
    () => {
      let n = 0;
      during(9, (t, dt, e) => {
        if (e) {
          return;
        }
        const k = (t / 0.55) | 0;
        if (k >= n && n < 13) {
          n = k + 1;
          const x = -10.9;
          const z = -0.9 - n * 0.52;
          if (z > -8.2) {
            const m = leaveFootprint(x, z, 0, n % 2 ? 1 : -1);
            m.position.y = 2.955;
            m.rotation.set(PI / 2, 0, PI);
            const q = spatial(x, z);
            step(0.6 * q.v, q.pan, 1);
            if (random() < 0.6) {
              drip();
            }
          }
        }
      });
      after(3, () => say('disturbance.ceiling'));
    },
    () => {
      for (let i = 0; i < 7; i++) {
        after(i * 0.32, () =>
          pressPalm(
            i,
            -8.128,
            1.15 + i * 0.17,
            -4.9 + (random() - 0.5) * 0.3 + i * 0.05,
            -PI / 2,
            (random() - 0.5) * 0.5,
            i % 2 ? 1 : -1,
          ),
        );
      }
      after(3, () => say('disturbance.climbed'));
    },
    someoneBehindDoor(1),
  ],
  3: [
    () => {
      const isOnCeiling = game.round === 3;
      const x = clamp(player.x + Math.sin(-player.yaw) * 2, 0.8, 8);
      const z = player.z > -9 ? -5.7 : -12.3;
      let v = 0;
      let g = 0;
      const f = placeFigure(12, x, z, 0, isOnCeiling ? 7.1 : -3);
      f.rotation.order = 'YXZ';
      during(22, (t, dt, e) => {
        if (e) {
          f.visible = false;
          f.rotation.x = 0;
          return;
        }
        const y = isOnCeiling ? 7.13 : -1.615;
        const b = isOnCeiling ? 7.9 : -2.6;
        const see = canSee(x, isOnCeiling ? 5.6 : 0, z, 0.95);
        if (see && t > 2) {
          v += dt;
        }
        g = lerp(g, v > 1.3 ? 0 : 1, Math.min(1, dt * (v > 1.3 ? 3 : 0.8)));
        f.position.y = lerp(b, y, g);
        f.rotation.set(isOnCeiling ? PI : 0, headingTo(x, z, player.x, player.z) + (isOnCeiling ? PI : 0), 0);
        f.visible = g > 0.03;
        if (v > 1.3 && v < 9) {
          v = 9;
          if (!isOnCeiling) {
            rippleAt(x, z);
          }
          const s = spatial(x, z);
          tone(160, 90, 0.4, 0.3 * s.v, 'sine', s.pan, 1);
        }
      });
    },
    () => {
      const f = placeFigure(13, 2.2, -9, 1.1, -0.13);
      f.head.visible = false;
      f.rotation.order = 'YXZ';
      during(40, (t, dt, e) => {
        if (e || game.round === 3) {
          f.visible = false;
          f.head.visible = true;
          f.rotation.x = 0;
          return;
        }
        f.position.set(
          3.4 + Math.sin(t * 0.11) * 2.4,
          -0.13 + Math.sin(t * 1.2) * 0.015,
          -8.9 + Math.cos(t * 0.09) * 1.4,
        );
        f.rotation.set(-PI / 2 + 0.04 * Math.sin(t * 0.9), 1.1 + t * 0.05, 0);
      });
      after(2.5, () => say('disturbance.uniform'));
    },
    () => {
      const b = rooms[3].ball;
      const a = Math.atan2(player.x - b.position.x, player.z - b.position.z);
      b.v.set(Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5);
      b.t = 0;
      const s = spatial(b.position.x, b.position.z);
      tone(300, 180, 0.12, 0.5 * s.v, 'sine', s.pan, 0.8);
      after(3, () => say('disturbance.play'));
    },
    () => {
      const d = [
        [784, 0],
        [659, 0.5],
        [523, 1],
      ];
      d.forEach(([f, t]) => tone(f, f * 0.996, 1.6, 0.16, 'sine', -0.2, 1.6, t));
      after(2, () => {
        murmur('whisper.caretaker', 0.45, -0.2);
        say('disturbance.announcement', 4.5, false);
      });
    },
    () => {
      const g = rooms[3].divingBoard;
      [0, 0.55, 1.05].forEach((s, i) =>
        after(s, () => {
          g.k = 0.16 + 0.05 * i;
          const q = spatial(9.2, -14);
          creak(q.pan);
          tone(95, 60, 0.25, 0.6 * q.v, 'triangle', q.pan, 0.8);
        }),
      );
      after(1.75, () => {
        g.k = 0.26;
        if (water.visible) {
          splashAt(9.2, -10.8, 1.15);
        }
      });
      after(3.4, () => say(water.visible ? 'disturbance.dived' : 'disturbance.divedDry'));
    },
    () => {
      const s = rooms[3].sunbeds[0];
      let v = 0;
      during(9, (t, dt, e) => {
        s.rotation.z = e ? 0 : Math.sin(t * 3.2) * 0.05 * Math.exp(-t * 0.25);
        if (!e && ((t * 1.02) | 0) !== v) {
          v = (t * 1.02) | 0;
          const q = spatial(-7, -9.5);
          tone(240, 190, 0.12, 0.09 * q.v, 'sawtooth', q.pan, 0.7);
        }
      });
      after(1.5, () => say('disturbance.gotUp'));
    },
    someoneBehindDoor(2),
  ],
  4: [
    () => {
      let n = 0;
      during(18, (t, dt, e) => {
        rooms[4].tanks.forEach((m, i) => {
          const s = e ? 1 : 1 + 0.055 * Math.sin(t * 1.9 + i * 0.5) * Math.min(1, t);
          m.scale.set(s, 1, s);
        });
        if (!e && ((t / 3.3) | 0) >= n) {
          n = ((t / 3.3) | 0) + 1;
          const q = spatial(9.4, 6);
          breath(0.28 * q.v, q.pan);
        }
      });
      after(2.5, () => say('disturbance.pumpsBreathe'));
    },
    () => {
      const k = (n) => {
        for (let i = 0; i < n; i++) {
          after(i * 0.34, () => {
            const q = spatial(9, 6.6);
            tone(420, 300, 0.22, 0.4 * q.v, 'triangle', q.pan, 1.2);
            clack(0.4 * q.v, q.pan);
          });
        }
      };
      k(3);
      after(2.6, () => k(4));
      after(4.6, () => say('disturbance.knocks'));
    },
    () => {
      const m = rooms[4].pilotLights.map((s) => s.color.getHex());
      during(5, (t, dt, e) =>
        rooms[4].pilotLights.forEach((s, i) => s.color.setHex(e || t > 4.6 ? m[i] : 0xff2010)),
      );
      tone(880, 880, 0.18, 0.12, 'square', 0.2, 0.6);
      tone(880, 880, 0.18, 0.12, 'square', 0.2, 0.6, 0.4);
      tone(880, 880, 0.18, 0.12, 'square', 0.2, 0.6, 0.8);
      after(1.6, () => say('disturbance.waterLevel'));
    },
    someoneBehindDoor(3),
  ],
};
