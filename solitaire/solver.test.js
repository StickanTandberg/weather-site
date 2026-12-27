const test = require('node:test');
const assert = require('node:assert');
const K = require('./game.js');
const Solver = require('./solver.js');

/** Plays the solver's line through the real rules, turning stock cards as needed. */
function replay(state, moves) {
  for (const { card, to } of moves) {
    let from, index;
    for (let turns = 0; ; turns++) {
      from = K.PILES.find((name) => state.piles[name].some((c) => c.id === card));
      index = state.piles[from].findIndex((c) => c.id === card);
      if (from !== 'stock' && K.canPickUp(state, from, index)) break;
      assert.ok(turns < 60, `card ${card} never became playable`);
      assert.ok(K.draw(state));
    }
    const target = to === 'foundation' ? K.foundationFor(state, from, index) : `t${to}`;
    assert.ok(target && K.move(state, from, index, target), `illegal move of card ${card}`);
  }
}

test('every dealt game can be won by the real rules', () => {
  for (let i = 0; i < 100; i++) {
    const state = Solver.winnableGame();
    assert.equal(state.drawCount, 3);
    replay(state, Solver.solve(state));
    assert.ok(K.isWon(state));
  }
});

test('an impossible game is not called winnable', () => {
  const state = K.newGame();
  for (const name of K.PILES) state.piles[name] = [];
  // The ace of spades is locked under its own two, with no red three in play to take it.
  state.piles.t0 = [{ id: 0, up: false }, { id: 1, up: true }];
  assert.equal(Solver.solve(state), null);
});

test('reshuffles keep the visible table, are winnable, and work once', () => {
  let found = 0;
  for (let i = 0; i < 30; i++) {
    const state = K.newGame();
    for (let n = 0; n < i % 9; n++) K.draw(state);
    let next = null;
    for (let attempt = 0; attempt < 40 && !next; attempt++) next = Solver.winnableReshuffle(state, attempt);
    if (!next) continue;
    found++;
    const faceUp = (s) => K.TABLEAU.map((name) => s.piles[name].map((c) => (c.up ? c.id : null)));
    assert.deepEqual(faceUp(next), faceUp(state));
    assert.equal(new Set(Object.values(next.piles).flat().map((c) => c.id)).size, 52);
    assert.equal(next.piles.waste.length, 0);
    assert.equal(K.reshuffle(next), null);
    assert.equal(K.reshuffle(K.deserialize(K.serialize(next))), null);
    replay(next, Solver.solve(next));
    assert.ok(K.isWon(next));
  }
  assert.ok(found >= 25, `only ${found} of 30 could be reshuffled into a winnable game`);
});
