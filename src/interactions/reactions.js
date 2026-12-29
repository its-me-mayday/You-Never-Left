/**
 * What things do when they are touched, by name. Each entry starts an animation that puts
 * everything back at the end.
 */
import { applyPose, caretaker, placeFigure } from '../actors/statues.js';
import { breath, clack, creak, slam, spatial, step, sting, thump } from '../audio/sounds.js';
import { hiss, setShowerNoise, tone } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { player, view } from '../core/state.js';
import { pressPalm } from '../disturbances/kit.js';
import { FIRST_TOUCHED_PALM, palmPrints, splashAt } from '../disturbances/props.js';
import { clamp, headingTo, lerp, smoothstep } from '../domain/math.js';
import { canSee } from '../game/situation.js';
import { water } from '../render/reflections.js';
import { scene, vec } from '../render/renderer.js';
import { glitch, murmur } from '../ui/messages.js';
import { rooms } from '../world/building.js';
import { lockers } from '../world/changing-room.js';
import { payphone } from '../world/payphone.js';
import { fan } from '../world/pump-room.js';
import { curtain } from '../world/showers.js';
import { drops, leaveFootprint } from '../world/traces.js';
import { cues, react } from './kit.js';
import { aimArm, arms, blood, coins, eye, hair, ink, sheets, stain, stream } from './props.js';

const HIDDEN = -9;
/** 0, then 1 from `start + rise`, then 0 again at `end`. */
const pulse = (t, start, rise, end, fall) =>
  smoothstep(start, start + rise, t) * (1 - smoothstep(end - fall, end, t));

const touchPalm = (i, ...place) => pressPalm(FIRST_TOUCHED_PALM + i, ...place);
const wipePalms = () =>
  palmPrints.slice(FIRST_TOUCHED_PALM).forEach((print) => {
    print.position.y = HIDDEN;
  });

function openEye(x, y, z, size) {
  eye.visible = true;
  eye.position.set(x, y, z);
  eye.scale.setScalar(size);
}
/** Blinks now and then, and shuts at the end. */
const blink = (t, size, end) => (eye.scale.y = size * (t % 2.3 < 0.12 || t > end ? 0.05 : 1));

/** Lifts a sheet of paper from the bottom, as if the top were a hinge. */
function liftPaper(paper, height, angle) {
  paper.rest ??= paper.position.clone();
  paper.rotation.x = -angle;
  paper.position.y = paper.rest.y + (height / 2) * (1 - Math.cos(angle));
  paper.position.z = paper.rest.z + (height / 2) * Math.sin(angle);
}

/** Someone breathes behind the notice board. */
function board() {
  const papers = rooms[0].board;
  const breathe = cues([0.4, 2.4, 4.4].map((at) => [at, () => breath(0.3, -0.4)]));
  react(
    6.6,
    (t) => {
      breathe(t);
      const swell = Math.max(0, Math.sin((t - 0.4) * PI)) * (1 - smoothstep(6, 6.5, t));
      papers.forEach((paper, i) => liftPaper(paper, 0.36, swell * (0.45 + 0.12 * (i % 3))));
    },
    () => papers.forEach((paper) => liftPaper(paper, 0.36, 0)),
  );
}

/** The calendar loses its sheets, and they all say the same day. */
function calendar() {
  const start = sheets.map((_, i) => 0.3 + i * 0.22);
  const drift = sheets.map(() => [(random() - 0.5) * 1.3, 0.35 + random() * 0.9, random() * 6]);
  const rustle = cues(start.map((at) => [at, () => hiss(2600, 1.2, 0.12, 0.13, 0, 0.3)]));
  react(
    11,
    (t) => {
      rustle(t);
      sheets.forEach((sheet, i) => {
        const age = t - start[i];
        const [dx, dz, phase] = drift[i];
        const fall = clamp(age / 2.1, 0, 1);
        sheet.visible = age > 0 && t < 10.5;
        const sway = Math.sin(age * 4 + phase) * 0.16 * (1 - fall);
        sheet.position.set(
          -0.85 + dx * fall + sway,
          lerp(1.62, 0.012 + i * 0.0015, fall ** 1.3),
          0.18 + dz * fall,
        );
        sheet.rotation.set((-PI / 2) * smoothstep(0, 0.5, fall), sway * 3 * (1 - fall), phase * fall);
      });
    },
    () => sheets.forEach((sheet) => (sheet.visible = false)),
  );
}

