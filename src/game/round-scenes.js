import { hideDouble, playTrack } from '../actors/double.js';
import { shadow } from '../actors/human.js';
import { clearFigures, figures, placeFigure } from '../actors/statues.js';
import { breath, slam, spatial, step, sting, thump } from '../audio/sounds.js';
import { hiss, muffle, setShowerNoise, tone, unmuffle } from '../audio/synth.js';
import { PI, random } from '../core/random.js';
import { after, game, player, view } from '../core/state.js';
import { headingTo, hypot } from '../domain/math.js';
import { lastVisit } from '../domain/replay.js';
import { effects } from '../render/post.js';
import { sky, water } from '../render/reflections.js';
import { fadeToBlack, glitch, say } from '../ui/messages.js';
import { lockers } from '../world/changing-room.js';
import { flipSwitch, setDoor } from '../world/controls.js';
import { drops } from '../world/traces.js';
import { memory } from './progress.js';
import { firstRecording, placeCrowd, turnOnShowers } from './scene-kit.js';

/**
 * What happens in each room, round by round. A scene has `enter`, `update(dt)` and
 * `onSwitch(byDouble)`, all optional; `keepsDoorClosed` leaves the next door to the scene.
 */
const ROUND_SCENES = {
  '1-1': {
    enter() {
      after(4, () => say(memory.nights ? 'scene.youAgain' : 'scene.inTheMirror'));
    },
    onSwitch() {
      view.reflectionLag = 0.55;
      after(0.6, () => say('scene.mirrorLate'));
    },
  },
  '1-2': {
    enter() {
      turnOnShowers(0);
      setShowerNoise(0.035, 0.4);
      after(6, () => {
        drops.on = 0;
        setShowerNoise(0, 0.05);
        tone(700, 200, 0.4, 0.06, 'sawtooth', -0.5, 1);
        say('scene.notYouWhoClosed');
      });
    },
    onSwitch() {
      after(0.8, () => breath(0.1, -0.8));
    },
  },
  '1-3': {
    enter() {
      if (memory.poolWalk) {
        playTrack(memory.poolWalk, 17, {
          near: 4,
          end() {
            glitch(0.3, 0.5);
            hideDouble();
          },
        });
        after(3, () => say('scene.fromBefore'));
      } else {
        after(7, () => say('scene.stillWater'));
      }
    },
    onSwitch() {
      view.watchersOnShore = true;
      after(1.8, () => say('scene.countReflections', 5));
    },
  },
  '1-4': {
    enter() {
      view.watchersOnShore = false;
      shadow.on = 1;
      after(5, () => say('scene.countShadows', 5));
    },
    onSwitch() {
      shadow.on = 0;
      after(0.7, () => {
        const s = spatial(9, 3);
        step(0.5, s.pan);
        step(0.5, s.pan, 0, 0.5);
        step(0.7, s.pan, 0, 1);
      });
    },
  },
  '2-1': {
    enter() {
      view.mirrorTurnsBack = true;
      after(1.5, () => {
        playTrack(lastVisit(firstRecording(), 1), 16, {
          vis: 0,
          feet: 1,
          near: 0,
          end() {
            flipSwitch(1, true);
            say('scene.lightAlreadyOff');
          },
        });
      });
      after(5, () => say('scene.mirrorTurned'));
      after(8, () => {
        const l = lockers[8];
        l.shake = 1.4;
        for (let i = 0; i < 7; i++) {
          after(i * 0.17, () => slam(0.45, 0.4));
        }
      });
    },
  },
  '2-2': {
    enter() {
      turnOnShowers(2, 3);
      setShowerNoise(0.07, 0.3);
      placeFigure(0, -13.3, -7.2, -PI / 2);
      this.f = 1;
      after(3, () => say('scene.someoneShowering'));
    },
    update() {
      if (this.f && player.z < -4.4) {
        this.f = 0;
        figures[0].visible = false;
        glitch(0.7, 0.6);
        drops.on = 0;
        setShowerNoise(0, 0.04);
        sting(0.2);
        after(1.2, () => say('scene.yourHeight'));
      }
    },
  },
  '2-3': {
    enter() {
      playTrack(lastVisit(firstRecording(), 3), 15, {
        near: 3.2,
        feet: 1,
        end() {
          hideDouble();
          flipSwitch(3, true);
          sting(0.25);
          after(1.6, () => say('scene.walksLikeYou', 5));
        },
      });
      after(3, () => say('scene.recognise'));
    },
  },
  '2-4': {
    enter() {
      placeFigure(0, 5.2, 3.9, -PI / 2, 0, 0, 3);
      this.f = 1;
      after(2, () => say('scene.waited'));
    },
    update() {
      const f = figures[0];
      if (this.f) {
        f.head.rotation.z = Math.min(0.75, game.roomTime * 0.09);
        if (hypot(f.position.x - player.x, f.position.z - player.z) < 3.4) {
          this.f = 0;
          f.visible = false;
          glitch(1, 1.2);
          sting(0.4);
          flipSwitch(4, true);
        }
      }
    },
  },
  '3-1': {
    enter() {
      view.noReflection = true;
      lockers.forEach((l, i) =>
        after(0.8 + i * 0.05, () => {
          l.to = l.face * -1.9;
          if (i % 3 === 0) {
            hiss(1600, 3, 0.05, 0.25, random() * 2 - 1, 0.9);
          }
        }),
      );
      after(4, () => say('scene.uniforms'));
      after(9, () => say('scene.mirrorEmpty'));
    },
  },
  '3-2': {
    enter() {
      view.noReflection = false;
      drops.dir = 1;
      turnOnShowers(0, 1, 2, 3);
      setShowerNoise(0.05, 1.5);
      after(4, () => say('scene.waterRising'));
    },
    onSwitch() {
      after(0.4, () => {
        drops.on = 0;
        drops.dir = -1;
        setShowerNoise(0, 0.3);
      });
    },
  },
  '3-3': {
    keepsDoorClosed: true,
    enter() {
      after(2, () => say('scene.lookUp', 5));
      after(9, () => say('scene.switchBelow', 6));
      view.reflectionIsFree = true;
    },
    update() {
      if (!this.w && game.lightsDone < 3 && player.y < -1.6) {
        this.w = 1;
        say('scene.stayedStill');
      }
    },
    onSwitch() {
      game.mode = 'held';
      effects.warp = 1;
      sting(0.45);
      tone(300, 24, 2.2, 0.9, 'sine', 0, 1);
      hiss(300, 0.6, 2.4, 1.1, 0, 1, 0, 1.4, 90);
      after(1.3, () => {
        sky.visible = false;
        water.visible = true;
        view.underwater = 1;
        slam(1.3);
        muffle(260, 0.08);
        game.mode = 'play';
        game.isPinned = true;
        for (let i = 0; i < 13; i++) {
          const a =
            i < 5 ? [-1 + i * 2.4, -3.6] : i < 10 ? [-1 + (i - 5) * 2.4, -14.4] : [10.5, -12 + (i - 10) * 3];
          placeFigure(i, a[0], a[1], headingTo(...a, 8, -9));
        }
      });
      after(3.2, () => say('scene.dontBreathe', 4));
      after(7, () => thump(1));
      after(8.6, () => {
        fadeToBlack(1);
        slam(1);
        clearFigures();
        view.underwater = 0;
        game.isPinned = false;
        view.reflectionIsFree = false;
        unmuffle(0.02);
        player.x = 9;
        player.z = -1.8;
        player.y = 0;
        player.yaw = -PI / 2;
        player.pitch = 0;
        game.trail = [];
      });
      after(10.4, () => {
        fadeToBlack(0, 900);
        breath(0.4);
        say('scene.dry', 5);
        setDoor(3, 1);
      });
    },
  },
  '3-4': {
    enter() {
      shadow.on = 2;
      after(3, () => say('scene.shadowGone'));
    },
    onSwitch() {
      shadow.on = 0;
    },
  },
  '4-1': {
    enter() {
      placeCrowd(1, [
        [-12.6, 5.6],
        [-6.2, 6.3],
        [-11.6, 1.6],
      ]);
      after(1.5, () => say('scene.lookAndTheyStop', 6));
      after(11, () => say('scene.lightPinsThem', 5));
    },
    onSwitch() {
      after(0.2, () => sting(0.3));
      after(1.2, () => say('scene.whereYouStopped', 5));
    },
  },
  '4-2': {
    enter() {
      placeCrowd(
        2,
        [
          [-13.3, -2.4],
          [-13.3, -4],
          [-13.3, -5.6],
          [-13.3, -7.2],
        ],
        true,
      );
      after(5, () => say('scene.onePerShower'));
    },
    onSwitch() {
      figures.forEach((f) => {
        f.head.rotation.y = 0.5;
      });
      sting(0.25);
      after(1, () => say('scene.canPass'));
    },
  },
  '4-3': {
    enter() {
      for (let i = 0; i < 12; i++) {
        const x = 0.6 + (i % 4) * 2.6 + ((i / 4) | 0) * 0.4;
        const z = -6 - ((i / 4) | 0) * 2.9;
        placeFigure(i, x, z, PI, -1.02);
      }
      after(4, () => say('scene.theirBacks', 5));
    },
    onSwitch() {
      figures.forEach((f) => {
        if (f.visible) {
          f.rotation.y = headingTo(f.position.x, f.position.z, player.x, player.z);
        }
      });
      sting(0.5);
      glitch(1, 1);
      after(1.5, () => say('scene.theySawYou', 5));
    },
  },
  '4-4': {
    enter() {
      placeCrowd(4, [
        [8, 3.6],
        [5.4, 2.2],
        [10, 5],
      ]);
      shadow.on = 2;
      after(4, () => say('scene.oneMustStay', 5));
    },
    onSwitch() {
      shadow.on = 0;
      after(0.5, () => say('scene.theyChose'));
    },
  },
};

/** A fresh copy, so that a scene can keep its own state on `this`. */
export const createRoomScene = (round, room) => Object.create(ROUND_SCENES[`${round}-${room}`]);
