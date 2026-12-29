/** What survives closing the page. */
import { random } from '../core/random.js';
import { storage } from '../core/storage.js';
import { addToArchive } from '../domain/archive.js';
import { EVIDENCE, EvidenceBook } from '../domain/evidence.js';
import { hideEvidence, isValidHiding } from '../domain/hiding-places.js';
import { planNight } from '../domain/night-plan.js';
import { forgetALittle, rememberSearch } from '../domain/search-habits.js';

export const loadNight = () => storage.get('night', null);
/** The first night is told by its rounds alone; the others also need their number. */
export const saveNight = (night) =>
  storage.set('night', night && { ...night, kind: tonight.kind, seed: tonight.plan?.seed ?? null });

/**
 * The night that is being played: the story, or one drawn from a number.
 * `kind` is 'story', 'next', 'daily' or 'friend'.
 * @type {{ kind: string, plan: ReturnType<typeof planNight> | null }}
 */
export const tonight = { kind: 'story', plan: null };

export const evidenceBook = new EvidenceBook(storage.get('evidence', []));
export const saveEvidence = () => storage.set('evidence', evidenceBook);

const layout = () => tonight.plan?.layout ?? EVIDENCE;

export function setTonight(kind, seed) {
  tonight.kind = kind;
  tonight.plan = seed ? planNight(seed) : null;
  evidenceBook.layout = layout();
}

/** What the player opens first, night after night. */
export const searches = {
  weights: storage.get('searches', {}),
  count: 0,
  add(place) {
    this.count++;
    this.weights = rememberSearch(this.weights, place, this.count);
    storage.set('searches', this.weights);
  },
  beginNight() {
    this.count = 0;
    this.weights = forgetALittle(this.weights);
  },
};

/** Where the evidence is tonight. A night that is shared hides it in the same places for everyone. */
export const hiding = {
  current: storage.get('hiding', null),
  renew() {
    const isShared = tonight.kind === 'daily' || tonight.kind === 'friend';
    this.current = isShared
      ? hideEvidence(tonight.plan.random, layout())
      : hideEvidence(random, layout(), searches.weights);
    storage.set('hiding', this.current);
  },
};
const interrupted = loadNight();
if (interrupted?.seed) setTonight(interrupted.kind, interrupted.seed);
if (!isValidHiding(hiding.current, layout())) hiding.renew();

/** Greeting chosen for the double, its walk through the pool room, and nights already finished. */
export const memory = storage.get('memory', { nights: 0, greeting: null, poolWalk: null });
export const saveMemory = () => storage.set('memory', memory);

const endings = new Set(storage.get('endings', []));
export const endingsSeen = () => endings.size;
export function addEnding(ending) {
  endings.add(ending);
  storage.set('endings', [...endings]);
}

/** The lost selves stay in the pool from one night to the next, until the player gets out. */
export const lostSelves = {
  count: storage.get('lostSelves', 0),
  add() {
    this.set(this.count + 1);
  },
  release() {
    this.set(0);
  },
  set(count) {
    this.count = count;
    storage.set('lostSelves', count);
  },
};

/** Everyone who got out after the first night. */
export const archive = {
  nights: storage.get('archive', []),
  add(night) {
    this.nights = addToArchive(this.nights, night);
    storage.set('archive', this.nights);
  },
};

/** The first night is the story: the generated ones are counted from the second. */
export const nextNight = {
  number: storage.get('nextNight', 2),
  pass() {
    this.number++;
    storage.set('nextNight', this.number);
  },
};