/** Behind the lost cat there is a hole, and someone looking through it. */
function cat() {
  const paper = rooms[0].cat;
  const sounds = cues([
    [0.35, () => hiss(2200, 1, 0.4, 0.14, 0.2, 0.4)],
    [1.1, () => sting(0.16)],
    [3.6, () => clack(0.5, 0.2)],
  ]);
  react(
    4.2,
    (t) => {
      sounds(t);
      liftPaper(paper, 0.4, 2 * pulse(t, 0.35, 0.8, 3.65, 0.12));
      if (t > 0.35 && t < 3.6) openEye(0.38, 1.74, 0.146, 1.25);
      else eye.visible = false;
      blink(t + 0.9, 1.25, 4.4);
    },
    () => {
      liftPaper(paper, 0.4, 0);
      eye.visible = false;
    },
  );
}

/** It shakes, gives back coins nobody put in, and someone is already on the line. */
function phone() {
  const thrown = coins.map((_, i) => [0.7 + i * 0.16, (random() - 0.5) * 0.7, 0.25 + random() * 0.6]);
  const sounds = cues([
    [0.2, () => tone(1900, 1850, 0.5, 0.1, 'triangle', -0.1, 0.7)],
    ...thrown.map(([at]) => [
      at + 0.48,
      () => tone(2300 + random() * 900, 1700, 0.13, 0.05, 'triangle', 0, 0.5),
    ]),
    [2.3, () => murmur('whisper.stillHere', 0.35, -0.1)],
  ]);
  const { x } = payphone.position;
  react(
    7,
    (t) => {
      sounds(t);
      const shake = pulse(t, 0.1, 0.1, 1.9, 0.5);
      payphone.rotation.z = Math.sin(t * 71) * 0.035 * shake;
      payphone.position.x = x + Math.sin(t * 53) * 0.006 * shake;
      coins.forEach((coin, i) => {
        const [at, dx, dz] = thrown[i];
        const fall = clamp((t - at) / 0.5, 0, 1);
        const roll = clamp((t - at - 0.5) / 0.9, 0, 1);
        coin.visible = t > at && t < 6.6;
        coin.position.set(
          -1.55 + dx * (fall + roll * 0.6),
          lerp(1.21, 0.008, fall ** 2),
          0.3 + dz * (fall + roll),
        );
        coin.rotation.set(fall * 9 * (1 - roll), 0, roll < 1 ? PI / 2 : 0);
      });
    },
    () => {
      payphone.rotation.z = 0;
      payphone.position.x = x;
      coins.forEach((coin) => (coin.visible = false));
    },
  );
}

/** The hands go back, faster and faster, and cannot get past 23:40. */
function clock() {
  const { clock: minutes, clockHour: hours } = rooms[0];
  const [m0, h0] = [minutes.rotation.z, hours.rotation.z];
  const tick = cues(Array.from({ length: 22 }, (_, i) => [2.9 * Math.sqrt(i / 22), () => clack(0.13, 0.1)]));
  const strike = cues([
    [3, () => slam(0.6)],
    [3.05, () => tone(196, 195, 3, 0.35, 'triangle', 0.1, 1.4)],
    [3.05, () => glitch(0.4, 0.5)],
  ]);
  react(
    3.6,
    (t) => {
      tick(t);
      strike(t);
      const back = t < 3 ? 1.6 * t ** 3 : 0;
      minutes.rotation.z = m0 + back + (t > 3 ? Math.sin(t * 60) * 0.08 * (3.6 - t) : 0);
      hours.rotation.z = h0 + back / 12;
    },
    () => {
      minutes.rotation.z = m0;
      hours.rotation.z = h0;
    },
  );
}

