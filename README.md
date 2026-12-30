<div align="center">

<a href="https://mayday-gaming.github.io/You-Never-Left/"><img src="docs/title.jpg" alt="Title screen: You Never Left, over a dark indoor pool" width="860"></a>

# You Never Left

**A first-person psychological horror game that runs in the browser.**

[![Play in your browser](https://img.shields.io/badge/▶_play-in_your_browser-c8301c?style=for-the-badge)](https://mayday-gaming.github.io/You-Never-Left/)

![version: 2.4.0](https://img.shields.io/badge/version-2.4.0-3f8f88) ![platform: phone + desktop](https://img.shields.io/badge/platform-phone_+_desktop-555) ![languages: IT | EN](https://img.shields.io/badge/languages-IT_|_EN-555) ![build step: none](https://img.shields.io/badge/build_step-none-555) [![licence: MIT](https://img.shields.io/badge/licence-MIT-34476e)](LICENSE)

</div>

December 28, 1997. The Nettuno public pool closes tonight, and you are the caretaker. Someone welds the door
shut while you are still inside. Find eight pieces of evidence over five rounds, learn what happened to you,
and get out.

Every wall, face, poster, sound and song is made by code while you play: there are no images, no models and
no recordings.

| | | |
| :---: | :---: | :---: |
| ![The pool, with its lanes and flags](docs/pool.jpg) | ![The pump room, with three green filters](docs/pumps.jpg) | ![The third round: the pool without water](docs/drained.jpg) |
| The pool | The pump room | Round three: where did the water go? |
| ![A wall covered in light switches](docs/switches.jpg) | ![A bubble that says breathe in, in the dark](docs/breath.jpg) | ![A man in uniform knocks on the glass from inside](docs/knock.jpg) |
| Too much anxiety | Breathing | You knock, and he knocks back |

## How it plays

- **Nothing tells you where to look.** The evidence is in lockers, under grates and towels, in chests and
  first aid boxes, and every night it is somewhere else.
- **Anxiety changes the building.** Switches and doors move behind your back, rooms lean over, and your hands
  do things on their own.
- **You can calm down.** Camomile tea works at once. Breathing is free, but you have to stand still. While
  the Walkman plays, nothing moves.
- **You cannot lose.** Leave a room without its evidence, and the door leads back into the same room.
- **The game watches you.** It records how you walk, where you stop and when you turn around, and uses it.

### The other nights

The first night is a story. After it the pool never runs out of nights, and each one is a six-character code.

```mermaid
flowchart LR
  code["7K3-Q0M"] --> seed["Seeded generator"]
  seed --> order["Order of the rounds"]
  seed --> rule["One rule of eight"]
  seed --> person["Someone who never got out"]
  seed --> layout["Evidence: rooms and rounds"]
  habits["Where you look first"] -. "only in your own nights" .-> hiding["Hiding places"]
  layout --> hiding
```

- **Your next night** avoids the last rule and the last first round, and hides things where you do not look.
- **The night of the day** and **a friend's code** ignore your habits, so that everyone plays the same night.
- **The person** has a name, a trade, a year, a habit, a reason and a voice, told by eight documents and four calls.

There are two endings to the story, seventeen objects that react, twelve things that can come out of the vending machine
and twenty that can happen while you are busy.

| | Computer | Phone |
| --- | --- | --- |
| Walk, look | `WASD` or arrows, mouse | left thumb, right thumb |
| Act | `E` | the button on the screen |
| Tea, Walkman, breathe | `1`, `2`, hold `3` | the buttons at the bottom right |
| Faster, pause, full screen | `Shift`, `P`, `F` | push the stick all the way, **Pause** |

> Headphones recommended. Disturbing themes and flashing lights, which can be turned off in the options.

<div align="center">
<img src="docs/headphones.gif" alt="Two hands put on a pair of headphones with orange pads, then press play on a Walkman" width="512">
</div>

## Run it

There is no build step: the browser loads the modules as they are.

```sh
npm ci
npm start          # http://localhost:8080
npm run check      # lint, types, unit and integration tests with coverage
npm run e2e        # the real game in a real browser
```

Add `?debug` to the address to drive the game from the console, as `neverLeft`:

```js
neverLeft.beginRound(3);          // the pool without water
neverLeft.game.anxiety = 1;       // good luck
neverLeft.SURREAL.moveDoor();     // only works if you are not looking
```

## Architecture

The game is a **core of rules** that knows nothing about browsers, 3D or text, with everything else around
it. The rules decide; the rest shows, plays and asks.

```mermaid
flowchart TB
  subgraph shell["What the player sees and touches"]
    direction LR
    ui["<b>ui</b><br/>HUD, menus, input"]
    render["<b>render</b><br/>lights, mirrors, tape effects"]
    audio["<b>audio</b><br/>synthesiser"]
    ui ~~~ render ~~~ audio
  end
  subgraph play["What happens"]
    direction LR
    game["<b>game</b><br/>rounds, rooms, actions, endings"]
    interactions["<b>interactions</b><br/>objects, switches, knocking"]
    surreal["<b>surreal</b><br/>moving doors and switches"]
    disturbances["<b>disturbances</b><br/>unscripted events"]
    vending["<b>vending</b><br/>machine and outcomes"]
    game ~~~ interactions ~~~ surreal ~~~ disturbances ~~~ vending
  end
  subgraph stage["What there is"]
    direction LR
    world["<b>world</b><br/>rooms, doors, machines"]
    actors["<b>actors</b><br/>bodies, faces, double"]
    hands["<b>hands</b><br/>first-person hands"]
    graphics["<b>graphics</b><br/>signs, posters, paint"]
    phone["<b>phone</b><br/>calls"]
    world ~~~ actors ~~~ hands ~~~ graphics ~~~ phone
  end
  subgraph core["Rules: no browser, no 3D, no text"]
    domain["<b>domain</b><br/>26 modules, 100% covered"]
  end
  i18n["<b>i18n</b><br/>Italian, English"]
  shell --> play --> stage --> core
  play --> core
  shell --> core
  shell --> i18n
  stage --> i18n
```

Arrows show the main direction. Two rules are enforced by the linter, and break the build:

1. `domain/` imports only itself and the message format. No `document`, no `three`, no sentences.
2. No module can depend on itself through others. There are no import cycles anywhere.

### One frame

The simulation and the picture are separate. Tests run the first without the second, thousands of times faster
than real time.

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as simulate(dt)
  participant D as domain
  participant W as animateWorld(dt)
  participant R as drawFrame()
  B->>S: tick, with dt limited to 50 ms
  S->>D: walk, fear, anxiety, objective
  D-->>S: numbers and message keys
  S->>S: timers, scene of the room, action button
  S->>W: the new state
  W->>W: bodies, doors, lights, camera, then the hands
  W->>R: a scene ready to be seen
  R->>R: mirror or water, room, ghosting, bloom, videotape
  R-->>B: one frame
```

### Who is in control

Every screen and every cutscene is a mode. Only the changes in this table are allowed: in the tests, any other
one is an error.

```mermaid
stateDiagram-v2
  [*] --> home
  home --> play: resume
  home --> call: new game
  home --> menu: options
  play --> held: a cutscene begins
  held --> play: control comes back
  held --> call
  held --> seat
  play --> call: the phone
  call --> play
  play --> doc: evidence found
  doc --> play
  play --> seat: stay in the booth
  seat --> call
  play --> menu: pause
  seat --> menu
  menu --> play
  menu --> seat
  menu --> home: quit
  play --> end
  end --> home
  end --> call: again
```

### Anxiety

```mermaid
flowchart LR
  dark["Darkness"] --> A
  watch["Seeing someone"] --> A
  shock["Shocks, empty hiding places"] --> A
  A(["Anxiety, 0 to 1"])
  A -- "above 0.22" --> D["More disturbances,<br/>closer together"]
  A -- "above 0.40" --> S["Doors and switches move,<br/>rooms lean"]
  D --> shock
  tea["Camomile tea"] -- "lowers it at once, 3 sips a round" --> A
  breath["Breathing"] -- "lowers it slowly, standing still" --> A
  tape["Walkman"] -- "lowers it, and stops everything for 24 s" --> A
```

A door that has moved still works. The wall closes over the old one, the new one takes its state, and walking
through it leads where the first one led. A test plays a whole night starting every round at full anxiety, to
make sure that it can always be finished.

### Patterns, and what they are for

| Pattern | Where | Why |
| --- | --- | --- |
| State machine | [`domain/mode-machine.js`](src/domain/mode-machine.js) | A screen can only change into the ones that make sense |
| Strategy | [`game/round-scenes.js`](src/game/round-scenes.js), [`game/actions.js`](src/game/actions.js) | One script per room and round; one rule per possible action |
| Command | [`vending/outcomes.js`](src/vending/outcomes.js), [`domain/sequence.js`](src/domain/sequence.js) | An outcome is a list of steps that can be played or dropped |
| Memento | [`domain/replay.js`](src/domain/replay.js) | A walk is recorded, saved, and walked again by the double |
| Shuffle bag | [`domain/shuffle-bag.js`](src/domain/shuffle-bag.js) | Nothing repeats until everything has happened |
| Scheduler | [`domain/scheduler.js`](src/domain/scheduler.js) | Timers follow the time of the game, so pausing just works |
| Procedural generation | [`domain/night-plan.js`](src/domain/night-plan.js), [`domain/people.js`](src/domain/people.js) | A number is enough to save, share and test a whole night |
| Repository | [`game/progress.js`](src/game/progress.js), [`domain/storage.js`](src/domain/storage.js) | Saving works, or falls back to memory without anyone noticing |
| Observer | [`i18n/translator.js`](src/i18n/translator.js) | Signs and posters are repainted when the language changes |

### Made by code

- **Bodies** are distance fields turned into meshes when the game loads, with one skeleton for everyone who walks.
- **Signs and posters** are painted on canvases, with dirt and folds, in the current language and round.
- **Sound** is oscillators and filtered noise. The mixtape has four styles, and in each one
  chords, rhythm and melody are new every time: they come from [`domain/tape-music.js`](src/domain/tape-music.js).
- **The picture** goes through a mirror pass, ghosting, bloom and the faults of a 1997 videotape.
- **Still parts** of the same material are joined and drawn in one call.

### Where things are

```
src/
  domain/         the rules: plain functions and classes
  i18n/           translator, and one catalogue for each language
  core/           shared state, settings, storage
  game/           rounds, rooms, searching, anxiety, endings
  interactions/   what objects, switches and glass do when they are touched
  surreal/        what only happens to anxious people
  disturbances/   unscripted events, by room
  vending/        the vending machine and its outcomes
  phone/          the receiver and the calls
  hands/          the player's own hands, and what they hold
  actors/         bodies, faces, poses, the double
  world/          rooms, doors, machines, hiding places
  graphics/       signs, posters, doors and machines, painted on canvases
  render/ audio/  lights, reflections, effects, synthesised sound
  ui/             HUD, dialogue, menus, input
```

## Languages

Rules return messages such as `{ key: 'phone.turned', params: { count: 2 } }`, never sentences. To add a
language, copy `src/i18n/locales/en.js`, translate it and add it to `src/i18n/index.js`. The tests check that no
text, plural or parameter is missing. The language comes from `?lang=`, from the last choice, or from the browser.

## Tests

| | What | How |
| --- | --- | --- |
| **Unit** | Every rule and every text | 100% coverage required for `domain/` and `i18n/` |
| **Integration** | The whole game in Node, on the real page | A scripted player walks, searches, answers the phone and reaches both endings |
| **End to end** | Chromium draws every room, round, drink and reaction | Any console error fails the test, such as a shader that does not compile |

All of them run on every push. Overall coverage has to stay above 98% of statements and 95% of branches.

## Project

- [Changelog](CHANGELOG.md): what changed, version by version
- [Authors](AUTHORS.md): who made this, and the work of others it stands on
- [Licence](LICENSE): MIT for the game. [Three.js](vendor/LICENSE-three.txt) is MIT, the
  [fonts](assets/fonts/OFL.txt) are under the SIL Open Font License

---

<div align="center">

<sub>Part of <a href="https://mayday-gaming.github.io/"><b>Mayday Gaming</b></a>, hand-made games that run in the browser · made by <a href="https://github.com/its-me-mayday">Luca Maggio</a></sub>

</div>
