# You Never Left

A first-person psychological horror game for the browser, built to look like a 1997 console game. The game itself is in Italian.

28 December 1997. The Nettuno public pool closes for good tonight, and you are the night caretaker. The game records how you walk, where you stop and how often you look back. Then it shows you.

Nothing chases you.

> Contains disturbing themes: doubles, water, abandonment. Contains flashing lights, which can be reduced in the options.

**[Play](https://its-me-mayday.github.io/You-Never-Left/)**, preferably with headphones.

## Goal

- Complete five rounds of the building. Each round has its own rule, always shown at the top left.
- Find the eight pieces of evidence, two in each of the first four rounds. A "PROVA VICINA" signal tells you when one is close.
- Evidence you miss comes back in later rounds, and what you have found is kept between games.
- With all eight, the street door opens. Without them, someone will keep your seat for you.

There are two endings.

## Losing

Nothing chases you, but you can lose your lucidity ("LUCIDITÀ").

- It drops when you stare at your double, stand still in the dark, or let the figures of round four get close.
- When it is low, the picture degrades and the game lies to you. False objectives are handwritten in red.
- It recovers in lit rooms, when you find evidence and when you answer the phone.
- At zero the round restarts, you forget one piece of evidence, and another you stays in the pool until you get out.

This can be turned off in the options.

## Controls

| | Phone | Computer |
|---|---|---|
| Walk | Left thumb | WASD or arrow keys |
| Walk faster | Push the stick all the way | Shift |
| Look | Right thumb | Mouse |
| Act | On-screen button | E, Space, Enter or click |
| Answer the phone | Tap | 1, 2, 3 |
| Pause | Pausa button | P or Esc |
| Full screen | | F |

## Run it

On a computer the game goes full screen when it starts.

Everything is in `index.html`, with no build step:

```sh
python3 -m http.server 8000
```

Three.js r128 loads from cdnjs. Fonts are embedded (VT323, IM Fell Double Pica SC, Reenie Beanie, Six Caps, Cutive Mono, all under the SIL Open Font License). Textures, models, music and sound effects are generated at runtime. Progress stays in the browser's `localStorage`.