/** Knocking on the glass of the booth is not a good idea. */
function booth() {
  if (!caretaker.visible) return;
  const position = caretaker.position.clone();
  const pose = [caretaker.c.geometry, caretaker.hips.position.clone(), caretaker.hips.quaternion.clone()];
  const { y: turn } = caretaker.rotation;
  const z = clamp(player.z, 0.6, 2.1);
  const leap = cues([
    [0.1, () => clack(0.5, 0.2)],
    [0.35, () => clack(0.5, 0.2)],
    [
      1.5,
      () => {
        applyPose(caretaker, 0);
        caretaker.position.set(1.34, 0, z);
        caretaker.rotation.y = PI / 2;
        slam(1);
        sting(0.5);
        glitch(0.3, 0.8);
        touchPalm(0, 0.972, 1.5, z - 0.24, -PI / 2, 0.2, 1);
        touchPalm(1, 0.972, 1.53, z + 0.24, -PI / 2, -0.2, -1);
      },
    ],
    [2.7, () => glitch(0.35, 0.5)],
    [2.8, goBack],
  ]);
  function goBack() {
    caretaker.position.copy(position);
    caretaker.c.geometry = pose[0];
    caretaker.hips.position.copy(pose[1]);
    caretaker.hips.quaternion.copy(pose[2]);
    caretaker.rotation.y = turn;
    caretaker.head.rotation.z = 0;
  }
  react(
    6,
    (t) => {
      leap(t);
      if (t > 1.5 && t < 2.8) caretaker.head.rotation.z = 0.35 + Math.sin(t * 40) * 0.04;
    },
    () => {
      goBack();
      wipePalms();
    },
  );
}

/** From the street, many hands push back. */
function streetDoor() {
  const hands = Array.from({ length: 9 }, (_, i) => [
    0.5 + i * 0.2 + (i > 5 ? 0.25 : 0),
    () => {
      touchPalm(
        i,
        -2.15 + ((i * 5) % 9) * 0.16,
        1.2 + ((i * 4) % 7) * 0.13,
        6.822,
        PI,
        (i % 5) * 0.2 - 0.4,
        i % 2 ? 1 : -1,
      );
      if (i % 3 === 0) slam(0.45);
    },
  ]);
  const push = cues([
    [0.05, () => creak(0)],
    ...hands,
    [2.8, () => slam(1.1)],
    [2.8, () => glitch(0.3, 0.6)],
  ]);
  react(7, push, wipePalms);
}

/** Only the mirror shows who is standing behind; turning around, there is nobody. */
function mirrorFigure() {
  const x = player.x;
  const figure = placeFigure(21, x + 0.62, player.z - 2.6, PI, 0.001);
  let hasGone = false;
  const vanish = () => {
    hasGone = true;
    figure.visible = false;
  };
  const steps = cues([0.9, 1.8, 2.7, 3.5].map((at) => [at, () => step(0.5, 0, 1)]));
  react(
    6,
    (t) => {
      if (hasGone) return;
      steps(t);
      const arrival = [0.9, 1.8, 2.7, 3.5].filter((at) => t > at).length;
      figure.position.set(player.x + 0.62 - arrival * 0.05, 0.001, player.z - 2.6 + arrival * 0.5);
      figure.rotation.y = headingTo(figure.position.x, figure.position.z, player.x, player.z);
      figure.head.rotation.z = arrival > 3 ? 0.45 : 0;
      const isTurning = canSee(figure.position.x, 1.5, figure.position.z, 0.3);
      if (!isTurning && t < 4.9) return;
      vanish();
      breath(0.45, isTurning ? 0 : 0.7);
      glitch(0.3, 0.5);
    },
    vanish,
  );
}

