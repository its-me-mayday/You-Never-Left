import { hideDouble, playTrack } from '../actors/double.js';
import { animateHuman, double, playerBody } from '../actors/human.js';
import { caretaker, clearFigures } from '../actors/statues.js';
import { clack, creak, slam, step, sting } from '../audio/sounds.js';
import { hiss, muffle, setMood, unmuffle } from '../audio/synth.js';
import { $ } from '../core/dom.js';
import { PI } from '../core/random.js';
import { settings } from '../core/settings.js';
import { after, game, isMode, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { emptyTotals } from '../domain/habits.js';
import { angleDelta, clamp, headingTo, hypot, lerp } from '../domain/math.js';
import { tellAbout, yearsInside } from '../domain/people.js';
import { FIRST_GREETING, GREETINGS } from '../domain/phone-dialogue.js';
import { arrivalTrack, lastVisit, returnTrack } from '../domain/replay.js';
import { Ending, endingTexts, reportRows } from '../domain/report.js';
import { repaintForRound } from '../graphics/print.js';
import { translator } from '../i18n/index.js';
import { msg } from '../i18n/translator.js';
import { holdHandset, phoneCall, setPhone } from '../phone/phone-call.js';
import { effects } from '../render/post.js';
import { startDialogue } from '../ui/dialogue.js';
import { writeEnd, writeNightReport } from '../ui/end-screen.js';
import { clearSpeech, fadeToBlack, glitch, say, setWhiteRound } from '../ui/messages.js';
import { lockPointer, unlockPointer } from '../ui/pointer.js';
import { setTitleScene } from '../ui/title.js';
import { doors, rooms } from '../world/building.js';
import { keepResult } from './night-results.js';
import { addEnding, evidenceBook, lostSelves, memory, saveMemory, saveNight, tonight } from './progress.js';

/** The bad ending: from the booth, the player watches himself arrive on the first night. */
export function sitInBooth() {
  after(1.1, () => setWhiteRound(false));
  game.mode = 'held';
  fadeToBlack(1, 700);
  after(1.2, () => {
    game.phase = 'seat';
    player.x = 2.35;
    player.z = 1.45;
    player.y = 0;
    player.yaw = 1.05 + PI * 0.25;
    player.pitch = -0.05;
    game.lit[0] = 1;
    game.round = 1;
    repaintForRound(1);
    caretaker.visible = false;
    rooms[0].boothDoor.rotation.y = 0;
    slam(1);
    doors[0].to = 1;
    doors[0].o = 1;
    setMood(1, 0.1);
    view.keyLevel = 0;
    player.yaw = 2.2;
    playerBody.visible = true;
    view.reflectionLag = 0;
    game.trail = [];
    effects.flash = 0;
  });
  after(3, () => {
    fadeToBlack(0, 1600);
    game.mode = 'seat';
    say('ending.hearEverything', 4);
    const s = arrivalTrack(game.recordings[1]);
    playTrack(s, 1e9, {
      near: 0,
      from: 0,
      rate: Math.max(0.55, Math.min(1, s.length / 70)),
      end() {
        hideDouble();
        back();
      },
    });
    after(1.8, () => say('ending.newOne', 4));
  });
  const back = () => {
    after(1.5, () => say('ending.asTold', 5));
    after(6.5, () => {
      fadeToBlack(1, 600);
    });
    after(8, () => {
      fadeToBlack(0, 800);
      playTrack(returnTrack(game.recordings[1]), 1e9, {
        near: 0,
        from: 0,
        end() {
          double.visible = true;
          game.phase = 'dial';
          double.rotation.y = headingTo(double.position.x, double.position.z, -1.6, 0);
        },
      });
      game.ringIn = 0.5;
      game.phase = 'ringForDouble';
    });
  };
}
export function speakToDouble() {
  setPhone('double');
  $('call').classList.add('phone');
  game.phase = '';
  double.visible = true;
  clearSpeech();
  startDialogue(
    [
      'ending.answered',
      'ending.waiting',
      {
        question: 'ending.whatToSay',
        options: GREETINGS.map((text) => ({ text })),
        onPick: (index) => (memory.greeting = GREETINGS[index]),
      },
    ],
    () => {
      $('call').classList.remove('phone');
      game.mode = 'seat';
      lockPointer();
      const gx = double.position.x;
      const gz = double.position.z;
      const y0 = double.rotation.y;
      const tx = 0.62;
      const tz = 1.45;
      game.turning = {
        t: 0,
        gx,
        gz,
        y0,
        tx,
        tz,
      };
      setMood(4, 0.3);
      after(9.2, () => {
        glitch(2, 1.6);
        sting(0.7);
        if (settings.effects) {
          effects.flash = 0.6;
        }
      });
      after(10.2, () => {
        fadeToBlack(1);
        slam(1.4);
        muffle(300, 0.4);
      });
      after(12.4, () => {
        game.turning = null;
        hideDouble();
        clearFigures();
        startDialogue(['ending.hadTheKey', 'ending.itWasYou', 'ending.nowYou', 'ending.tomorrow'], () =>
          finishGame(Ending.STAYED),
        );
      });
    },
  );
}
export function updateTurning(dt) {
  if (!game.turning) {
    return;
  }
  game.turning.t += dt;
  const t = game.turning.t;
  const k = clamp((t - 1.2) / 2.4, 0, 1);
  const w = clamp((t - 3.8) / 4.2, 0, 1);
  game.lit[0] = 1 - w * 0.72;
  player.yaw +=
    angleDelta(player.yaw, headingTo(player.x, player.z, double.position.x, double.position.z)) *
    Math.min(1, dt * 0.9 * w);
  const y1 = headingTo(game.turning.gx, game.turning.gz, player.x, player.z);
  const x = lerp(game.turning.gx, game.turning.tx, w);
  const z = lerp(game.turning.gz, game.turning.tz, w);
  const d = hypot(x - double.position.x, z - double.position.z);
  double.position.set(x, 0, z);
  const yy =
    w > 0
      ? headingTo(x, z, player.x, player.z)
      : game.turning.y0 + angleDelta(game.turning.y0, y1) * (k < 0.55 ? 0 : (k - 0.55) / 0.45);
  double.rotation.y = yy;
  animateHuman(double, dt, d / Math.max(dt, 0.001), {
    head:
      w > 0
        ? 0
        : clamp(angleDelta(game.turning.y0, y1), -1.5, 1.5) *
          Math.min(1, k / 0.55) *
          (k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45),
    tilt: w * 0.35,
  });
  game.fearTarget = 0.4 + w * 0.6;
  if (w > 0 && w < 1 && (double.sd = (double.sd || 0) + d) > 0.6) {
    double.sd = 0;
    step(0.7, -0.3, 1);
  }
  if (phoneCall.mode === 'double') {
    if (t > 3.7) {
      setPhone('drop');
    } else {
      holdHandset(double);
    }
  }
}
/** The good ending: the street door was never locked. */
export function leaveBuilding() {
  game.mode = 'held';
  clack(1);
  creak(0);
  after(0.9, () => {
    slam(1.2);
    view.brightness = 1;
    setMood(5, 0.12);
  });
  after(2.2, () => say('ending.morning', 3));
  after(5, () => hiss(500, 0.4, 7, 0.12, 0, 1, 0, 3, 900));
  after(6.5, () => {
    setWhiteRound(false);
    fadeToBlack(1, 900);
  });
  after(8, () => {
    view.brightness = 0;
    startDialogue(tonight.plan ? farewell(tonight.plan.person) : WAY_OUT, () => finishGame(Ending.ESCAPED));
  });
}
const WAY_OUT = [
  'ending.rust',
  'ending.years',
  'ending.whatHappened',
  'ending.keptWalking',
  'ending.goHome',
  'ending.phoneBehind',
];
/** They get out together: it is about the other one, not about the player. */
const farewell = (person) => [
  'ending.rust',
  msg('night.goesOut', { first: person.first }),
  msg('night.yearsInside', { count: yearsInside(person) }),
  tellAbout(person, 'fate'),
  'night.lightAgain',
];
function finishGame(ending) {
  const hasEscaped = ending === Ending.ESCAPED;
  game.mode = 'end';
  game.turning = null;
  view.brightness = 0;
  hideDouble();
  setWhiteRound(false);
  fadeToBlack(0, 400);
  unlockPointer();
  unmuffle(1);
  rememberNight(ending);
  if (tonight.plan) keepResult();
  if (hasEscaped) lostSelves.release();
  writeReport(ending);
  $('menuB').hidden = $('dot').hidden = true;
  $('hud').hidden = $('osd').hidden = true;
  $('end').hidden = false;
  Object.assign(player, { x: -6.5, z: -2, room: ROOM.POOL });
  setTitleScene();
}

const LONGEST_WALK = 400;
/** Where the double shows what the player did, see `round-scenes.js`. */
const ROOMS_OF_THE_DOUBLE = [ROOM.CHANGING, ROOM.POOL];

/** The next night begins with what was said, and with the walk of this one. */
function rememberNight(ending) {
  memory.nights++;
  memory.poolWalk = lastVisit(game.recordings[1], ROOM.POOL).slice(-LONGEST_WALK);
  memory.route = ROOMS_OF_THE_DOUBLE.flatMap((room) =>
    lastVisit(game.recordings[1], room).slice(-LONGEST_WALK),
  );
  saveMemory();
  saveNight(null);
  if (!tonight.plan) addEnding(ending);
}

let shownEnding = null;

const rowsOf = (ending) =>
  reportRows({
    ending,
    totals: game.totals ?? emptyTotals(),
    evidenceCount: evidenceBook.count,
    repeats: game.repeats,
  });

function writeReport(ending) {
  shownEnding = ending;
  if (tonight.plan) {
    writeNightReport(rowsOf(ending));
    return;
  }
  const { title, text } = endingTexts(ending);
  writeEnd({
    title,
    rows: rowsOf(ending),
    text: msg(text, { line: msg(memory.greeting ?? FIRST_GREETING) }),
  });
}

translator.onChange(() => shownEnding && isMode('end') && writeReport(shownEnding));
