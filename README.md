# Puddle Club

Make a squishy pond creature, wander a floating clubhouse, and play quick, silly games.

**Play it: https://joshlavallee.github.io/puddle-club/**

- **Thin Ice**: true or false? Run to one half of the ice before the other half cracks.
- **Odd Duck**: a crowd of creatures, and one is different. Spot it first.
- **Lantern Song**: watch the lanterns play a tune, then play it back. It grows every round.
- **Hot Air**: a typing race. Every letter lifts your balloon, and every mistake lets air out.

There is also a store with clothes in five rarities, each in its own few styles, and four rooms to meet in. Buying coins is only a mock-up: nothing is charged (`src/game/coinPacks.ts`).

Everyone else in the room is a bot for now. The rules are kept apart from the screens so they can move to a
multiplayer server later; see [the design](docs/design.md).

All the creatures, scenes, words and questions are original. The pictures are drawn and the sounds made in code, so there is nothing to download.

## Working on it

```
npm install
npm run dev     # play it locally
npm test        # plays whole games with bots
npm run build   # what GitHub Pages serves
```

Every push to `main` publishes the site. To add a question, add a line to `src/game/questions.ts`.
