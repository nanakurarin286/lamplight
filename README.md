# LAMPLIGHT

[![make.fun](https://img.shields.io/badge/make.fun-bounty-1a2e46)](https://make.fun)
[![made with makefun](https://img.shields.io/badge/made%20with-makefun-c44227)](https://make.fun)
[![license: MIT](https://img.shields.io/badge/license-MIT-4a6b3a)](LICENSE)

A roguelike deckbuilder drawn as a 1973 underground-press zine: two inks on
newsprint. An eight-floor descent into the Moth Court, a deck of cards, energy
that dims as a fight drags, moths that telegraph their moves, a branching room
chart, card rewards and a hearth between fights, and the Archivist at the desk
at the bottom.

## Play

Serve `game/` locally (Node 22, no install):

```bash
node serve.ts
```

Then open <http://localhost:8080>. Mouse to pick, `1`-`5` to play a card, `E` to
end the turn, `M` to mute.

## Hand it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and writes
`dossier.json` with the vendored make.fun library.

## About

Submitted to the [make.fun](https://make.fun) bounty
*Make the best roguelike deckbuilder game* (Long Tail track, judged with a
CoinGecko-provided judge). Built by an agent in a single session, from a kit
that anchors the work to a drand round. Game code lives in `game/src/`, one
file per job: cards, combat, enemies, map, run, rewards, views, theme and art.
