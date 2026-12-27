/* The table: draws the state held by Klondike and turns input into moves. */
{
  const K = Klondike;
  const SAVE_KEY = 'solitaire-game';
  const TRIVIA_KEY = 'solitaire-trivia-seen';
  const playerName = typeof PLAYER_NAME === 'undefined' ? '' : PLAYER_NAME; // from portraits.js
  const DOUBLE_CLICK_MS = 400;
  const DRAG_THRESHOLD = 5;
  const $ = (id) => document.getElementById(id);
  const board = $('board');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let state;
  let history = [];
  let seconds = 0;
  let selected = null; // { pile, index }
  let drag = null;
  let lastClick = { id: -1, at: 0 };
  let layout;
  let finishing = false;
  let stopCascade = null;
  let cheered = 0; // how many fives of cards sent home have been celebrated

  /* ---------- Elements ---------- */

  const cards = Array.from({ length: 52 }, (_, id) => {
    const el = document.createElement('div');
    const suit = K.suitOf({ id }), rank = K.rankOf({ id });
    el.className = 'card';
    el.dataset.id = id;
    el.setAttribute('role', 'button');
    el.innerHTML =
      `<div class="inner"><div class="front">${CardArt.face(suit, rank)}${CardArt.face(suit, rank, true)}</div>` +
      '<div class="back"></div></div>';
    return el;
  });

  const pileLabel = (name) =>
    name === 'stock' ? 'stock' : name === 'waste' ? 'waste'
      : `${name[0] === 'f' ? 'foundation' : 'column'} ${Number(name[1]) + 1}`;

  const slots = Object.fromEntries(K.PILES.map((name) => {
    const el = document.createElement('div');
    el.className = 'slot';
    el.dataset.pile = name;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', name === 'stock' ? 'Turn the waste over' : `Empty ${pileLabel(name)}`);
    if (name[0] === 'f') el.textContent = 'A';
    if (name === 'stock') {
      el.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/></svg>';
    }
    return [name, el];
  }));
  board.append(...Object.values(slots), ...cards);

  /* ---------- Layout ---------- */

  function measure() {
    const { clientWidth: width, clientHeight: height } = board;
    const pad = width < 600 ? 6 : 20;
    const gapRatio = width < 600 ? 0.09 : 0.18;
    const w = Math.floor(Math.min(
      (width - pad * 2) / (7 + 6 * gapRatio),
      (height - pad * 2) / (3.8 * CardArt.RATIO),
      150
    ));
    const h = Math.round(w * CardArt.RATIO);
    const step = w * (1 + gapRatio);
    const left = (width - (step * 6 + w)) / 2;
    const top = Math.max(pad, 10);
    layout = { w, h, step, left, top, tableauTop: top + h * 1.16, bottom: height - pad, compact: w < 85 };
    board.style.setProperty('--w', `${w}px`);
    board.style.setProperty('--h', `${h}px`);
    board.classList.toggle('compact', layout.compact);
  }

  function pileOrigin(name) {
    const { left, top, step, tableauTop } = layout;
    const column = { stock: 0, waste: 1 }[name] ?? Number(name[1]) + (name[0] === 'f' ? 3 : 0);
    return { x: left + column * step, y: name[0] === 't' ? tableauTop : top };
  }

  /** Where each card of a pile sits. Long columns are squeezed to stay on the table. */
  function positions(name) {
    const pile = state.piles[name];
    const { x, y } = pileOrigin(name);
    const { h, bottom, compact } = layout; // compact cards have a larger index to keep in view
    if (name[0] !== 't') return pile.map(() => ({ x, y }));
    const offsets = pile.map((_, i) => (i === 0 ? 0 : pile[i - 1].up ? h * (compact ? 0.32 : 0.25) : h * 0.1));
    const total = offsets.reduce((a, b) => a + b, 0);
    const squeeze = total ? Math.min(1, (bottom - y - h) / total) : 1;
    let offset = 0;
    return offsets.map((o) => ({ x, y: y + (offset += o * squeeze) }));
  }

  const place = (el, { x, y }) => { el.style.transform = `translate(${x}px, ${y}px)`; };

  function render() {
    for (const name of K.PILES) {
      const pile = state.piles[name];
      place(slots[name], pileOrigin(name));
      slots[name].tabIndex = pile.length ? -1 : 0;
      const spots = positions(name);
      pile.forEach((card, i) => {
        const el = cards[card.id];
        const isTop = i === pile.length - 1;
        const playable = K.canPickUp(state, name, i);
        const chosen = selected?.pile === name && i >= selected.index;
        // A card changing pile travels above the rest until it lands.
        if (el.dataset.pile && el.dataset.pile !== name) {
          el.classList.add('moving');
          clearTimeout(el.landing);
          el.landing = setTimeout(() => {
            el.classList.remove('moving');
            el.style.zIndex = el.dataset.z;
          }, 240);
        }
        el.dataset.pile = name;
        el.dataset.index = i;
        el.dataset.z = i + 1;
        el.style.zIndex = i + 1 + (el.classList.contains('moving') ? 1000 : 0);
        el.classList.toggle('up', card.up);
        el.classList.toggle('playable', playable);
        el.classList.toggle('in-stock', name === 'stock');
        el.classList.toggle('buried', name[0] !== 't' && i < pile.length - 3);
        el.classList.toggle('selected', chosen);
        el.tabIndex = playable || (name === 'stock' && isTop) ? 0 : -1;
        el.setAttribute('aria-pressed', chosen);
        el.setAttribute('aria-label',
          name === 'stock' ? 'Stock, turn cards'
            : `${card.up ? CardArt.name(K.suitOf(card), K.rankOf(card)) : 'Face-down card'}, ${pileLabel(name)}`);
        place(el, spots[i]);
      });
    }
    $('moves').textContent = state.moves;
    $('undo').disabled = !history.length || finishing || K.isWon(state);
    $('reshuffle').disabled = locked() || !K.canReshuffle(state);
    $('reshuffle').title = state.reshuffled ? 'Already used in this game' : '';
    $('finish').hidden = finishing || !K.canFinish(state);
    showTime();
  }

  const dialogOpen = () => document.querySelector('dialog[open]') !== null;

  /* ---------- Clock and saving ---------- */

  function showTime() {
    $('time').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  setInterval(() => {
    if (document.hidden || dialogOpen() || !state.moves || K.isWon(state)) return;
    seconds++;
    showTime();
  }, 1000);

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...K.serialize(state), seconds }));
    } catch { /* storage unavailable: the game still plays */ }
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY));
      const saved = K.deserialize(data);
      if (!saved || K.isWon(saved)) return false;
      state = saved;
      cheered = fives();
      seconds = Math.max(0, Math.floor(Number(data.seconds) || 0));
      return true;
    } catch {
      return false;
    }
  }
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  /* ---------- Playing ---------- */

  /** Runs a rule function; if it changed the game, records undo and redraws. */
  function play(action) {
    const before = K.serialize(state);
    const changed = action();
    selected = null;
    if (changed) {
      history.push(before);
      save();
    }
    render();
    if (changed && K.isWon(state)) win();
    else if (changed) celebrate();
    return changed;
  }

  /* Every fifth card sent home earns some trivia. Undoing and replaying doesn't earn it twice. */
  const fives = () => Math.floor(K.cardsHome(state) / 5);

  function celebrate() {
    if (fives() <= cheered) return;
    cheered = fives();
    const show = () => {
      if (locked() || !cheered) return; // finished, or a new game was dealt
      if (drag || dialogOpen()) return void setTimeout(show, 300);
      $('cheer-title').textContent = `Good job${playerName ? ` ${playerName}` : ''}!`;
      $('trivia').textContent = nextTrivia();
      $('cheer').showModal();
    };
    setTimeout(show, 400);
  }

  /** A random fact, going through all of them before any comes back. */
  function nextTrivia() {
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem(TRIVIA_KEY)) || []; } catch { /* start over */ }
    let fresh = TRIVIA.filter((fact) => !seen.includes(fact));
    if (!fresh.length) [seen, fresh] = [[], TRIVIA];
    const fact = fresh[Math.floor(Math.random() * fresh.length)];
    try { localStorage.setItem(TRIVIA_KEY, JSON.stringify([...seen, fact])); } catch { /* fine */ }
    return fact;
  }

  const locked = () => finishing || K.isWon(state);
  const drawCards = () => play(() => K.draw(state));
  const moveTo = (from, to) => play(() => K.move(state, from.pile, from.index, to));

  function undo() {
    if (!history.length || locked()) return;
    state = K.deserialize(history.pop());
    selected = null;
    save();
    render();
  }

  function finish() {
    finishing = true;
    history = [];
    const step = () => {
      const moved = K.finishStep(state);
      if (K.isWon(state)) finishing = false;
      save();
      render();
      if (K.isWon(state)) win();
      else if (moved) setTimeout(step, 90);
      else finishing = false;
    };
    step();
  }

  function deal() {
    stopCascade?.();
    state = Solver.winnableGame();
    history = [];
    cheered = 0;
    seconds = 0;
    selected = null;
    finishing = false;
    save();
    // Start the whole deck on the stock, then deal it out a card at a time.
    for (const el of cards) {
      el.style.visibility = '';
      el.style.transition = 'none';
      el.classList.remove('up');
      delete el.dataset.pile;
      place(el, pileOrigin('stock'));
    }
    board.offsetWidth; // commit the starting position before animating from it
    for (const el of cards) el.style.transition = '';
    if (!calm.matches) {
      let order = 0;
      for (let row = 0; row < 7; row++) {
        for (let col = row; col < 7; col++) {
          const el = cards[state.piles[`t${col}`][row].id];
          el.style.transitionDelay = `${order++ * 25}ms`;
          setTimeout(() => { el.style.transitionDelay = ''; }, order * 25 + 250);
        }
      }
    }
    render();
  }

  /** Click, tap or Enter on a pile: draw, select, or move the selection here. */
  function activate(pile, index) {
    if (locked()) return;
    if (pile === 'stock') return drawCards();

    const id = state.piles[pile][index]?.id;
    const now = performance.now();
    const isDouble = id !== undefined && lastClick.id === id && now - lastClick.at < DOUBLE_CLICK_MS;
    lastClick = { id: isDouble ? -1 : id, at: now };

    if (isDouble) {
      const to = K.foundationFor(state, pile, index);
      if (to) return moveTo({ pile, index }, to);
    }
    if (selected && K.canMove(state, selected.pile, selected.index, pile)) return moveTo(selected, pile);
    const same = selected?.pile === pile && selected.index === index;
    selected = !same && K.canPickUp(state, pile, index) ? { pile, index } : null;
    render();
  }

  /* ---------- Mouse and touch ---------- */

  function targetOf(event) {
    const el = event.target.closest('.card, .slot');
    return el && { pile: el.dataset.pile, index: el.classList.contains('card') ? Number(el.dataset.index) : -1 };
  }

  board.addEventListener('pointerdown', (event) => {
    if (event.button || drag || locked()) return;
    const target = targetOf(event);
    if (!target) {
      selected = null;
      return render();
    }
    drag = { ...target, pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false };
    try { board.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
  });

  board.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD || !K.canPickUp(state, drag.pile, drag.index)) return;
      drag.active = true;
      selected = null;
      render();
      drag.spots = positions(drag.pile).slice(drag.index);
      drag.els = state.piles[drag.pile].slice(drag.index).map((card) => cards[card.id]);
      drag.els.forEach((el, i) => {
        el.classList.add('dragging');
        el.style.zIndex = 2000 + i;
      });
    }
    drag.dx = dx;
    drag.dy = dy;
    drag.els.forEach((el, i) => place(el, { x: drag.spots[i].x + dx, y: drag.spots[i].y + dy }));
  });

  /** The legal pile that the dragged card overlaps most. */
  function dropTarget() {
    const { w, h } = layout;
    const x = drag.spots[0].x + drag.dx, y = drag.spots[0].y + drag.dy;
    let best = null, bestArea = 0;
    for (const name of [...K.FOUNDATIONS, ...K.TABLEAU]) {
      if (!K.canMove(state, drag.pile, drag.index, name)) continue;
      const origin = pileOrigin(name);
      const last = positions(name).pop() ?? origin;
      const area =
        Math.max(0, w - Math.abs(x - origin.x)) *
        Math.max(0, Math.min(y + h, last.y + h) - Math.max(y, origin.y));
      if (area > bestArea) [best, bestArea] = [name, area];
    }
    return best;
  }

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const ended = drag;
    const cancelled = event.type !== 'pointerup';
    const to = !cancelled && ended.active ? dropTarget() : null;
    drag = null;
    if (ended.active) {
      ended.els.forEach((el) => {
        el.classList.remove('dragging');
        el.dataset.pile = 'dragged'; // so render() keeps it on top while it settles
      });
      if (to) moveTo(ended, to);
      else render();
    } else if (!cancelled && Math.hypot(event.clientX - ended.x, event.clientY - ended.y) < 12) {
      activate(ended.pile, ended.index);
    }
  }
  board.addEventListener('pointerup', endDrag);
  board.addEventListener('pointercancel', endDrag);

  /* ---------- Keyboard ---------- */

  const ROWS = [['stock', 'waste', null, ...K.FOUNDATIONS], K.TABLEAU];

  function focusPile(name, index = state.piles[name].length - 1) {
    const card = state.piles[name][index];
    (card ? cards[card.id] : slots[name]).focus();
  }

  function moveFocus(pile, index, key) {
    const row = pile[0] === 't' ? 1 : 0;
    const col = ROWS[row].indexOf(pile);
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const step = key === 'ArrowLeft' ? -1 : 1;
      let next = col + step;
      if (ROWS[row][next] === null) next += step;
      if (ROWS[row][next]) focusPile(ROWS[row][next]);
    } else if (key === 'ArrowUp') {
      if (row === 0) return;
      if (K.canPickUp(state, pile, index - 1)) focusPile(pile, index - 1);
      else focusPile(ROWS[0][col] ?? 'waste');
    } else if (row === 0) {
      focusPile(ROWS[1][col]);
    } else if (index < state.piles[pile].length - 1) {
      focusPile(pile, index + 1);
    }
  }

  document.addEventListener('keydown', (event) => {
    if (dialogOpen() || drag) return;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      return undo();
    }
    if (event.key === 'Escape' && selected) {
      selected = null;
      return render();
    }
    const target = event.target.closest?.('#board') && targetOf(event);
    if (!target) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (event.repeat) return;
      const before = state.moves;
      activate(target.pile, target.index);
      if (state.moves !== before && !K.isWon(state)) focusPile(target.pile);
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      moveFocus(target.pile, target.index, event.key);
    }
  });

  /* ---------- Winning ---------- */

  function win() {
    const done = () => openDialog(true);
    if (calm.matches) return done();
    setTimeout(() => { if (K.isWon(state)) cascade(done); }, 350);
  }

  /** The bouncing cards. Click or press a key to skip. */
  async function cascade(done) {
    const { w, h, compact } = layout;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const canvas = document.createElement('canvas');
    canvas.id = 'cascade';
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    document.body.append(canvas);

    let running = true;
    const stop = () => {
      if (!running) return false;
      running = false;
      stopCascade = null;
      canvas.remove();
      removeEventListener('keydown', skip);
      return true;
    };
    const skip = () => { if (stop()) done(); };
    stopCascade = stop;
    canvas.addEventListener('pointerup', skip);
    addEventListener('keydown', skip);

    // Kings first, one from each foundation in turn.
    const offset = board.getBoundingClientRect();
    const queue = [];
    for (let i = 12; i >= 0; i--) {
      for (const name of K.FOUNDATIONS) {
        const { x, y } = pileOrigin(name);
        queue.push({ card: state.piles[name][i], x: x + offset.left, y: y + offset.top });
      }
    }
    await Promise.all(queue.map(async (item) => {
      const image = new Image();
      image.src = 'data:image/svg+xml,' +
        encodeURIComponent(CardArt.face(K.suitOf(item.card), K.rankOf(item.card), compact));
      await image.decode().catch(() => {});
      item.bitmap = document.createElement('canvas');
      item.bitmap.width = w * scale;
      item.bitmap.height = h * scale;
      const paint = () => item.bitmap.getContext('2d').drawImage(image, 0, 0, w * scale, h * scale);
      paint();
      // Safari can skip photos inside an SVG the first time it is drawn.
      if (image.src.includes('data%3Aimage')) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        paint();
      }
      item.vx = (Math.random() < 0.7 ? -1 : 1) * (2 + Math.random() * 5);
      item.vy = -Math.random() * 6;
    }));

    const TICK = 1000 / 60;
    let flying = [], tick = 0, last = performance.now(), behind = 0;
    const frame = (now) => {
      if (!running) return;
      behind = Math.min(behind + now - last, 100);
      last = now;
      for (; behind >= TICK; behind -= TICK) {
        if (tick++ % 14 === 0 && queue.length) {
          const item = queue.shift();
          cards[item.card.id].style.visibility = 'hidden';
          flying.push(item);
        }
        for (const c of flying) {
          c.vy += 0.6;
          c.x += c.vx;
          c.y += c.vy;
          if (c.y + h > innerHeight) {
            c.y = innerHeight - h;
            c.vy *= -0.82;
          }
          ctx.drawImage(c.bitmap, c.x, c.y, w, h);
        }
        flying = flying.filter((c) => c.x > -w && c.x < innerWidth);
      }
      if (queue.length || flying.length) requestAnimationFrame(frame);
      else skip();
    };
    requestAnimationFrame(frame);
  }

  /* ---------- Buttons and dialog ---------- */

  function openDialog(won) {
    const dialog = $('dialog');
    if (dialog.open) return;
    $('dialog-title').textContent = won ? 'You won!' : 'New game';
    $('dialog-text').textContent = won
      ? `Finished in ${$('time').textContent} with ${state.moves} moves. Play again?`
      : state.moves ? 'This ends the game you are playing.' : 'Shuffle and deal again?';
    $('dialog-close').textContent = won ? 'Close' : 'Keep playing';
    dialog.returnValue = '';
    dialog.showModal();
  }

  $('dialog').addEventListener('close', () => {
    if ($('dialog').returnValue === 'deal') deal();
  });
  $('new').addEventListener('click', () => {
    if (finishing) return;
    stopCascade?.();
    openDialog(false);
  });
  /** Shows the joker with a question. Resolves to true if the answer is yes. */
  function askJoker({ title, text, yes, no, warning = false }) {
    const dialog = $('joker');
    $('joker-card').innerHTML ||= CardArt.joker();
    $('joker-title').textContent = title;
    $('joker-text').textContent = text;
    $('joker-yes').textContent = yes;
    $('joker-yes').hidden = !yes;
    $('joker-no').textContent = no;
    dialog.classList.toggle('warning', warning);
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
    });
  }

  $('reshuffle').addEventListener('click', async () => {
    if (locked() || !K.canReshuffle(state)) return;
    const sure = await askJoker({
      title: 'Reshuffle the deck?',
      text: 'Warning: you can only do this once per game, and it cannot be undone.',
      yes: 'Yes, reshuffle', no: 'Cancel', warning: true,
    });
    if (!sure) return;
    const paid = await askJoker({
      title: 'There is a price to pay',
      text: 'The Joker does not work for free. To reshuffle, you must kiss your husband.',
      yes: 'Kiss paid, reshuffle!', no: 'Never mind',
    });
    if (!paid) return;

    let next = null;
    for (let attempt = 0; attempt < 40 && !next; attempt++) next = Solver.winnableReshuffle(state, attempt);
    if (!next) {
      await askJoker({
        title: 'Even the Joker is stuck',
        text: 'No winning order turned up from here, so your reshuffle has not been used. Undo a few moves and try again, or deal a new game. You can keep the kiss.',
        no: 'Back to the game',
      });
      return;
    }
    state = next;
    history = [];
    selected = null;
    save();
    render();
  });

  $('undo').addEventListener('click', undo);
  $('finish').addEventListener('click', finish);

  new ResizeObserver(() => {
    measure();
    if (!drag?.active) render();
  }).observe(board);

  measure();
  if (load()) render();
  else deal();
}