/** Every locker rattles in turn, then they all open. */
function lockerRow() {
  const before = lockers.map((locker) => locker.to ?? 0);
  const rattle = lockers.map((locker, i) => [
    0.2 + i * 0.045,
    () => {
      locker.shake = 0.5;
      if (i % 3 === 0) clack(0.22, (i / lockers.length) * 1.6 - 0.8);
    },
  ]);
  const doors = cues([
    ...rattle,
    [
      2.5,
      () => {
        lockers.forEach((locker, i) => (locker.to = -locker.face * (0.9 + (i % 4) * 0.12)));
        creak(-0.3);
        creak(0.3);
      },
    ],
    [
      4.4,
      () => {
        lockers.forEach((locker) => {
          locker.to = 0;
          locker.rotation.y = 0;
        });
        slam(1.2);
        slam(0.8, 0.5);
        glitch(0.35, 0.6);
      },
    ],
  ]);
  react(5, doors, () => lockers.forEach((locker, i) => (locker.to = before[i])));
}

const SINK = [-9.65, 0.868, 6.62];

/** It is not water, and it does not want to go down the drain. */
function tap() {
  stain.material = ink;
  const [x, y, z] = SINK;
  const sounds = cues([
    [0.1, () => creak(0.1)],
    [0.5, () => tone(90, 60, 0.5, 0.3, 'sawtooth', 0, 0.4)],
    [0.9, () => hiss(900, 0.7, 3.2, 0.22, 0, 0.4)],
    [4.3, () => tone(70, 150, 1.6, 0.35, 'sine', 0, 0.8)],
    [4.6, () => murmur('whisper.stillHere', 0.3, 0)],
  ]);
  react(
    9,
    (t) => {
      sounds(t);
      const flow = pulse(t, 0.8, 0.15, 4.2, 0.4);
      stream.visible = flow > 0.02;
      stream.position.set(x, y + 0.08, z + 0.02);
      stream.scale.set(flow * (1 + 0.15 * Math.sin(t * 40)), 0.165, flow);
      const spread = 0.17 * pulse(t, 0.9, 2.4, 8.8, 1);
      stain.visible = spread > 0.002;
      stain.position.set(x, y, z);
      stain.scale.set(spread, spread * 0.75, 1);
      const rise = pulse(t, 3.4, 2.6, 8.4, 0.9);
      hair.visible = rise > 0.01;
      hair.position.set(x, y - 0.02, z);
      hair.scale.set(1.5, 1.7 * rise, 1.5);
      hair.rotation.y = t * 0.6;
    },
    () => [stream, stain, hair].forEach((prop) => (prop.visible = false)),
  );
}

const CLOTH = { width: 1.5, height: 1.9 };
/** Head, chest and two hands: [across, up, radius, how far they push]. */
const BODY = [
  [0, 0.48, 0.13, 0.3],
  [0, 0.05, 0.24, 0.17],
  [-0.27, 0.27, 0.075, 0.36],
  [0.27, 0.3, 0.075, 0.36],
];

/** Someone leans against the curtain from inside. */
function curtainBody() {
  const { position } = curtain.geometry.attributes;
  const rest = Float32Array.from(position.array);
  const figure = placeFigure(21, -13.16, -7.2, -PI / 2, 0.001);
  const press = (amount, t) => {
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = rest.subarray(i * 3, i * 3 + 3);
      let push = 0;
      for (const [across, up, radius, depth] of BODY) {
        const lean = 0.02 * Math.sin(t * 2.2 + up * 5);
        const distance = ((x - across - lean) ** 2 + (y - up) ** 2) / radius ** 2;
        push = Math.max(push, depth * Math.exp(-distance));
      }
      const hangs = smoothstep(0, 0.12, CLOTH.height / 2 - y);
      position.setZ(i, z * (1 - Math.min(1, push * 5) * amount) + push * amount * hangs);
    }
    position.needsUpdate = true;
    curtain.geometry.computeVertexNormals();
  };
  const ear = spatial(-12.72, -7.2);
  const sounds = cues([
    [0.5, () => hiss(1500, 0.8, 0.5, 0.25, ear.pan, 0.6)],
    [1.6, () => breath(0.4, ear.pan)],
    [3.1, () => breath(0.45, ear.pan)],
    [4.4, () => sting(0.3)],
    [4.4, () => hiss(2400, 0.6, 0.35, 0.4, ear.pan, 0.8)],
  ]);
  react(
    4.9,
    (t) => {
      sounds(t);
      press(pulse(t, 0.4, 1.3, 4.5, 0.12) * (1 + 0.13 * Math.sin(t * 4)), t);
      figure.visible = t > 0.4 && t < 4.45;
      figure.position.x = lerp(-13.4, -12.95, smoothstep(0.4, 1.7, t));
    },
    () => {
      press(0, 0);
      figure.visible = false;
    },
  );
}

