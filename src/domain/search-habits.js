/** Remembers where the player looks first, to hide things somewhere else. */

const FADING = 0.7;
const ENOUGH = 0.02;

/** @param {Record<string, number>} searched by hiding place; higher for what is opened earlier */
export function rememberSearch(searched, place, order) {
  return { ...searched, [place]: (searched[place] ?? 0) + 1 / order };
}

/**
 * Old habits count for less every night.
 * @param {Record<string, number>} searched
 */
export const forgetALittle = (searched) =>
  Object.fromEntries(
    Object.entries(searched).flatMap(([place, weight]) =>
      weight * FADING > ENOUGH ? [[place, weight * FADING]] : [],
    ),
  );

/**
 * The kind of place that the player opens the most, or null before there is a habit.
 * @param {Record<string, number>} searched
 */
export function favouriteKind(searched, places) {
  /** @type {Record<string, number>} */
  const totals = {};
  for (const [place, weight] of Object.entries(searched)) {
    const { kind } = places[place];
    totals[kind] = (totals[kind] ?? 0) + weight;
  }
  const [best] = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  return best && best[1] > 1 ? best[0] : null;
}
