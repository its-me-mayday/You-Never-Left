/** Building blocks shared by the scenes. */
import { placeFigure } from '../actors/statues.js';
import { PI, random } from '../core/random.js';
import { game, player } from '../core/state.js';
import { longestStopsIn } from '../domain/habits.js';
import { headingTo, hypot } from '../domain/math.js';
import { drops } from '../world/traces.js';
import { memory, tonight } from './progress.js';

/** Showers are numbered from the door, starting at 0. */
export const turnOnShowers = (...showers) => showers.forEach((shower) => (drops.on |= 1 << shower));

/** After the first night, the double walks as the player did the night before. */
export const firstRecording = () => (tonight.plan && memory.route) || (game.recordings[1] ?? null);

const CROWD_POSES = [1, 2, 4, 0, 3];
const MAX_CROWD = 6;

/** People standing where the player has stopped the longest, then in the given places. */
export function placeCrowd(room, places, isStill = false) {
  const stops = longestStopsIn([...(game.totals?.stops ?? []), ...game.habits.stops], room);
  [...stops.slice(0, 2), ...places]
    .filter(([x, z]) => hypot(x - player.x, z - player.z) >= 3)
    .slice(0, MAX_CROWD)
    .forEach(([x, z], i) => {
      const heading = headingTo(x, z, player.x, player.z) + PI * (random() < 0.5 ? 1 : 0.6);
      placeFigure(i, x, z, heading, 0, isStill ? 0 : 1, CROWD_POSES[i % CROWD_POSES.length]);
    });
}