const VALVE = { shower: 1, x: -13.3, z: -4 };

/** The second shower runs red. */
function shower() {
  stain.material = blood;
  const before = drops.on;
  const colour = drops.material.color.getHex();
  const { size } = drops.material;
  const sounds = cues([
    [0.1, () => creak(-0.3)],
    [0.6, () => setShowerNoise(0.35, 0.15)],
    [2, () => tone(60, 48, 3, 0.3, 'sine', 0, 0.8)],
    [6, () => setShowerNoise(0, 0.2)],
    [6.1, () => clack(0.6, -0.2)],
  ]);
  react(
    9,
    (t) => {
      sounds(t);
      const isRunning = t > 0.6 && t < 6;
      drops.on = isRunning ? before | (1 << VALVE.shower) : before;
      drops.material.color.setHex(isRunning ? 0xb01410 : colour);
      drops.material.size = isRunning ? 0.034 : size;
      const spread = 0.62 * pulse(t, 1, 4.5, 8.8, 2);
      stain.visible = spread > 0.002;
      stain.position.set(VALVE.x, 0.008, VALVE.z);
      stain.scale.set(spread, spread * 0.8, 1);
    },
    () => {
      stain.visible = false;
      drops.on = before;
      drops.material.color.setHex(colour);
      drops.material.size = size;
      setShowerNoise(0, 0.2);
    },
  );
}

/** Two arms come out of the pool and hold on to the edge. */
function ladder() {
  if (!water.visible) return;
  const places = [6.55, 6.95].map((x, i) => ({ x, at: 0.8 + i * 0.75 }));
  const sounds = cues([
    [0.7, () => splashAt(6.8, -4.6, 0.4)],
    ...places.map(({ x, at }) => [
      at + 0.45,
      () => {
        const ear = spatial(x, -4);
        tone(130, 60, 0.16, 0.8 * ear.v, 'sine', ear.pan, 0.5);
        hiss(700, 1, 0.12, 0.5 * ear.v, ear.pan, 0.5);
      },
    ]),
    [2.6, () => breath(0.5, 0)],
    [4.9, () => splashAt(6.8, -4.5, 0.8)],
  ]);
  arms.forEach((arm) => aimArm(arm, vec(0, -0.16, -1), vec(0, -1, 0)));
  react(
    5.4,
    (t) => {
      sounds(t);
      arms.forEach((arm, i) => {
        const { x, at } = places[i];
        const out = pulse(t, at, 0.45, 4.95, 0.35);
        const pull = 0.05 * smoothstep(2.2, 3.4, t) + 0.012 * Math.sin(t * 17) * smoothstep(2.2, 2.6, t);
        arm.visible = out > 0.01;
        arm.position.set(x, lerp(-0.6, 0.1, out), lerp(-4.7, -3.68 + pull * 2, out));
      });
    },
    () => arms.forEach((arm) => (arm.visible = false)),
  );
}

/** Someone takes a run-up and dives. */
function block() {
  const run = Array.from({ length: 6 }, (_, i) => [
    0.5 + i * 0.27,
    () => {
      const x = 13 - i * 0.44;
      const print = leaveFootprint(x, -9, PI / 2, i % 2 ? 1 : -1);
      if (i === 5) print.position.y = 0.52;
      const ear = spatial(x, -9);
      step(0.7 * ear.v, ear.pan, 1);
    },
  ]);
  const dive = cues([
    ...run,
    [
      2.7,
      () => {
        if (water.visible) splashAt(8.4, -9, 1.1);
        else slam(0.8);
      },
    ],
  ]);
  react(3.4, dive, () => {});
}

