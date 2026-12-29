import { beforeAll, describe, expect, it } from 'vitest';
import { WebGLRenderer } from 'three';
import { FakeAudioContext } from '../support/fake-browser.js';
import { startGame } from '../support/start.js';

describe('the interface', () => {
  let n;
  let me;
  let $;
  let browser;
  const key = (code, target = browser.document.body, more = {}) =>
    browser.dispatch(target, 'keydown', { code, repeat: false, ...more });
  const release = (code) => browser.dispatch(browser.window, 'keyup', { code });
  const pointer = (type, x, y, more = {}) =>
    browser.dispatch($('c'), type, { pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, ...more });
  const canvas = () => $('c');

  beforeAll(async () => ({ n, me, $, browser } = await startGame()));

  describe('on the title screen', () => {
    it('opens the options, and closes them again', () => {
      $('opz').click();
      expect([n.game.mode, $('menu').hidden, $('quit').hidden]).toEqual(['menu', false, true]);
      expect($('where').textContent).toBe('');
      $('cont').click();
      expect([n.game.mode, $('home').hidden]).toEqual(['home', false]);
    });

    it('saves every option', () => {
      const set = (id, type, properties) => {
        Object.assign($(id), properties);
        browser.dispatch($(id), type);
      };
      set('sens', 'input', { value: '20' });
      set('vol', 'input', { value: '30' });
      set('fxM', 'change', { checked: false });
      set('ret', 'change', { checked: false });
      const saved = JSON.parse(browser.window.localStorage.getItem('ynl-settings'));
      expect(saved).toEqual({ sensitivity: 20, volume: 30, effects: false, retro: false });
      me.wait(0.5);
      n.drawFrame();
      set('fxM', 'change', { checked: true });
      set('ret', 'change', { checked: true });
      set('sens', 'input', { value: '10' });
    });
  });

  describe('in two languages', () => {
    const painted = () =>
      n.rooms.flatMap(({ g }) => {
        const texts = [];
        g.traverse(({ material }) => {
          const context = [material].flat()[0]?.map?.image?.getContext?.('2d');
          if (context) texts.push(...context.texts);
        });
        return texts;
      });

    it('has Italian signs, posters and drinks', () => {
      expect(painted()).toEqual(
        expect.arrayContaining([
          'CASSA',
          'SPOGLIATOI',
          'NETTUNO',
          'SMARRITO',
          'BIBITE GHIACCIATE',
          'USCITA',
          'polizia',
          'BAGNATO',
        ]),
      );
    });

    it('repaints all of them when the language changes', () => {
      $('switchLanguage').click();
      expect(browser.document.documentElement.lang).toBe('en');
      expect($('start').textContent).toBe('New game');
      expect($('switchLanguage').textContent).toBe('Italiano');
      const texts = painted();
      expect(texts).toEqual(
        expect.arrayContaining([
          'TICKETS',
          'CHANGING',
          'NETTUNO',
          'LOST',
          'ICE-COLD DRINKS',
          'EXIT',
          'police',
          'WET',
          'POOL RULES',
        ]),
      );
      expect(texts.filter((text) => /VIETATO|SMARRITO|CASSA|DOCCE|USCITA/.test(text))).toEqual([]);
    });

    it('never paints the name of a text instead of the text', () => {
      const texts = browser.paintedTexts();
      expect(texts).toEqual(expect.arrayContaining(['MISSING', 'best before that date']));
      expect(texts.filter((text) => /^[a-z]+\.[a-zA-Z.]+$/.test(text))).toEqual([]);
    });

    it('can also be changed from the options, where the texts follow', () => {
      $('opz').click();
      expect($('diary').textContent).toContain('Diary: 0 pages of 8');
      $('language').value = 'it';
      browser.dispatch($('language'), 'change');
      expect($('diary').textContent).toContain('Diario: 0 pagine su 8');
      expect(browser.window.localStorage.getItem('ynl-language')).toBe('"it"');
      $('cont').click();
    });
  });

  describe('with keyboard and mouse', () => {
    it('starts a game in full screen, with the mouse captured', () => {
      $('start').click();
      expect(browser.document.fullscreenElement).toBeTruthy();
      expect(browser.document.pointerLockElement).toBe(canvas());
    });

    it('skips a line with E, but not at once', () => {
      const line = () => $('callP').getAttribute('aria-label');
      const first = line();
      key('KeyE');
      expect(line()).toBe(first);
      me.wait(0.6);
      key('KeyE');
      expect(line()).not.toBe(first);
      me.wait(0.6);
      browser.dispatch(browser.window, 'mousedown');
      expect(n.game.phase).toBe('sealed');
    });

    it('walks with WASD and stops when the window loses focus', () => {
      me.wait(2);
      const { z } = n.player;
      expect(key('ArrowUp').defaultPrevented).toBe(true);
      me.wait(0.5);
      release('ArrowUp');
      expect(n.player.z).toBeLessThan(z);
      key('KeyS');
      browser.dispatch(browser.window, 'blur');
      me.wait(0.6);
      const stopped = n.player.z;
      me.wait(0.5);
      expect(n.player.z).toBe(stopped);
    });

    it('looks around with the mouse, within limits', () => {
      const { yaw } = n.player;
      browser.dispatch(browser.window, 'mousemove', { movementX: 100, movementY: 0 });
      expect(n.player.yaw).toBeCloseTo(yaw - 0.22);
      for (let i = 0; i < 20; i++) {
        browser.dispatch(browser.window, 'mousemove', { movementX: 0, movementY: -9999 });
      }
      expect(n.player.pitch).toBe(1.35);
      n.player.pitch = 0;
    });

    it('ignores the mouse until it is captured', () => {
      browser.document.exitPointerLock();
      expect(n.game.mode).toBe('menu');
      $('cont').click();
      browser.document.exitPointerLock();
      $('cont').click();
      expect(n.game.mode).toBe('play');
      browser.dispatch(browser.window, 'mousemove', { movementX: 5, movementY: 5 });
    });

    it('pauses with P, with the button and when Esc frees the mouse', () => {
      key('KeyP');
      expect(n.game.mode).toBe('menu');
      expect($('where').textContent).toMatch(/^Giro 1 di 5\. Adesso: prova ad aprire/);
      key('KeyE');
      expect(n.game.mode).toBe('menu');
      key('KeyP');
      expect(n.game.mode).toBe('play');
      key('KeyP', browser.document.body, { repeat: true });
      expect(n.game.mode).toBe('play');
    });

    it('leaves the keys alone inside the options', () => {
      key('KeyP');
      key('KeyP', $('sens'));
      expect(n.game.mode).toBe('menu');
      $('cont').click();
    });

    it('toggles full screen with F', () => {
      key('KeyF');
      expect(browser.document.fullscreenElement).toBeNull();
      $('full').click();
      expect(browser.document.fullscreenElement).toBeTruthy();
    });

    it('presses the button with E or with the mouse', () => {
      me.wait(4);
      me.walkTo(-1.5, 6.1);
      me.lookAt(-1.5, 1.3, 6.8);
      me.waitUntil(() => n.game.actionLabel === 'action.tryDoor', 10);
      pointer('pointerdown', 600, 300, { pointerType: 'mouse' });
      expect(n.game.mode).toBe('held');
      me.listen();
      me.waitUntil(() => n.game.mode === 'play' && n.game.phase === 'walk', 20);
    });

    it('answers questions with the numbers', () => {
      n.game.lightsDone = 4;
      n.evidenceBook.collect(3);
      n.evidenceBook.collect(7);
      n.enterRoom(0);
      expect(n.game.phase).toBe('ring');
      me.approach(-1.6, 0.4, 1.5);
      me.waitUntil(() => n.game.actionLabel === 'action.answer', 5);
      key('KeyE');
      me.waitUntil(() => n.pendingQuestion(), 60, 'the question');
      const asked = n.pendingQuestion();
      key('Digit2');
      expect(n.pendingQuestion()).toBe(asked);
      me.wait(0.6);
      key('KeyE');
      key('Digit4');
      expect(n.pendingQuestion()).toBe(asked);
      key('Digit2');
      expect(n.pendingQuestion()).toBeNull();
      expect($('callP').getAttribute('aria-label')).toBe('Ci sei andato vicino.');
      me.listen();
      me.waitUntil(() => n.game.round === 2 && n.game.mode === 'play', 20);
    });

    it('lets focused buttons react to Enter on their own', () => {
      expect(key('Enter', $('menuB')).defaultPrevented).toBe(false);
      expect(key('Enter').defaultPrevented).toBe(true);
    });

    it('closes a document with E, but not at once', () => {
      n.collectEvidence(0);
      key('KeyE');
      expect(n.game.mode).toBe('doc');
      me.wait(0.6);
      n.drawFrame();
      expect($('docC').textContent).toContain('E per continuare');
      key('KeyE');
      expect(n.game.mode).toBe('play');
      n.closeDocument();
      expect(n.game.mode).toBe('play');
    });
  });

  describe('when the page is hidden', () => {
    it('pauses the game and silences it', () => {
      browser.setHidden(true);
      expect([n.game.mode, FakeAudioContext.last.state]).toEqual(['menu', 'suspended']);
      browser.setHidden(false);
      expect(FakeAudioContext.last.state).toBe('suspended');
      $('cont').click();
      expect(FakeAudioContext.last.state).toBe('running');
    });

    it('only silences a dialogue', () => {
      n.collectEvidence(1);
      browser.setHidden(true);
      expect([n.game.mode, FakeAudioContext.last.state]).toEqual(['doc', 'suspended']);
      browser.setHidden(false);
      expect(FakeAudioContext.last.state).toBe('running');
      me.readDocument();
    });
  });

  describe('with two thumbs', () => {
    it('walks with the left and looks with the right', () => {
      Object.assign(n.player, { x: -1.5, z: 5, yaw: 0 });
      pointer('pointerdown', 100, 400);
      pointer('pointermove', 100, 300);
      expect([$('stick').hidden, n.input.moveY]).toEqual([false, -1]);
      browser.document.exitPointerLock();
      if (n.game.mode === 'menu') $('cont').click();
      browser.document.exitPointerLock();
      if (n.game.mode === 'menu') $('cont').click();
      me.wait(0.5);
      expect(n.player.z).toBeLessThan(5);
      pointer('pointerup', 100, 300);
      expect([$('stick').hidden, n.input.moveY, n.input.stickId]).toEqual([true, 0, null]);
    });
  });

  describe('keeps going', () => {
    it('frame after frame, with a coarser picture on slow devices', () => {
      const { last } = WebGLRenderer;
      if (n.game.mode === 'menu') $('cont').click();
      n.debug.isPaused = false;
      const [before, ratio] = [last.renders, last.pixelRatio];
      let now = 1000;
      for (let i = 0; i < 400; i++) browser.runFrame((now += 40));
      expect(last.renders).toBeGreaterThan(before);
      expect(last.pixelRatio).toBeLessThan(ratio);
      for (let i = 0; i < 800; i++) browser.runFrame((now += 40));
      expect(last.pixelRatio).toBeCloseTo(0.6);
      n.debug.isPaused = true;
    });

    it('and goes back to the title from the pause', () => {
      if (n.game.mode === 'play') $('menuB').click();
      $('quit').click();
      expect([n.game.mode, $('home').hidden]).toEqual(['home', false]);
      expect($('resume').textContent).toBe('Riprendi dal giro 2');
    });

    it('removes the start-up screen after its animation', () => {
      browser.dispatch($('boot'), 'animationend');
      expect($('boot')).toBeNull();
    });
  });
});
