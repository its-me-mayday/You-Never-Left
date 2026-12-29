import { expect, test } from '@playwright/test';

/** Console messages that say something is broken, such as a shader that does not compile. */
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

async function open(page) {
  await page.goto('/?debug');
  await page.waitForFunction(() => globalThis.neverLeft);
  await page.evaluate(() => (globalThis.neverLeft.debug.isPaused = true));
}

/** Share of the picture that is neither black nor all of one colour. */
const pictureVariety = (page) =>
  page.evaluate(() => {
    const canvas = document.getElementById('c');
    const small = Object.assign(document.createElement('canvas'), { width: 32, height: 18 });
    const context = small.getContext('2d');
    globalThis.neverLeft.drawFrame();
    context.drawImage(canvas, 0, 0, 32, 18);
    const { data } = context.getImageData(0, 0, 32, 18);
    const colours = new Set();
    for (let i = 0; i < data.length; i += 4) {
      colours.add(`${data[i] >> 3},${data[i + 1] >> 3},${data[i + 2] >> 3}`);
    }
    return colours.size;
  });

test('the title screen speaks the language of the browser, and can change it', async ({ page }, {
  project,
}) => {
  const errors = watchErrors(page);
  await open(page);
  const isItalian = project.use.locale === 'it-IT';
  await expect(page.locator('#start')).toHaveText(isItalian ? 'Nuova partita' : 'New game');
  await page.locator('#switchLanguage').click();
  await expect(page.locator('#start')).toHaveText(isItalian ? 'New game' : 'Nuova partita');
  await page.reload();
  await expect(page.locator('#start')).toHaveText(isItalian ? 'New game' : 'Nuova partita');
  expect(errors).toEqual([]);
});

test('every room is drawn in every round without shader errors', async ({ page }) => {
  const errors = watchErrors(page);
  await open(page);
  await page.locator('#start').click();
  for (const round of [1, 2, 3, 4, 5]) {
    for (const room of [0, 1, 2, 3, 4]) {
      await page.evaluate(
        ([r, i]) => {
          const n = globalThis.neverLeft;
          if (n.game.mode !== 'play') while (n.game.mode === 'call') n.tick(1 / 20);
          n.beginRound(r);
          const [x, z] = n.ROOM_PATHS[i][0];
          Object.assign(n.player, { x, z, y: 0, room: i, yaw: [0, 1.5, 0, -1.5, 3][i] });
          n.game.timers.clear();
          document.getElementById('black').style.opacity = 0;
          for (let k = 0; k < 40; k++) n.tick(1 / 20);
        },
        [round, room],
      );
      expect(await pictureVariety(page), `round ${round}, room ${room}`).toBeGreaterThan(6);
    }
  }
  expect(errors).toEqual([]);
});

test('every drink and disturbance can be drawn', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'the same scenes as on the desktop');
  const errors = watchErrors(page);
  await open(page);
  await page.locator('#start').click();
  await page.evaluate(() => {
    const n = globalThis.neverLeft;
    while (n.game.mode === 'call') n.tick(1 / 20);
    n.beginRound(2);
  });
  const outcomes = await page.evaluate(() => globalThis.neverLeft.OUTCOME_IDS);
  for (const id of outcomes) {
    const said = await page.evaluate((outcome) => {
      const n = globalThis.neverLeft;
      // The browser reports a freed mouse late, when a whole scene has gone by in an instant.
      if (n.game.mode === 'menu') document.getElementById('cont').click();
      Object.assign(n.player, { x: -2.5, z: 2.02, y: 0, yaw: Math.PI / 2, pitch: 0, room: 0 });
      for (let k = 0; k < 40; k++) n.tick(1 / 20);
      n.forceOutcome(outcome);
      n.game.action();
      for (let k = 0; k < 900 && (n.vending.on || n.game.mode !== 'play'); k++) {
        if (n.pendingQuestion() && n.game.lineMinimum <= 0) n.pickOption(k % 4);
        n.tick(1 / 20);
        if (k % 12 === 0) n.drawFrame();
      }
      return document.getElementById('say').getAttribute('aria-label') + n.game.mode;
    }, id);
    expect(said, id).toMatch(/.{10,}play$/);
  }
  await page.evaluate(() => {
    const n = globalThis.neverLeft;
    for (const [room, list] of Object.entries(n.DISTURBANCES)) {
      list.forEach((_, i) => {
        const [x, z] = n.ROOM_PATHS[room][0];
        n.beginRound(2);
        n.game.timers.clear();
        Object.assign(n.player, { x, z, y: 0, room: Number(room) });
        n.runDisturbance(room, i);
        for (let k = 0; k < 60; k++) {
          n.tick(1 / 15);
          if (k % 15 === 0) n.drawFrame();
        }
      });
    }
  });
  expect(errors).toEqual([]);
});

test('every reaction, surreal event and way to pull a switch can be drawn', async ({ page }, { project }) => {
  test.skip(project.name === 'phone', 'the same scenes as on the desktop');
  const errors = watchErrors(page);
  await open(page);
  await page.locator('#start').click();
  await page.evaluate(() => {
    const n = globalThis.neverLeft;
    while (n.game.mode === 'call') n.tick(1 / 20);
    n.beginRound(1);
    for (const react of Object.values(n.REACTIONS)) {
      react();
      for (let k = 0; k < 75; k++) {
        n.tick(1 / 15);
        if (k % 15 === 0) n.drawFrame();
      }
      n.beginRound(1);
    }
    for (const id of Object.keys(n.SURREAL)) {
      n.beginRound(1);
      Object.assign(n.player, { x: -9, z: 4, y: 0, yaw: 2.4, room: 1 });
      n.SURREAL[id]();
      n.stashes.forEach((stash) => stash.open());
      n.useItem(id.length % 2 ? 'thermos' : 'walkman');
      for (let k = 0; k < 60; k++) {
        n.tick(1 / 15);
        n.player.yaw += 0.1;
        if (k % 10 === 0) n.drawFrame();
      }
    }
    for (const id of Object.keys(n.TWISTS)) {
      n.beginRound(1);
      n.game.timers.clear();
      Object.assign(n.player, { x: -10.9, z: 1.2, y: 0, room: 1 });
      n.forceTwist(id);
      n.pullSwitch(1);
      for (let k = 0; k < 60; k++) {
        n.tick(1 / 15);
        if (k % 6 === 0) n.drawFrame();
      }
    }
  });
  expect(errors).toEqual([]);
});

test('a night opens from the link of a friend', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?debug&night=000-0F7&t=700');
  await page.waitForFunction(() => globalThis.neverLeft);
  await expect(page.locator('#nights')).toBeVisible();
  await expect(page.locator('#code')).toHaveValue('000-0F7');
  await page.locator('#friend button').click();
  await expect(page.locator('#callP')).toHaveAttribute('aria-label', /000-0F7/);
  expect(await page.evaluate(() => globalThis.neverLeft.tonight.kind)).toBe('friend');
  expect(errors).toEqual([]);
});