/** The blades stop, and there is somebody behind them. */
function fanEye() {
  const cage = fan.parent;
  const sounds = cues([
    [0.2, () => tone(180, 40, 1.4, 0.25, 'sawtooth', 0.3, 0.5)],
    [2, () => sting(0.25)],
    [5, () => tone(40, 190, 1.3, 0.25, 'sawtooth', 0.3, 0.5)],
  ]);
  /** The blades stop where they leave a gap at the top. */
  const gap = (Math.round((fan.rotation.z + 6) / (PI / 2)) + 0.5) * (PI / 2);
  cage.add(eye);
  react(
    6,
    (t) => {
      sounds(t);
      fan.power = Math.max(1 - smoothstep(0.2, 1.6, t), smoothstep(5, 6, t));
      if (t > 1.6 && t < 5) fan.rotation.z = lerp(fan.rotation.z, gap, 0.2);
      if (t > 1.9 && t < 5.2) openEye(0, 0.4, -0.06, 3.6);
      else eye.visible = false;
      blink(t + 0.6, 3.6, 5.7);
    },
    () => {
      fan.power = 1;
      eye.visible = false;
      scene.add(eye);
    },
  );
}

/** Ear against the tank: it breathes, and then it hears back. */
function pump() {
  const tank = rooms[4].tanks[1];
  const wheel = rooms[4].wheels[1];
  const beats = [0.5, 1.7, 2.9];
  const sounds = cues([
    ...beats.map((at) => [at, () => breath(0.4, 0)]),
    ...[4, 4.3, 4.6].map((at, i) => [
      at,
      () => {
        slam(0.5);
        touchPalm(i, 9.22 + i * 0.17, 0.75 + (i % 2) * 0.3, 5.712, PI, (i - 1) * 0.3, i % 2 ? 1 : -1);
      },
    ]),
  ]);
  react(
    7,
    (t) => {
      sounds(t);
      const breathing = 1 + 0.06 * Math.sin((t - 0.5) * 5.2) * (1 - smoothstep(3.6, 4, t));
      const knock = t > 4 && t < 5 ? 0.05 * Math.abs(Math.sin((t - 4) * 10.5)) : 0;
      tank.scale.set(breathing + knock, 1, breathing + knock);
      wheel.rotation.z = 3 * smoothstep(0.5, 5, t);
    },
    () => {
      tank.scale.setScalar(1);
      wheel.rotation.z = 0;
      wipePalms();
    },
  );
}

const BEAT = 0.86;

/** The instruments measure a heart. It is going faster than it should. */
function panel() {
  const { needles, pilotLights } = rooms[4];
  let count = 0;
  react(
    7,
    (t) => {
      const position = (t * (1 + t * 0.09)) / BEAT;
      const phase = position % 1;
      if (position >= count) {
        count++;
        thump(0.8);
      }
      const beat =
        Math.exp(-phase * 6) + 0.6 * Math.exp(-Math.max(0, phase - 0.28) * 8) * (phase > 0.28 ? 1 : 0);
      needles.forEach((needle, i) => (needle.rotation.z = 0.9 - 1.8 * beat * (i ? 0.8 : 1)));
      pilotLights.forEach((lamp) => lamp.color.setRGB(0.12 + 1.2 * beat, 0.03, 0.02));
      if (t > 6.4) view.flickerLeft = 0.1;
    },
    () => {
      needles.forEach((needle) => (needle.rotation.z = 0));
      pilotLights.forEach((lamp) => lamp.color.setHex(lamp.userData.hex));
    },
  );
}

export const REACTIONS = {
  board,
  calendar,
  cat,
  phone,
  clock,
  booth,
  streetDoor,
  mirror: mirrorFigure,
  lockers: lockerRow,
  tap,
  curtain: curtainBody,
  shower,
  ladder,
  block,
  fan: fanEye,
  pump,
  panel,
};
