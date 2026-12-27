# Weather Site

## Solitaire

`solitaire/` holds a separate game of classic Klondike solitaire. Open
`solitaire/index.html` in a browser; there is nothing to build or install.

- `game.js`: the rules, with no DOM code
- `solver.js`: searches for a winning line, so that only winnable games are dealt
- `trivia.js`: the facts shown after every fifth card on the foundations
- `cards.js`: the card faces, drawn as SVG
- `ui.js`, `style.css`: the table, input and animation
- `portraits.js`: optional photo heads for the court cards and joker, and the player's name. It is kept out of
  git because this repository is public; without it the drawn court cards are used

Run the rule tests with `node --test solitaire/*.test.js`.
