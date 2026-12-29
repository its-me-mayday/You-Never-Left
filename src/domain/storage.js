/**
 * Repository over localStorage. Private browsing and sandboxed frames may throw on every
 * access, so each call falls back to an in-memory copy and the game keeps working.
 */
export class GameStorage {
  #backend;
  #prefix;
  #memory = new Map();

  constructor(backend, prefix = 'ynl-') {
    this.#backend = backend;
    this.#prefix = prefix;
  }

  get(key, fallback) {
    try {
      const raw = this.#backend.getItem(this.#prefix + key);
      if (raw !== null && raw !== undefined) return JSON.parse(raw) ?? fallback;
    } catch {
      /* unreadable or corrupt: use the copy in memory */
    }
    return this.#memory.has(key) ? this.#memory.get(key) : fallback;
  }

  set(key, value) {
    this.#memory.set(key, value);
    try {
      this.#backend.setItem(this.#prefix + key, JSON.stringify(value));
    } catch {
      /* full or forbidden: the copy in memory is enough for this visit */
    }
  }
}

/** localStorage itself can throw when merely read, so resolve it once and safely. */
export function safeLocalStorage(scope = globalThis) {
  try {
    return scope.localStorage ?? null;
  } catch {
    return null;
  }
}
