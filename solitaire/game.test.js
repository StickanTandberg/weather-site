// Run with: node --test solitaire/
const test = require('node:test');
const assert = require('node:assert');
const K = require('./game.js');

const [S, H, C, D] = [0, 1, 2, 3];
const card = (suit, rank, up = true) => ({ id: suit * 13 + rank - 1, up });
function table(piles) {
  const state = K.newGame();
  for (const name of K.PILES) state.piles[name] = piles[name] || [];
  return state;
}

test('deals a full deck in the classic layout', () => {
  const { piles } = K.newGame();
  assert.equal(new Set(Object.values(piles).flat().map((c) => c.id)).size, 52);
  assert.equal(piles.stock.length, 24);
  K.TABLEAU.forEach((name, i) => {
    assert.equal(piles[name].length, i + 1);
    assert.deepEqual(piles[name].map((c) => c.up), [...Array(i).fill(false), true]);
  });
});

test('tableau builds down in alternating colours', () => {
  const s = table({ t0: [card(H, 7)], t1: [card(S, 8)], t2: [card(D, 8)], t3: [card(C, 9)] });
  assert.ok(K.canMove(s, 't0', 0, 't1'));
  assert.ok(!K.canMove(s, 't0', 0, 't2'));
  assert.ok(!K.canMove(s, 't0', 0, 't3'));
});

test('only kings fill empty columns', () => {
  const s = table({ t0: [card(H, 13)], t1: [card(S, 12)] });
  assert.ok(K.canMove(s, 't0', 0, 't5'));
  assert.ok(!K.canMove(s, 't1', 0, 't5'));
});

test('foundations build up from the ace in one suit', () => {
  const s = table({ f0: [card(H, 1)], t0: [card(H, 2)], t1: [card(D, 2)], t2: [card(S, 1)] });
  assert.ok(K.canMove(s, 't0', 0, 'f0'));
  assert.ok(!K.canMove(s, 't1', 0, 'f0'));
  assert.ok(!K.canMove(s, 't1', 0, 'f1'));
  assert.ok(K.canMove(s, 't2', 0, 'f1'));
});

test('a run moves together and turns over the card beneath', () => {
  const s = table({ t0: [card(C, 2, false), card(H, 7), card(S, 6)], t1: [card(S, 8)] });
  assert.ok(!K.canPickUp(s, 't0', 0));
  assert.ok(K.move(s, 't0', 1, 't1'));
  assert.equal(s.piles.t1.length, 3);
  assert.ok(s.piles.t0[0].up);
});

test('only a single top card can go to a foundation', () => {
  const s = table({ f0: [card(H, 1)], t0: [card(H, 2), card(S, 1)] });
  assert.ok(!K.canMove(s, 't0', 0, 'f0'));
});

test('draws one or three, and recycles the waste in the same order', () => {
  for (const count of [1, 3]) {
    const s = K.newGame(count);
    const before = s.piles.stock.map((c) => c.id);
    K.draw(s);
    assert.equal(s.piles.waste.length, count);
    while (s.piles.stock.length) K.draw(s);
    K.draw(s);
    assert.deepEqual(s.piles.stock.map((c) => c.id), before);
    assert.ok(s.piles.stock.every((c) => !c.up));
  }
});

test('only the top waste card is playable, then the one beneath it', () => {
  const s = table({
    stock: [card(S, 13, false), card(D, 9, false), card(C, 5, false)], // clubs 5 turns first
    t0: [card(S, 10)],
  });
  K.draw(s);
  assert.deepEqual(s.piles.waste, [card(C, 5), card(D, 9), card(S, 13)]);
  assert.ok(!K.canMove(s, 'waste', 1, 't0'));
  assert.ok(K.move(s, 'waste', 2, 't1'));
  assert.ok(K.move(s, 'waste', 1, 't0'));
  assert.equal(s.piles.waste.length, 1);
});

test('a short stock turns whatever is left', () => {
  const s = table({ stock: [card(S, 1, false), card(S, 2, false)] });
  K.draw(s);
  assert.equal(s.piles.waste.length, 2);
  assert.equal(s.piles.stock.length, 0);
});

test('finishing plays every card up and wins', () => {
  const piles = {};
  [S, H, C, D].forEach((suit, i) => {
    piles['t' + i] = Array.from({ length: 13 }, (_, n) => card(suit, 13 - n));
  });
  const s = table(piles);
  assert.ok(K.canFinish(s));
  while (K.finishStep(s));
  assert.ok(K.isWon(s));
  assert.ok(!K.canFinish(s));
});

test('saved games round-trip and bad data is rejected', () => {
  const s = K.newGame(3);
  K.draw(s);
  assert.deepEqual(K.deserialize(JSON.parse(JSON.stringify(K.serialize(s)))), s);
  assert.equal(K.deserialize(null), null);
  const bad = K.serialize(s);
  bad.piles.stock[0] = bad.piles.stock[1];
  assert.equal(K.deserialize(bad), null);
});
