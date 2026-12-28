# Puddle Club: design

An online party game for the browser: a floating clubhouse where small, squishy pond creatures play quick
mini games together. It is an original game, made in the spirit of the online quiz lobbies of around 2000.
Its name, creatures, art, words and questions are all our own. No other game's assets are used.

## First version
- **Creature maker**: body, colours, face, hat, outfit. Outfits are bought with coins.
- **Lobby**: your creature wanders among the others and picks a game from the open rooms.
- **Thin Ice**: true or false for up to 32. Run to one half of the ice; the wrong half cracks. Last one dry wins.
- **Hot Air**: a typing race for 8. Typing lifts the balloon, mistakes let air out.
- **Brain score**: rises and falls with answers. Wins earn coins.
- Works with a keyboard, a mouse or a thumb.

## Not yet (needs a server)
Real players, chat, accounts, shared leaderboards, protection against cheating.

## Approaches considered
1. **Static site now, Colyseus later (chosen).** Free on GitHub Pages; the rules move to the server unchanged.
2. Colyseus from day one: real players sooner, but hosting and running costs before the game is fun.
3. A site with the rules mixed into the screens: quickest, but a rewrite when players become real.

## How it is built for multiplayer
- `src/game/`: rules only. Plain data in, plain data out, seeded randomness. No DOM, React or clock.
- `src/net/`: a `RoomConnection` is all the screens know. `LocalRoom` runs the rules in the browser and fills
  the seats with bots; later a Colyseus version replaces it. Bots send the same inputs as people.
- Each game has a `view` that leaves out secrets, such as the answer, before anything reaches a screen.
- `src/art/`: canvas drawing. `src/ui/`: React menus and screens.
