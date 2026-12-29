/** What survives closing the page. */
import { storage } from '../core/storage.js';
import { EvidenceBook } from '../domain/evidence.js';

export const evidenceBook = new EvidenceBook(storage.get('evidence', []));
export const saveEvidence = () => storage.set('evidence', evidenceBook);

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
