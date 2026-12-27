# cat-sofa-dec27-makefun

[![make.fun · u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a](https://make.fun/badge/u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a.svg)](https://make.fun/bounty/u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a?utm_source=github&utm_medium=readme&utm_campaign=u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a)
[![rank](https://make.fun/badge/u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a/nnt94/cat-sofa-dec27-makefun/rank.svg)](https://make.fun/bounty/u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a)
[![reward](https://make.fun/badge/u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a/nnt94/cat-sofa-dec27-makefun/reward.svg)](https://make.fun/bounty/u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a?utm_source=github&utm_medium=readme&utm_campaign=u-zbgdsb-one-image-the-cat-who-definitely-didn-t-0fe2977a)

Entry for the make.fun bounty **One Image: The Cat Who Definitely Didn't Touch the Sofa**. One frame, no captions: a haloed orange cat sits beside the sofa with enormous innocent eyes and paws pressed neatly together, while the sofa behind it is shredded — stuffing bursting from the armrest, claw slashes across the cushions, a cat-shaped dent in the seat, fur everywhere, one cushion toppled on the floor, and a single strand of stuffing still stuck to the cat's head.

## Run

Requires Node 22.18 or later (runs TypeScript directly). No dependencies, no external assets: the scene is drawn programmatically into a raw pixel buffer and encoded as PNG with `node:zlib`.

```sh
node main.ts
```

Writes `/output/entry.png` (override with `ENTRY_OUT=/path/to/entry.png`), then reads it back and validates the gate: whole PNG, 1024x1024, at most 1 MiB.

<sub>Entered on make.fun ref=nnt-20</sub>
