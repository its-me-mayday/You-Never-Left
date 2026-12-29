/** What survives closing the page. */
import { random } from '../core/random.js';
import { storage } from '../core/storage.js';
import { EvidenceBook } from '../domain/evidence.js';
import { hideEvidence, isValidHiding } from '../domain/hiding-places.js';

export const evidenceBook = new EvidenceBook(storage.get('evidence', []));
export const saveEvidence = () => storage.set('evidence', evidenceBook);

/** Where the evidence is tonight. */
export const hiding = {
  current: storage.get('hiding', null),
  renew() {
    this.current = hideEvidence(random);
    storage.set('hiding', this.current);
  },
};
if (!isValidHiding(hiding.current)) hiding.renew();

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

export const loadNight = () => storage.get('night', null);
export const saveNight = (night) => storage.set('night', night);
