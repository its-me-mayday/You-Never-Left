# You Never Left

A first-person psychological horror game for the browser, built to look like a 1997 console game. The game itself is in Italian.

28 December 1997. It is your last night as caretaker of the Nettuno public pool. Someone welds the street door shut while you are still inside. Find out what happened to you, and get out.

The game records how you walk, where you stop and how often you look back. Then it shows you.

Nothing chases you.

> Contains disturbing themes: doubles, water, abandonment. Contains flashing lights, which can be reduced in the options.

**[Play](https://its-me-mayday.github.io/You-Never-Left/)**, preferably with headphones.

## Goal

**Get out of the pool.** Find the eight pieces of evidence. Each one adds a page to your diary, and only when you remember everything can you open the street door.

- There are four rounds of the building, with two new pieces of evidence in each, then a last one to leave. What to do next is always shown at the top left.
- A "PROVA VICINA" signal tells you when evidence is close. The diary in the pause menu says where the missing pages are.
- If something is still missing in the last round, answer the phone to go back and look for it.

There are two endings, and both explain the story.

## Losing

Nothing chases you, but you can lose your lucidity ("LUCIDITÀ").

- It drops when you stare at your double or stand still in the dark.
- In round four the figures stop while you look at them and come closer when you turn away. They cost you lucidity only if they reach you in the dark. Once the light is on, that room is safe.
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
