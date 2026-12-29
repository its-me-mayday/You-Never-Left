import { describe, expect, it, vi } from 'vitest';
import { angleDelta, clamp, headingTo, lerp, smoothstep } from '../../src/domain/math.js';
import { seededRandom, shuffle } from '../../src/domain/rng.js';
import { Scheduler } from '../../src/domain/scheduler.js';
import { Sequence } from '../../src/domain/sequence.js';
import { ShuffleBag } from '../../src/domain/shuffle-bag.js';
import { GameStorage, safeLocalStorage } from '../../src/domain/storage.js';

describe('math', () => {
  it('clamps', () => {
    expect([clamp(-1, 0, 2), clamp(1, 0, 2), clamp(3, 0, 2)]).toEqual([0, 1, 2]);
  });

  it('interpolates', () => expect(lerp(10, 20, 0.25)).toBe(12.5));

  it('always turns the short way', () => {
    expect(angleDelta(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(angleDelta(0, 1)).toBeCloseTo(1);
    expect(angleDelta(0.1, 0.1 + 4 * Math.PI)).toBeCloseTo(0);
  });

  it('eases between two edges, in either order', () => {
    expect([smoothstep(0, 1, -1), smoothstep(0, 1, 0.5), smoothstep(0, 1, 2)]).toEqual([0, 0.5, 1]);
    expect(smoothstep(1, 0, 0)).toBe(1);
  });

  it('gives the heading that faces a point: 0 looks towards negative z', () => {
    expect(headingTo(0, 0, 0, -5)).toBeCloseTo(0);
    expect(headingTo(0, 0, -5, 0)).toBeCloseTo(Math.PI / 2);
  });
});

describe('random', () => {
  it('repeats the same numbers for the same seed', () => {
    const [a, b] = [seededRandom(7), seededRandom(7)];
    const numbers = Array.from({ length: 20 }, a);
    expect(Array.from({ length: 20 }, b)).toEqual(numbers);
    expect(numbers.every((x) => x > 0 && x < 1)).toBe(true);
  });

  it('shuffles a copy', () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items, seededRandom(3));
    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect(result).not.toEqual(items);
    expect(result.toSorted()).toEqual(items);
    expect(shuffle(items)).toHaveLength(5);
  });
});

describe('ShuffleBag', () => {
  const items = ['a', 'b', 'c', 'd'];

  it('gives everything once before anything comes back', () => {
    const bag = new ShuffleBag(items);
    for (let round = 0; round < 5; round++) {
      expect(items.map(() => bag.draw()).toSorted()).toEqual(items);
    }
  });

  it('goes on from what was left, ignoring items that no longer exist', () => {
    const bag = new ShuffleBag(items, { remaining: ['b', 'old', 'd'] });
    expect(bag.remaining).toEqual(['b', 'd']);
    expect([bag.draw(), bag.draw()].toSorted()).toEqual(['b', 'd']);
  });

  it('keeps for later what cannot happen now', () => {
    const bag = new ShuffleBag(items, { remaining: ['a', 'b'] });
    expect(bag.draw((item) => item !== 'b')).toBe('a');
    expect(bag.remaining).toEqual(['b']);
  });

  it('starts a new bag when nothing left is possible', () => {
    const bag = new ShuffleBag(items, { remaining: ['b'] });
    expect(bag.draw((item) => item === 'c')).toBe('c');
  });

  it('gives nothing when nothing is possible at all', () => {
    expect(new ShuffleBag(items).draw(() => false)).toBeUndefined();
  });

  it('cannot be empty', () => expect(() => new ShuffleBag([])).toThrow(RangeError));
});

describe('Scheduler', () => {
  it('runs each callback once, when its time has come', () => {
    const [early, late] = [vi.fn(), vi.fn()];
    const scheduler = new Scheduler();
    scheduler.after(1, early);
    scheduler.after(2, late);
    scheduler.update(0.9);
    expect(early).not.toHaveBeenCalled();
    scheduler.update(0.2);
    scheduler.update(0.2);
    expect(early).toHaveBeenCalledOnce();
    expect(late).not.toHaveBeenCalled();
    expect(scheduler.size).toBe(1);
  });

  it('lets a callback schedule another one', () => {
    const scheduler = new Scheduler();
    const next = vi.fn();
    scheduler.after(1, () => scheduler.after(1, next));
    scheduler.update(5);
    expect(next).not.toHaveBeenCalled();
    scheduler.update(1);
    expect(next).toHaveBeenCalledOnce();
  });

  it('forgets everything when cleared, even from a callback', () => {
    const scheduler = new Scheduler();
    const never = vi.fn();
    scheduler.after(1, () => scheduler.clear());
    scheduler.after(1, never);
    scheduler.after(3, never);
    scheduler.update(1);
    scheduler.update(5);
    expect(never).not.toHaveBeenCalled();
    expect(scheduler.size).toBe(0);
  });
});

describe('Sequence', () => {
  it('plays its steps in order, then ends once', () => {
    const calls = [];
    const step = (name, seconds) => [
      seconds,
      () => calls.push(`${name} in`),
      (elapsed) => calls.push(`${name} ${elapsed}`),
    ];
    const onEnd = vi.fn();
    const onStep = vi.fn();
    const sequence = new Sequence([step('a', 2), step('b', 1)], { onStep, onEnd });
    sequence.update(1);
    expect(calls).toEqual([]);
    sequence.start();
    expect([sequence.isRunning, sequence.index, sequence.elapsed]).toEqual([true, 0, 0]);
    for (let i = 0; i < 5; i++) sequence.update(1);
    expect(calls).toEqual(['a in', 'a 1', 'a 2', 'b in', 'b 1']);
    expect(onStep.mock.calls).toEqual([[0], [1]]);
    expect(onEnd).toHaveBeenCalledOnce();
    expect(sequence.isRunning).toBe(false);
  });

  it('works without listeners', () => {
    const sequence = new Sequence([[1, () => {}, () => {}]]);
    sequence.start();
    sequence.update(1);
    expect(sequence.isRunning).toBe(false);
  });
});

describe('GameStorage', () => {
  const memoryBackend = () => {
    const data = new Map();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  };
  const forbidden = {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    },
  };

  it('writes JSON under its own prefix', () => {
    const backend = memoryBackend();
    const storage = new GameStorage(backend);
    storage.set('night', { round: 3 });
    expect(backend.data.get('ynl-night')).toBe('{"round":3}');
    expect(storage.get('night')).toEqual({ round: 3 });
  });

  it('falls back when there is nothing, null, or something unreadable', () => {
    const backend = memoryBackend();
    const storage = new GameStorage(backend);
    expect(storage.get('night', 'none')).toBe('none');
    storage.set('night', null);
    expect(storage.get('night', 'none')).toBe('none');
    backend.data.set('ynl-broken', '{');
    expect(storage.get('broken', 1)).toBe(1);
  });

  it.each([
    ['refuses', forbidden],
    ['is missing', null],
  ])('remembers in memory when the browser %s', (_, backend) => {
    const storage = new GameStorage(backend);
    storage.set('volume', 40);
    expect(storage.get('volume', 80)).toBe(40);
  });

  it('finds localStorage without tripping over sandboxed pages', () => {
    expect(safeLocalStorage({ localStorage: 'here' })).toBe('here');
    expect(safeLocalStorage({})).toBeNull();
    const sandboxed = Object.defineProperty({}, 'localStorage', {
      get() {
        throw new Error('SecurityError');
      },
    });
    expect(safeLocalStorage(sandboxed)).toBeNull();
    expect(() => safeLocalStorage()).not.toThrow();
  });
});
