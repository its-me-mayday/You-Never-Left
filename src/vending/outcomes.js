import * as THREE from 'three';
import { skinUniforms } from '../actors/skin.js';
import { applyPose, caretaker, figures, placeFigure } from '../actors/statues.js';
import { breath, clack, ring, slam, sting, thump } from '../audio/sounds.js';
import { hiss, muffle, tone, unmuffle } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { after, game, player, view } from '../core/state.js';
import { angleDelta, clamp, headingTo, lerp, smoothstep } from '../domain/math.js';
import { effects } from '../render/post.js';
import { camera, vec } from '../render/renderer.js';
import { fadeToBlack, murmur, say } from '../ui/messages.js';
import { lobby } from '../world/vending-machine.js';
import {
  can,
  closedEyes,
  coin,
  hairLock,
  headInMachine,
  leftHand,
  missingLabel,
  openEyes,
  otherHand,
  rightHand,
  secondCan,
  tooth,
} from './props.js';
import {
  STEPS,
  aimCamera,
  buyingSteps,
  cameraPointToWorld,
  dimMachine,
  dropCans,
  editShelf,
  machinePoint,
  moveHand,
  moveHandInView,
  quarterTurn,
  restoreMachine,
  showPalm,
  turnCans,
  vending,
} from './steps.js';

