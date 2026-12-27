/* Klondike rules. No DOM in here, so it can be tested in Node.
 *
 * A card is { id, up }: id 0-51, up = face up. Suits run spades, hearts, clubs, diamonds.
 * Piles: stock, waste, f0-f3 (foundations), t0-t6 (tableau). The last card in a pile is on top.
 */
const Klondike = (() => {
  const FOUNDATIONS = ['f0', 'f1', 'f2', 'f3'];
  const TABLEAU = ['t0', 't1', 't2', 't3', 't4', 't5', 't6'];
  const PILES = ['stock', 'waste', ...FOUNDATIONS, ...TABLEAU];

  const suitOf = (card) => Math.floor(card.id / 13);
  const rankOf = (card) => (card.id % 13) + 1; // ace 1, king 13
  const isRed = (card) => suitOf(card) % 2 === 1;
  const top = (pile) => pile[pile.length - 1];

  /** A shuffled copy of the cards, all face down. */
  function shuffled(cards, random) {
    const result = cards.map(({ id }) => ({ id, up: false }));
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /** drawCount is how many cards each turn of the stock takes: 3, or 1 in older saved games. */
  function newGame(drawCount = 3, random = Math.random) {
    const deck = shuffled(Array.from({ length: 52 }, (_, id) => ({ id })), random);
    const piles = Object.fromEntries(PILES.map((name) => [name, []]));
    TABLEAU.forEach((name, i) => {
      piles[name] = deck.splice(0, i + 1);
      top(piles[name]).up = true;
    });
    piles.stock = deck;
    return { piles, drawCount, moves: 0, reshuffled: false };
  }

  const stacksOnTableau = (card, onto) =>
    isRed(card) !== isRed(onto) && rankOf(card) === rankOf(onto) - 1;

  /** Can the card at `index`, with everything on top of it, be picked up? */
  function canPickUp(state, from, index) {
    const pile = state.piles[from];
    const card = pile[index];
    if (!card || !card.up || from === 'stock') return false;
    if (!TABLEAU.includes(from)) return index === pile.length - 1;
    for (let i = index + 1; i < pile.length; i++) {
      if (!stacksOnTableau(pile[i], pile[i - 1])) return false;
    }
    return true;
  }

  function canMove(state, from, index, to) {
    if (from === to || !canPickUp(state, from, index)) return false;
    const card = state.piles[from][index];
    const target = top(state.piles[to]);
    if (FOUNDATIONS.includes(to)) {
      if (index !== state.piles[from].length - 1) return false;
      return target
        ? suitOf(target) === suitOf(card) && rankOf(card) === rankOf(target) + 1
        : rankOf(card) === 1;
    }
    if (TABLEAU.includes(to)) {
      return target ? target.up && stacksOnTableau(card, target) : rankOf(card) === 13;
    }
    return false;
  }

  /** Moves the cards, turning over any card this exposes. Returns false if illegal. */
  function move(state, from, index, to) {
    if (!canMove(state, from, index, to)) return false;
    state.piles[to].push(...state.piles[from].splice(index));
    const exposed = top(state.piles[from]);
    if (exposed && TABLEAU.includes(from)) exposed.up = true;
    state.moves++;
    return true;
  }

  /** Turns cards from the stock, or turns the waste back over once the stock is empty. */
  function draw(state) {
    const { stock, waste } = state.piles;
    if (!stock.length && !waste.length) return false;
    if (stock.length) {
      for (let i = 0; i < state.drawCount && stock.length; i++) {
        waste.push({ ...stock.pop(), up: true });
      }
    } else {
      while (waste.length) stock.push({ ...waste.pop(), up: false });
    }
    state.moves++;
    return true;
  }

  const canReshuffle = (state) =>
    !state.reshuffled && state.piles.stock.length + state.piles.waste.length > 1;

  /**
   * A copy of the game with stock and waste shuffled together into a new stock. With withHidden,
   * the face-down tableau cards are shuffled in as well. Allowed once per game.
   */
  function reshuffle(state, withHidden = false, random = Math.random) {
    if (!canReshuffle(state)) return null;
    const { stock, waste } = state.piles;
    const hidden = withHidden ? TABLEAU.flatMap((name) => state.piles[name].filter((c) => !c.up)) : [];
    const pool = shuffled([...stock, ...waste, ...hidden], random);
    const piles = Object.fromEntries(PILES.map((name) => [
      name,
      state.piles[name].map((card) => (withHidden && !card.up && name !== 'stock' ? pool.pop() : { ...card })),
    ]));
    piles.stock = pool;
    piles.waste = [];
    return { ...state, piles, moves: state.moves + 1, reshuffled: true };
  }

  const cardsHome = (state) => FOUNDATIONS.reduce((sum, name) => sum + state.piles[name].length, 0);

  /** The foundation that would take this card, or undefined. */
  const foundationFor = (state, from, index) =>
    FOUNDATIONS.find((to) => canMove(state, from, index, to));

  const isWon = (state) => FOUNDATIONS.every((name) => state.piles[name].length === 13);

  /** True once nothing is hidden, so the rest is only carrying cards up. */
  const canFinish = (state) =>
    !isWon(state) &&
    !state.piles.stock.length &&
    !state.piles.waste.length &&
    TABLEAU.every((name) => state.piles[name].every((card) => card.up));

  /** Plays one tableau card to a foundation. Returns false if there is none to play. */
  function finishStep(state) {
    for (const from of TABLEAU) {
      const index = state.piles[from].length - 1;
      const to = foundationFor(state, from, index);
      if (to) return move(state, from, index, to);
    }
    return false;
  }

  const serialize = (state) => ({
    drawCount: state.drawCount,
    moves: state.moves,
    reshuffled: state.reshuffled,
    piles: Object.fromEntries(
      PILES.map((name) => [name, state.piles[name].map((c) => c.id * 2 + (c.up ? 1 : 0))])
    ),
  });

  /** Rebuilds a state from serialize(), or returns null if the data isn't a full deck. */
  function deserialize(data) {
    try {
      const piles = Object.fromEntries(
        PILES.map((name) => [
          name,
          data.piles[name].map((n) => ({ id: Math.floor(n / 2), up: n % 2 === 1 })),
        ])
      );
      const ids = Object.values(piles).flat().map((c) => c.id);
      const complete =
        ids.length === 52 && new Set(ids).size === 52 &&
        ids.every((id) => Number.isInteger(id) && id >= 0 && id < 52);
      if (!complete) return null;
      return { piles, drawCount: data.drawCount === 3 ? 3 : 1, moves: Number(data.moves) || 0,
        reshuffled: data.reshuffled === true };
    } catch {
      return null;
    }
  }

  return {
    FOUNDATIONS, TABLEAU, PILES, suitOf, rankOf, isRed, newGame, canPickUp, canMove, move,
    draw, foundationFor, isWon, canFinish, finishStep, serialize, deserialize,
    canReshuffle, reshuffle, cardsHome,
  };
})();

if (typeof module !== 'undefined') module.exports = Klondike;
