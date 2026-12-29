# You Never Left

A first-person psychological horror game for the browser, in English and Italian.

**[Play it here](https://its-me-mayday.github.io/You-Never-Left/)**

December 28, 1997. The Nettuno public pool closes tonight, and you are the caretaker. Someone welds the
door shut while you are still inside. Find eight pieces of evidence over five rounds, learn what happened
to you, and get out.

- The evidence is hidden, every night somewhere else: in lockers, under grates and towels, in chests and
  first aid boxes. Nothing on the screen says where, and nothing points at the light switches.
- The more anxious you are, the worse the building gets: switches and doors move behind your back, rooms
  lean over, your hands do things on their own. A flask of camomile tea (`1`) calms you,
  and so does breathing slowly (hold `3`, then let go).
  While your Walkman plays (`2`), nothing moves and nobody comes closer: the song is written on the spot,
  and is never the same.
- You cannot lose. If you leave a room without its evidence, the door leads back into the same room.
- The game records how you walk, where you stop and when you turn around, and uses it.
- Almost everything can be touched, and most things react: seventeen objects do something they should not,
  and the light switches do not always want to be pulled.
- There are two endings, twelve things that can come out of the vending machine, and twenty more that can
  happen while you are busy.

Computer: WASD or arrows, mouse, `E` to act, `Shift` to go faster, `P` to pause, `F` for full screen.
Phone: left thumb to walk, right thumb to look. Headphones recommended. Disturbing themes, flashing lights
(they can be turned off in the options).

## Run it

There is no build step: the browser loads the modules as they are.

```sh
npm ci
npm start          # http://localhost:8080
npm run check      # lint, types, unit and integration tests with coverage
npm run e2e        # the real game in a real browser
```

## How it is made

```
src/
  domain/         the rules: no browser, no 3D, no text. Everything here is plain functions and classes
  i18n/           translator and one catalogue for each language
  core/           state shared by several modules, settings, storage
  game/           rounds, rooms, actions, endings: applies the rules to the scene
  vending/        the vending machine and its outcomes
  disturbances/   unscripted events, by room
  hands/          the player's own hands, and what they hold
  surreal/        what only happens to anxious people: moving switches, moving doors
  interactions/   what objects and light switches do when they are touched
  phone/ actors/  the receiver, the figures and their poses
  world/          rooms and furniture
  graphics/       signs and posters, painted on canvases
  render/ audio/  lights, reflections, picture effects, synthesised sound
  ui/             HUD, dialogue, menus, input
```

Dependencies go one way. The linter rejects cycles between modules, and anything in `domain/` that reaches
outside it.

### Patterns, and what they are for

| Pattern       | Where                                           | Why                                                            |
| ------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| State machine | `domain/mode-machine.js`                        | A screen can only change into the ones that make sense         |
| Strategy      | `game/round-scenes.js`, `game/actions.js`       | One script per room and round; one rule per possible action    |
| Command       | `vending/outcomes.js` with `domain/sequence.js` | Each outcome is a list of steps that can be played or dropped  |
| Shuffle bag   | `domain/shuffle-bag.js`                         | Nothing repeats until everything has happened                  |
| Memento       | `domain/replay.js`                              | A walk is recorded, saved and replayed by the double           |
| Repository    | `domain/storage.js`, `game/progress.js`         | Saving works, or falls back to memory, without anyone noticing |
| Observer      | `Translator.onChange`                           | Signs, posters and menus follow the language while playing     |

### Languages

Rules return messages such as `{ key: 'phone.turned', params: { count: 2 } }`, never sentences. To add a
language, copy `src/i18n/locales/en.js`, translate it and add it to `src/i18n/index.js`: the tests check that
no text, plural or parameter is missing. The language comes from `?lang=`, from the last choice, or from the
browser.

### Tests

- **Unit**: every rule and every text, with 100% coverage required.
- **Integration**: the whole game in Node, on the real page with a stand-in for WebGL and Web Audio. A
  scripted player walks all five rounds, finds the evidence, answers the phone and reaches both endings.
- **End to end**: Chromium draws every room in every round, every drink, disturbance and reaction, and fails on
  any console error, such as a shader that does not compile.

Add `?debug` to the address to reach the game from the console, as `neverLeft`.

## Credits

[Three.js](https://threejs.org) r128 (MIT). Fonts: Six Caps, Reenie Beanie, Cutive Mono, VT323, IM Fell Double
Pica SC, Barlow Condensed and Shrikhand (SIL Open Font License). There are no recorded sounds and no images:
everything else is made by the code.