/** Twelve things that can happen, each as a list of steps. What is said at the end is `vending.<id>`. */
export const OUTCOMES = {
  hand: () => [
    STEPS.insertCoin(),
    STEPS.pressButton(),
    STEPS.dropCan(),
    [
      1.05,
      () => {
        vending.hand = 'G';
      },
      (t) => {
        aimCamera(-2.36, -0.42 * smoothstep(0, 0.7, t), 2.1, PI / 2, -0.62);
        moveHand(machinePoint(-0.1275, 0.37, 0.64 - 0.21 * smoothstep(0.25, 0.95, t)), quarterTurn());
        lobby.flap.rotation.x = -0.16 - 0.95 * smoothstep(0.3, 0.8, t);
      },
    ],
    [
      2.5,
      () => {
        otherHand.visible = true;
        sting(0.5);
        slam(0.8);
        tone(70, 40, 1.6, 0.5, 'sawtooth', 0, 0.4);
      },
      (t) => {
        const g = smoothstep(0, 0.14, t);
        const l = smoothstep(2.05, 2.3, t);
        const st = t < 2.05 ? 1 : 0;
        const x = (random() - 0.5) * 0.02 * st;
        moveHand(machinePoint(-0.1275 + x, 0.37, 0.43 - 0.05 * g * st + 0.35 * l), quarterTurn());
        aimCamera(
          -2.36 - 0.2 * g * (1 - l),
          -0.42 - 0.1 * g * (1 - l),
          2.1 + (random() - 0.5) * 0.02 * st,
          PI / 2 + (random() - 0.5) * 0.02 * st,
          -0.62 - 0.14 * g * (1 - l),
        );
        const w = rightHand.position.clone().add(vec(0.062 - 0.1 * l, 0.002, 0.0));
        const q = new THREE.Quaternion().setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(vec(0, -1, 0), vec(-0.5, 0, 0.866), vec(-0.866, 0, -0.5)),
        );
        w.add(vec(-0.5, 0, 0.866).multiplyScalar(0.3 * (1 - g)));
        otherHand.position.copy(w).sub(vec(0.042, -0.075, 0).applyQuaternion(q));
        otherHand.quaternion.copy(q);
        effects.ca = Math.max(effects.ca, 1.4 * st);
        if (!vending.cue && t > 2.05) {
          vending.cue = 1;
          otherHand.visible = false;
          lobby.flap.rotation.x = -0.16;
          slam(1.2);
        }
      },
    ],
    STEPS.leave(1),
  ],
  tooth: () => [
    ...buyingSteps(),
    STEPS.lookAtCan(0.9),
    [
      1.3,
      () => {},
      (t) => {
        const s = t < 1 ? 1 : 0;
        moveHandInView(
          0.03 + Math.sin(t * 38) * 0.012 * s,
          -0.05 + Math.sin(t * 51) * 0.01 * s,
          -0.29,
          0.1,
          Math.sin(t * 38) * 0.2 * s,
        );
        const n = (t * 9) | 0;
        if (s && n !== vending.cue) {
          vending.cue = n;
          tone(1500 + random() * 700, 900, 0.03, 0.12, 'triangle', 0.1, 0.2);
        }
      },
    ],
    STEPS.openCan(),
    [
      2.7,
      () => {
        leftHand.visible = true;
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, -0.3);
        const v = smoothstep(0.3, 0.8, t);
        moveHandInView(
          0.05 + 0.14 * smoothstep(1.3, 1.8, t),
          0.0 - 0.3 * smoothstep(1.3, 1.8, t),
          -0.29,
          0.2,
          1.95 * v * (1 - smoothstep(1.2, 1.6, t)),
        );
        showPalm(t);
        tooth.visible = t > 0.9;
        const a = smoothstep(0.9, 1.12, t);
        tooth.position.copy(cameraPointToWorld(lerp(-0.02, -0.06, a), lerp(0.02, -0.071, a * a), -0.288));
        if (t > 1.1 && !vending.cue) {
          vending.cue = 1;
          tone(1900, 1200, 0.05, 0.14, 'triangle', 0, 0.3);
          sting(0.18);
        }
      },
    ],
    STEPS.leave(),
  ],
  coin: () => [
    STEPS.insertCoin(),
    STEPS.pressButton(),
    [
      1.5,
      () => {
        lobby.setDisplay('invalid');
      },
      (t) => {
        moveHand(machinePoint(0.34, 1.0, 0.66), quarterTurn());
        aimCamera(-2.4, -0.1, 1.8, PI / 2, -0.36);
        if (t > 0.6 && !vending.cue) {
          vending.cue = 1;
          tone(2200, 1700, 0.08, 0.12, 'triangle', 0.1, 0.5);
          tone(1800, 1400, 0.1, 0.1, 'triangle', 0.1, 0.5, 0.12);
          tone(2000, 1500, 0.09, 0.08, 'triangle', 0.1, 0.5, 0.22);
        }
      },
    ],
    [
      3.1,
      () => {
        leftHand.visible = true;
        vending.hand = null;
        coin.visible = true;
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, -0.3);
        showPalm(t);
        coin.position.copy(cameraPointToWorld(-0.064, -0.07, -0.288));
        coin.quaternion
          .copy(camera.quaternion)
          .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, PI / 2, 0)));
        coin.scale.setScalar(1.5);
        if (t > 1.2 && !vending.cue) {
          vending.cue = 1;
          tone(52, 40, 1.6, 0.4, 'sine', 0, 0.5);
        }
      },
    ],
    STEPS.leave(0.7),
  ],
  alreadyServed: () => [
    STEPS.insertCoin(),
    STEPS.pressButton(),
    [
      1.3,
      () => {
        lobby.setDisplay('served');
        tone(300, 300, 0.25, 0.12, 'square', 0.1, 0.3);
        tone(240, 240, 0.4, 0.12, 'square', 0.1, 0.3, 0.3);
      },
      () => {
        moveHand(machinePoint(0.36, 0.9, 0.7), quarterTurn());
        aimCamera(-2.42, 0, 1.9, PI / 2, 0.02);
      },
    ],
    [
      3,
      () => {
        vending.hand = null;
        vending.savedPose = [
          caretaker.c.geometry,
          caretaker.hips.position.clone(),
          caretaker.hips.quaternion.clone(),
        ];
        applyPose(caretaker, 6);
        const y = headingTo(caretaker.position.x, caretaker.position.z, -2.36, 1.98);
        caretaker.rotation.y = y;
        secondCan.lm.map = lobby.shelves[vending.flavour].map;
        secondCan.lm.needsUpdate = true;
        secondCan.visible = true;
        secondCan.quaternion.setFromEuler(new THREE.Euler(0.95, y, 0, 'YXZ'));
        secondCan.position
          .set(0.0, 1.585, -0.175)
          .applyAxisAngle(vec(0, 1, 0), y)
          .add(caretaker.position);
      },
      (t) => {
        aimCamera(
          -2.2,
          0,
          1.95,
          PI / 2 +
            angleDelta(PI / 2, headingTo(-2.2, 1.95, caretaker.position.x, caretaker.position.z)) *
              smoothstep(0.1, 1, t),
          0.0,
        );
        vending.zoom = 0.6 * smoothstep(0.7, 1.6, t);
        if (t > 1 && !vending.cue) {
          vending.cue = 1;
          sting(0.4);
          tone(150, 250, 0.13, 0.12, 'sine', 0.4, 0.6, 0.3);
          tone(150, 250, 0.13, 0.12, 'sine', 0.4, 0.6, 0.8);
        }
      },
    ],
    [
      1,
      () => {
        fadeToBlack(1);
        slam(0.8);
        restoreMachine();
        vending.zoom = 0;
        player.yaw = PI / 2;
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, 0);
        if (t > 0.45) {
          fadeToBlack(0, 300);
        }
      },
    ],
  ],
  face: () => [
    STEPS.insertCoin(),
    STEPS.pressButton(),
    [
      0.55,
      () => {
        hiss(120, 2, 0.5, 0.3);
      },
      () => {
        moveHand(machinePoint(0.36, 0.9, 0.72), quarterTurn());
        dimMachine(random() < 0.5 ? 0.1 : 1);
        aimCamera(-2.55, -0.12, 2.06, PI / 2, -0.08);
      },
    ],
    [
      0.35,
      () => {
        dimMachine(0);
        clack(0.9);
      },
      () => {},
    ],
    [
      3.1,
      () => {
        vending.hand = null;
        dimMachine(1);
        editShelf(1, (L) => {
          const m = new THREE.Matrix4().makeScale(0, 0, 0);
          for (let i = 0; i < 14; i++) {
            const x = i % 7;
            if (x > 0 && x < 5) {
              L.I.setMatrixAt(i, m);
              L.J.setMatrixAt(i, m);
            }
          }
        });
        headInMachine.visible = true;
        headInMachine.position.copy(machinePoint(-0.1275, 1.205, 0.2));
        headInMachine.rotation.set(0, -PI / 2, 0);
        sting(0.5);
      },
      (t) => {
        aimCamera(-2.72, -0.3, 2.13, PI / 2, -0.09 + 0.0);
        headInMachine.rotation.z = 0.22 * smoothstep(1.2, 2.4, t);
        if (t > 1.5 && t < 2.6) {
          skinUniforms.bo.value = 0.18 + 0.18 * Math.sin(t * 19);
        }
        if (t > 1.5 && !vending.cue) {
          vending.cue = 1;
          murmur('whisper.oneLira', 0.5, 0);
        }
      },
    ],
    [
      0.8,
      () => {
        dimMachine(0);
        headInMachine.visible = false;
        slam(0.9);
      },
      (t) => {
        if (t > 0.4) {
          dimMachine(1);
        }
        aimCamera(-2.36, 0, 1.98, PI / 2, -0.04);
      },
    ],
  ],
  eyes: () => [
    STEPS.insertCoin(),
    STEPS.pressButton(),
    [
      1.7,
      () => {
        vending.hand = null;
        tone(60, 55, 1.7, 0.3, 'sawtooth', 0, 0.4);
      },
      (t) => {
        aimCamera(-2.5, -0.1, 2.05, PI / 2, -0.1);
        turnCans(t / 1.5);
        const n = (t * 14) | 0;
        if (n !== vending.cue && t < 1.5) {
          vending.cue = n;
          tone(700 + random() * 300, 500, 0.03, 0.05, 'triangle', random() - 0.5, 0.3);
        }
      },
    ],
    [
      2.6,
      () => {
        lobby.shelves.forEach((L) => {
          L.m.map = L.m.emissiveMap = openEyes;
        });
        sting(0.45);
      },
      (t) => {
        turnCans(1);
        const c = (t > 0.9 && t < 1.02) || (t > 1.7 && t < 1.8) ? closedEyes : openEyes;
        lobby.shelves.forEach((L) => {
          L.m.map = L.m.emissiveMap = c;
        });
        aimCamera(-2.62, -0.1, 2.1, PI / 2, -0.1);
      },
    ],
    [
      1.5,
      () => {
        slam(1);
        for (let i = 0; i < 16; i++) {
          tone(
            260 + random() * 500,
            130 + random() * 120,
            0.12,
            0.18,
            'triangle',
            random() - 0.5,
            0.7,
            0.1 + random() * 0.7,
          );
        }
      },
      (t) => {
        dropCans(t);
        if (t > 0.25) {
          dimMachine(random() < 0.4 ? 0.6 : 0);
        }
        effects.warp = Math.max(effects.warp, 0.2);
        aimCamera(-2.36, 0, 1.98, PI / 2, -0.2);
      },
    ],
    STEPS.leave(0.7),
  ],
  water: () => [
    ...buyingSteps(),
    STEPS.lookAtCan(0.8),
    STEPS.openCan(),
    [
      1.1,
      () => {},
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, 0.3 * smoothstep(0, 0.5, t));
        moveHandInView(0.004, -0.085, -0.165, 0.5 + 0.8 * smoothstep(0, 0.5, t));
        const n = (t / 0.3) | 0;
        if (t > 0.3 && n !== vending.cue) {
          vending.cue = n;
          tone(150, 250, 0.13, 0.22, 'sine', 0, 0.1);
        }
      },
    ],
    [
      3.4,
      () => {
        view.underwater = 1;
        muffle(280, 0.06);
        slam(0.9);
        hiss(300, 0.6, 2.6, 0.9, 0, 1, 0, 0.6, 90);
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, 0.34);
        moveHandInView(0.004, -0.085, -0.165, 1.3);
        const n = (t / 0.34) | 0;
        if (n !== vending.cue) {
          vending.cue = n;
          tone(180 + random() * 200, 420 + random() * 300, 0.16, 0.2, 'sine', random() - 0.5, 0.4);
          if (n % 3 === 0) {
            thump(0.9);
          }
        }
      },
    ],
    [
      1.2,
      () => {
        view.underwater = 0;
        unmuffle(0.02);
        breath(0.5);
        can.visible = false;
        vending.isHolding = 0;
      },
      () => {
        aimCamera(-2.3, -0.12, 1.98, PI / 2, -0.4);
        moveHandInView(0.2, -0.6, -0.2);
      },
    ],
  ],
  label: () => [
    ...buyingSteps(),
    [
      2.9,
      () => {
        can.lm.map = missingLabel;
        can.lm.needsUpdate = true;
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, -0.16);
        vending.raise = 0.062;
        moveHandInView(0.02, -0.075, -0.2, 0.06, 0, 0.0);
        vending.spin = lerp(-3.6, -1.57, smoothstep(0.1, 1.5, t));
        if (t > 1.4 && !vending.cue) {
          vending.cue = 1;
          sting(0.35);
        }
      },
    ],
    [
      1,
      () => {},
      (t) => {
        moveHandInView(0.02, -0.4 * smoothstep(0, 0.8, t) - 0.03, -0.24, 0.1);
        if (t > 0.4 && !vending.cue) {
          vending.cue = 1;
          vending.isHolding = 0;
          can.visible = false;
          clack(0.5);
          tone(700, 300, 0.2, 0.2, 'triangle', 0, 0.8);
        }
      },
    ],
  ],
  inside: () => [
    ...buyingSteps(),
    STEPS.lookAtCan(0.8),
    STEPS.openCan(1),
    [
      3.8,
      () => {
        after(0.5, () => say('vending.voice', 2.4));
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2 + 0.16 * smoothstep(0, 0.7, t), -0.04);
        const hw = 0.24 * Math.tan((camera.fov * PI) / 360) * camera.aspect;
        moveHandInView(Math.min(0.15, hw * 0.72), -0.02, -0.24, 0.1, 1.15 * smoothstep(0, 0.7, t));
        for (const s of [0.8, 1.7, 2.6]) {
          if (t > s && (vending.cue || 0) < s) {
            vending.cue = s;
            murmur('whisper.stillHere', 0.55, 0.7);
          }
        }
      },
    ],
    STEPS.putAway(),
  ],
  ringing: () => [
    ...buyingSteps(),
    STEPS.lookAtCan(0.7),
    [
      3.2,
      () => {
        ring(-2.7, 2);
        game.ringIn = 9;
      },
      (t) => {
        const s = t % 1.6 < 0.95 && t < 2.7 ? 1 : 0;
        moveHandInView(
          0.03 + (random() - 0.5) * 0.012 * s,
          -0.045 + (random() - 0.5) * 0.012 * s,
          -0.27,
          0.1,
          (random() - 0.5) * 0.14 * s,
        );
        if (t > 1.6 && !vending.cue) {
          vending.cue = 1;
          ring(-2.7, 2);
        }
        lobby.phoneLamp.color.setRGB(s * 2.4, 0.03, 0.02);
      },
    ],
    STEPS.putAway(),
  ],
  hair: () => [
    ...buyingSteps(),
    STEPS.lookAtCan(0.7),
    STEPS.openCan(),
    [
      3,
      () => {
        hairLock.visible = true;
        hiss(500, 2, 2.4, 0.14, 0, 0.4, 0, 1);
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, -0.2);
        moveHandInView(0.015, -0.085, -0.25, 0.32, 0, 0.05);
        const a = smoothstep(0.2, 2.3, t);
        hairLock.children.forEach((m, i) =>
          m.geometry.setDrawRange(0, ((clamp(a * 1.35 - (i % 9) * 0.035, 0, 1) * 26) | 0) * 24),
        );
        if (t > 0.6 && !vending.cue) {
          vending.cue = 1;
          sting(0.25);
        }
      },
    ],
    [
      0.9,
      () => {},
      (t) => {
        moveHandInView(0.1, -0.5, -0.25, 0.2);
        if (t > 0.45 && !vending.cue) {
          vending.cue = 1;
          vending.isHolding = 0;
          can.visible = false;
          clack(0.4);
          hiss(700, 1, 0.4, 0.3);
        }
      },
    ],
  ],
  double: () => [
    ...buyingSteps(),
    STEPS.lookAtCan(0.7),
    STEPS.openCan(),
    STEPS.drink(1.9),
    [
      2,
      () => {
        can.visible = false;
        vending.isHolding = 0;
        vending.hand = null;
        const f = placeFigure(13, -3.0, 1.98, -PI / 2, 0, 0, 6);
        f.head.rotation.set(0, 0, 0);
        f.scale.setScalar(1);
        secondCan.lm.map = lobby.shelves[vending.flavour].map;
        secondCan.lm.needsUpdate = true;
        secondCan.visible = true;
        secondCan.quaternion.setFromEuler(new THREE.Euler(0.95, -PI / 2, 0, 'YXZ'));
        secondCan.position
          .set(0, 1.585, -0.175)
          .applyAxisAngle(vec(0, 1, 0), -PI / 2)
          .add(f.position);
        sting(0.8);
        slam(0.9);
        effects.ca = 2;
      },
      (t) => {
        aimCamera(-2.24, 0, 1.98, PI / 2, 0.02);
        if (t > 0.8) {
          figures[13].head.rotation.x = -0.28 * smoothstep(0.8, 1.2, t);
          secondCan.position.y = 1.585 + 0.03 * smoothstep(0.8, 1.2, t);
        }
      },
    ],
    [
      0.9,
      () => {
        fadeToBlack(1);
        slam(1);
        figures[13].visible = secondCan.visible = false;
      },
      (t) => {
        aimCamera(-2.36, 0, 1.98, PI / 2, 0);
        if (t > 0.4) {
          fadeToBlack(0, 300);
        }
      },
    ],
  ],
};
export const OUTCOME_IDS = Object.keys(OUTCOMES);
