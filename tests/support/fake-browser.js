/**
 * Enough of a browser to run the whole game in Node: the real page in jsdom, and stand-ins for
 * what jsdom does not have (WebGL, 2D canvas, Web Audio, pointer lock). The stand-ins keep a
 * record of what they are asked, so that tests can look at texts painted on the walls.
 */
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8').replace(
  /<script[\s\S]*?<\/script>|<link[^>]*>/g,
  '',
);

/** Any property is a function that returns another fake; numbers can be set and read back. */
function fakeContext(canvas) {
  const texts = new Set();
  const gradient = { addColorStop() {} };
  const own = {
    canvas,
    texts,
    measureText: (text) => ({ width: String(text).length * 20 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    clearRect: () => texts.clear(),
    fillText: (text) => texts.add(String(text)),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  return new Proxy(own, {
    get: (target, name) => (name in target ? target[name] : () => {}),
  });
}

class FakeParam {
  value = 0;
  setValueAtTime() {}
  setTargetAtTime(value) {
    this.value = value;
  }
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime(value) {
    if (!(value > 0)) throw new RangeError('An exponential ramp needs a positive value');
  }
}

export class FakeAudioContext {
  static last = null;
  sampleRate = 100;
  currentTime = 0;
  state = 'running';
  destination = {};
  started = 0;
  constructor() {
    FakeAudioContext.last = this;
  }
  #node(...params) {
    const node = {
      connect: (target) => target,
      start: () => this.started++,
      stop() {},
      disconnect() {},
    };
    for (const name of params) node[name] = new FakeParam();
    return node;
  }
  createGain = () => this.#node('gain');
  createOscillator = () => this.#node('frequency', 'detune');
  createConstantSource = () => this.#node('offset');
  createBiquadFilter = () => this.#node('frequency', 'Q');
  createBufferSource = () => this.#node();
  createDelay = () => this.#node('delayTime');
  createConvolver = () => this.#node();
  createStereoPanner = () => this.#node('pan');
  createDynamicsCompressor = () => this.#node('threshold');
  createBuffer = (channels, length) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { getChannelData: (i) => data[i] };
  };
  suspend() {
    this.state = 'suspended';
  }
  resume() {
    this.state = 'running';
  }
}

export function installBrowser({ url = 'http://localhost/?debug', touch = false, storage = {} } = {}) {
  const dom = new JSDOM(page, { url, pretendToBeVisual: false });
  const { window } = dom;
  for (const [key, value] of Object.entries(storage)) {
    window.localStorage.setItem(`ynl-${key}`, JSON.stringify(value));
  }
  const contexts = new Map();
  window.HTMLCanvasElement.prototype.getContext = function getContext() {
    if (!contexts.has(this)) contexts.set(this, fakeContext(this));
    return contexts.get(this);
  };
  let locked = null;
  Object.defineProperty(window.document, 'pointerLockElement', { get: () => locked });
  const lock = (element) => {
    locked = element;
    window.document.dispatchEvent(new window.Event('pointerlockchange'));
  };
  window.HTMLCanvasElement.prototype.requestPointerLock = function requestPointerLock() {
    lock(this);
    return Promise.resolve();
  };
  window.document.exitPointerLock = () => lock(null);
  let fullscreen = null;
  Object.defineProperty(window.document, 'fullscreenElement', { get: () => fullscreen });
  window.document.documentElement.requestFullscreen = async () => {
    fullscreen = window.document.documentElement;
  };
  window.document.exitFullscreen = async () => {
    fullscreen = null;
  };
  let hidden = false;
  Object.defineProperty(window.document, 'hidden', { get: () => hidden, configurable: true });
  Object.defineProperty(window.document, 'fonts', { value: { load: async () => [] } });

  const frames = [];
  const globals = {
    window,
    document: window.document,
    localStorage: window.localStorage,
    location: window.location,
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    AudioContext: FakeAudioContext,
    addEventListener: window.addEventListener.bind(window),
    matchMedia: (query) => ({ matches: query.includes('coarse') && touch }),
    requestAnimationFrame: (callback) => frames.push(callback),
    __STRICT__: true,
  };
  window.AudioContext = FakeAudioContext;
  for (const [name, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
  Object.defineProperty(globalThis, 'navigator', { value: { languages: ['it-IT'] }, configurable: true });

  return {
    window,
    document: window.document,
    /** Every text painted on a canvas, in the scene or waiting to be used. */
    paintedTexts: () => [...contexts.values()].flatMap(({ texts }) => [...texts]),
    /** Runs the frames asked for so far. */
    runFrame: (now) => frames.splice(0).forEach((callback) => callback(now)),
    setHidden(value) {
      hidden = value;
      window.document.dispatchEvent(new window.Event('visibilitychange'));
    },
    dispatch(target, type, properties = {}) {
      const event = new window.Event(type, { bubbles: true, cancelable: true });
      for (const [name, value] of Object.entries(properties)) {
        Object.defineProperty(event, name, { value, configurable: true });
      }
      target.dispatchEvent(event);
      return event;
    },
  };
}
