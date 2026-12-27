/* Finds winning lines, so that only games that can be won are dealt.
 *
 * solve() is a best-first search that knows where every card is. A game counts as winnable only
 * when a complete line was found. Giving up at the node limit means "not shown to be winnable".
 */
const Solver = (() => {
  const K = typeof Klondike === 'undefined' ? require('./game.js') : Klondike;
  const suit = (id) => Math.floor(id / 13);
  const rank = (id) => id % 13; // ace 0, king 12
  const stacks = (id, onto) => suit(id) % 2 !== suit(onto) % 2 && rank(id) === rank(onto) - 1;

  /* A node is { cols, found, deck, at }:
   *   cols   [{ down: ids, up: ids }], top card last
   *   found  cards on each suit's foundation
   *   deck   waste then stock, in the order they turn up; the first `at` cards are the waste
   */
  function fromGame({ piles }) {
    const ids = (cards) => cards.map((c) => c.id);
    const found = [0, 0, 0, 0];
    for (const name of K.FOUNDATIONS) {
      for (const card of piles[name]) found[K.suitOf(card)]++;
    }
    return {
      cols: K.TABLEAU.map((name) => ({
        down: ids(piles[name].filter((c) => !c.up)),
        up: ids(piles[name].filter((c) => c.up)),
      })),
      found,
      deck: [...ids(piles.waste), ...ids(piles.stock).reverse()],
      at: piles.waste.length,
    };
  }

  const keyOf = (n) =>
    n.cols.map((c) => String.fromCharCode(...c.up, 60 + c.down.length)).sort().join('') +
    String.fromCharCode(...n.found.map((f) => 80 + f), 100 + n.at, ...n.deck);

  /** Deck positions that can come to the top of the waste, now or after turning it over. */
  function reachable(deck, at, drawCount) {
    const tops = new Set();
    if (at) tops.add(at - 1);
    for (let i = at; i < deck.length;) tops.add((i = Math.min(i + drawCount, deck.length)) - 1);
    for (let i = 0; i < deck.length;) tops.add((i = Math.min(i + drawCount, deck.length)) - 1);
    return tops;
  }

  const goesUp = (n, id) => n.found[suit(id)] === rank(id);

  /** Lifts `count` cards off a column, turning over the next one if that uncovers it. */
  function lift(col, count) {
    const up = col.up.slice(0, col.up.length - count);
    if (up.length || !col.down.length) return { down: col.down, up };
    return { down: col.down.slice(0, -1), up: [col.down[col.down.length - 1]] };
  }

  const withCol = (cols, i, col) => cols.map((c, j) => (j === i ? col : c));
  const raise = (found, id) => found.map((f, s) => (s === suit(id) ? f + 1 : f));

  function* successors(n, drawCount) {
    const { cols, found, deck, at } = n;
    const tops = cols.map((c) => c.up[c.up.length - 1]);
    const empty = cols.findIndex((c) => !c.up.length);

    for (let i = 0; i < 7; i++) {
      if (tops[i] === undefined || !goesUp(n, tops[i])) continue;
      const next = { cols: withCol(cols, i, lift(cols[i], 1)), found: raise(found, tops[i]), deck, at,
        move: { card: tops[i], to: 'foundation' } };
      // Nothing still in play could need this card, so playing it is never a mistake.
      const others = [0, 1, 2, 3].filter((s) => s % 2 !== suit(tops[i]) % 2);
      if (others.every((s) => found[s] >= rank(tops[i]))) {
        yield next;
        return;
      }
      yield next;
    }

    for (let i = 0; i < 7; i++) {
      const { up, down } = cols[i];
      for (let k = 0; k < up.length; k++) {
        // Split a run only to free a card that can go up.
        if (k > 0 && !goesUp(n, up[k - 1])) continue;
        for (let j = 0; j < 7; j++) {
          const fits = j === empty
            ? rank(up[k]) === 12 && (k > 0 || down.length > 0)
            : j !== i && tops[j] !== undefined && stacks(up[k], tops[j]);
          if (!fits) continue;
          const moved = withCol(cols, i, lift(cols[i], up.length - k));
          moved[j] = { down: cols[j].down, up: [...cols[j].up, ...up.slice(k)] };
          yield { cols: moved, found, deck, at, move: { card: up[k], to: j } };
        }
      }
    }

    for (const i of reachable(deck, at, drawCount)) {
      const id = deck[i];
      const rest = [...deck.slice(0, i), ...deck.slice(i + 1)];
      if (goesUp(n, id)) {
        yield { cols, found: raise(found, id), deck: rest, at: i, move: { card: id, to: 'foundation' } };
      }
      for (let j = 0; j < 7; j++) {
        if (j === empty ? rank(id) === 12 : tops[j] !== undefined && stacks(id, tops[j])) {
          yield { cols: withCol(cols, j, { down: cols[j].down, up: [...cols[j].up, id] }),
            found, deck: rest, at: i, move: { card: id, to: j } };
        }
      }
    }
  }

  function promise(n) {
    let score = 0;
    for (const f of n.found) score += f * 4;
    score -= (Math.max(...n.found) - Math.min(...n.found)) * 1.5;
    for (const { down, up } of n.cols) {
      score -= down.length * 6;
      if (!up.length) score += 3;
      // A buried card with a lower card of its suit beneath it is a knot to untie.
      for (let i = 0; i < down.length; i++) {
        for (let j = i + 1; j < down.length; j++) {
          if (suit(down[i]) === suit(down[j]) && rank(down[i]) < rank(down[j])) score -= 1;
        }
      }
    }
    return score - n.deck.length * 1.5;
  }

  /** Max-heap on node.score. */
  function push(heap, node) {
    let i = heap.push(node) - 1;
    while (i) {
      const parent = (i - 1) >> 1;
      if (heap[parent].score >= node.score) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = node;
  }
  function pop(heap) {
    const best = heap[0], last = heap.pop();
    if (!heap.length) return best;
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && heap[child + 1].score > heap[child].score) child++;
      if (heap[child].score <= last.score) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = last;
    return best;
  }

  /** The winning moves as [{ card, to }], where to is a column number or 'foundation'; or null. */
  function solve(state, limit = 3000) {
    const start = fromGame(state);
    start.score = 0;
    const heap = [start];
    const seen = new Set([keyOf(start)]);
    for (let nodes = 0; heap.length && nodes < limit; nodes++) {
      const node = pop(heap);
      if (node.found.every((f) => f === 13)) {
        const moves = [];
        for (let n = node; n.move; n = n.parent) moves.unshift(n.move);
        return moves;
      }
      for (const next of successors(node, state.drawCount)) {
        const key = keyOf(next);
        if (seen.has(key)) continue;
        seen.add(key);
        next.parent = node;
        next.score = promise(next);
        push(heap, next);
      }
    }
    return null;
  }

  /** Deals until a deal turns out to be winnable. */
  function winnableGame(random = Math.random) {
    for (;;) {
      const state = K.newGame(3, random);
      if (solve(state)) return state;
    }
  }

  /**
   * One attempt at a winnable reshuffle, or null. Early attempts shuffle just the stock and waste;
   * later ones also mix in the face-down tableau cards, for games that are stuck there.
   */
  function winnableReshuffle(state, attempt, random = Math.random) {
    const next = K.reshuffle(state, attempt >= 10, random);
    return next && solve(next) ? next : null;
  }

  return { solve, winnableGame, winnableReshuffle };
})();

if (typeof module !== 'undefined') module.exports = Solver;
