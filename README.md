# Weather Site

## Solitaire

`solitaire/` holds a separate game of classic Klondike solitaire. Open
`solitaire/index.html` in a browser; there is nothing to build or install.

- `game.js`: the rules, with no DOM code
- `cards.js`: the card faces, drawn as SVG
- `ui.js`, `style.css`: the table, input and animation
- `portraits.js`: optional photo heads for the jack, queen and king. It is kept out of
  git because this repository is public; without it the drawn court cards are used

Run the rule tests with `node --test solitaire/game.test.js`.
