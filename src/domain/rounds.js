/** The five rounds of the night, as data. */
export const FIRST_ROUND = 1;
export const LAST_ROUND = 5;
/** The round in which the lights are off and have to be turned on. */
export const DARK_ROUND = 4;
/** The round in which the pool is empty and the water is on the ceiling. */
export const DRAINED_ROUND = 3;
export const LIGHTS_IN_A_ROUND = 4;

/** Seconds by which the reflection lags behind the player, by round. */
const REFLECTION_LAG = [0, 0, 0.7, 1.1, 0.3, 0];

export const reflectionLag = (round) => REFLECTION_LAG[round];
export const isLightOnAtStart = (round, room) => round !== DARK_ROUND || room === 0;

/** What the card between two rounds of the first night says. */
export const roundCard = (round) => ({ title: `round.title${round}`, text: `round.card${round}` });
