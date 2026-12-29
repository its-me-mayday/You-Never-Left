import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installBrowser } from '../support/fake-browser.js';
import { startGame } from '../support/start.js';

describe('on other devices', () => {
  beforeEach(() => {
    vi.resetModules();
    delete globalThis.neverLeft;
  });

  it('plays on a phone, with the drag of a finger to look', async () => {
    const { n, me, $, browser } = await startGame({ touch: true });
    expect(browser.document.body.classList.contains('mouse')).toBe(false);
    me.begin();
    expect(browser.document.pointerLockElement).toBeNull();
    const { yaw } = n.player;
    const finger = { pointerId: 2, pointerType: 'touch', clientY: 300 };
    browser.dispatch($('c'), 'pointerdown', { ...finger, clientX: 900 });
    browser.dispatch($('c'), 'pointermove', { ...finger, clientX: 1000 });
    expect(n.player.yaw).toBeCloseTo(yaw - 0.52);
    browser.dispatch($('c'), 'pointerup', { ...finger, clientX: 1000 });
    browser.dispatch($('c'), 'pointermove', { ...finger, clientX: 1200 });
    expect(n.player.yaw).toBeCloseTo(yaw - 0.52);
    n.collectEvidence(0);
    expect($('docC').textContent).toContain('Tocca per continuare');
  });

  it('works without sound, full screen or mouse capture', async () => {
    const browser = installBrowser();
    Object.assign(globalThis, { AudioContext: undefined });
    browser.window.AudioContext = undefined;
    globalThis.window.AudioContext = undefined;
    browser.window.HTMLCanvasElement.prototype.requestPointerLock = () => {
      throw new Error('not allowed');
    };
    browser.document.documentElement.requestFullscreen = undefined;
    await import('../../src/main.js');
    const { game, tick } = globalThis.neverLeft;
    expect(browser.document.getElementById('full').hidden).toBe(true);
    browser.document.getElementById('start').click();
    for (let i = 0; i < 60; i++) tick(1 / 30);
    expect(game.mode).toBe('call');
  });

  it('keeps going when the browser refuses full screen later', async () => {
    const { $, browser, n } = await startGame();
    browser.document.documentElement.requestFullscreen = () => Promise.reject(new Error('denied'));
    browser.window.HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('denied'));
    $('start').click();
    await Promise.resolve();
    expect(n.game.mode).toBe('call');
  });

  it('says so when 3D is not available', async () => {
    const browser = installBrowser();
    const { WebGLRenderer } = await import('three');
    WebGLRenderer.fails = true;
    await expect(import('../../src/main.js')).rejects.toThrow('no WebGL');
    expect(browser.document.getElementById('start').textContent).toContain('Il 3D non è disponibile');
    WebGLRenderer.fails = false;
  });

  it('shows its insides only when asked', async () => {
    installBrowser({ url: 'http://localhost/' });
    await import('../../src/main.js');
    expect(globalThis.neverLeft).toBeUndefined();
  });

  it('only reports a mode change it did not expect, instead of stopping', async () => {
    const { n } = await startGame();
    globalThis.__STRICT__ = false;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    n.game.mode = 'end';
    expect(warn).toHaveBeenCalledWith('Unexpected mode change: home -> end');
    expect(n.game.mode).toBe('end');
    warn.mockRestore();
  });
});
