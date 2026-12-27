/* Draws the playing cards as standalone SVG strings. */
const CardArt = (() => {
  const W = 250, H = 350;
  const RED = '#c4182b', BLACK = '#17171a', BLUE = '#21408f', GOLD = '#f0b429', SKIN = '#fbe6cf', WHITE_BAND = '#fffdf6';
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RANK_NAMES = ['', 'Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'];
  const SUIT_NAMES = ['spades', 'hearts', 'clubs', 'diamonds'];

  // Each suit is drawn in a box from -50 to 50.
  const SUITS = [
    '<path d="M0-48C15-26 46-8 46 16C46 32 34 40 23 40C13 40 6 35 3 27C4 38 8 46 16 50H-16C-8 46-4 38-3 27C-6 35-13 40-23 40C-34 40-46 32-46 16C-46-8-15-26 0-48Z"/>',
    '<path d="M0 46C-15 25-48 5-48-18C-48-36-36-45-24-45C-12-45-3-37 0-26C3-37 12-45 24-45C36-45 48-36 48-18C48 5 15 25 0 46Z"/>',
    '<circle cy="-25" r="23"/><circle cx="-25" cy="11" r="23"/><circle cx="25" cy="11" r="23"/><path d="M-9-12H9L14 6L4 14C4 32 8 44 17 50H-17C-8 44-4 32-4 14L-14 6Z"/>',
    '<path d="M0-50C10-31 24-13 39 0C24 13 10 31 0 50C-10 31-24 13-39 0C-24-13-10-31 0-50Z"/>',
  ];

  // Optional photo heads by rank, each 480 x 560 with the eyes at y 235 and the chin at y 400.
  const portraits = typeof PORTRAITS === 'undefined' ? {} : PORTRAITS;

  const pip = (suit, x, y, size, flip) =>
    `<g transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${size / 100})">${SUITS[suit]}</g>`;

  const [L, M, R] = [84, 125, 166];
  const corners = [[L, 62], [R, 62], [L, 288], [R, 288]];
  const sides = [...corners, [L, 175], [R, 175]];
  const rows4 = [...corners, [L, 137], [R, 137], [L, 213], [R, 213]];
  const PIPS = {
    2: [[M, 62], [M, 288]],
    3: [[M, 62], [M, 175], [M, 288]],
    4: corners,
    5: [...corners, [M, 175]],
    6: sides,
    7: [...sides, [M, 118]],
    8: [...sides, [M, 118], [M, 232]],
    9: [...rows4, [M, 175]],
    10: [...rows4, [M, 99], [M, 251]],
  };

  /** Half of a court card, from the waist (y 175) up. The other half is this one rotated. */
  function courtHalf(suit, rank) {
    const [robe, trim] = suit % 2 ? [RED, BLUE] : [BLUE, RED];
    const hair = suit % 2 ? '#d99a2b' : '#4a2f1d';
    const buttons = [131, 147].map((y) => `<circle cx="125" cy="${y}" r="3.5" fill="${GOLD}"/>`).join('');
    const body =
      `<path fill="${robe}" d="M50 176V152C62 128 96 120 125 120S188 128 200 152V176Z"/>` +
      `<path fill="${GOLD}" d="M74 176L88 126L102 122L96 176ZM176 176L162 126L148 122L154 176Z"/>` +
      `<path fill="${trim}" d="M104 122H146L140 176H110Z"/>${buttons}` +
      `<path fill="#fff" d="M98 122C104 108 146 108 152 122C143 132 134 126 125 133C116 126 107 132 98 122Z"/>`;
    const face =
      `<path fill="${SKIN}" d="M105 72H145V92C145 108 135 116 125 116S105 108 105 92Z"/>` +
      `<g fill="none" stroke-width="2"><path d="M110 82Q115 78 120 82M130 82Q135 78 140 82M125 86L122 97H127"/>` +
      `<path stroke="${RED}" stroke-width="3" d="M120 104Q125 107 130 104"/></g>` +
      `<g stroke="none" fill="${BLACK}"><circle cx="115" cy="86" r="2.3"/><circle cx="135" cy="86" r="2.3"/></g>`;

    if (rank === 13) {
      return (
        `<path fill="#dfe5ee" d="M176 152V58L181 46L186 58V152Z"/><path fill="${GOLD}" d="M166 138H196V146H166Z"/>` + body +
        `<path fill="${hair}" d="M106 70C92 72 90 100 97 112C102 112 106 106 107 98ZM144 70C158 72 160 100 153 112C148 112 144 106 143 98Z"/>` + face +
        `<path fill="${hair}" d="M105 92C109 98 115 100 125 99S141 98 145 92C147 112 138 126 125 134C112 126 103 112 105 92ZM118 104Q125 109 132 104Q125 101 118 104Z" fill-rule="evenodd"/>` +
        `<path fill="${GOLD}" d="M101 74L95 44L111 57L125 38L139 57L155 44L149 74Z"/><path fill="${trim}" d="M101 66H149V74H101Z"/>` +
        `<circle cx="95" cy="43" r="4" fill="${RED}"/><circle cx="125" cy="38" r="4" fill="${RED}"/><circle cx="155" cy="43" r="4" fill="${RED}"/>`
      );
    }
    if (rank === 12) {
      const petals = [0, 72, 144, 216, 288]
        .map((a) => `<circle cx="180" cy="87" r="8" fill="${RED}" transform="rotate(${a} 180 97)"/>`).join('');
      return (
        `<path fill="none" stroke="#2c7a3f" stroke-width="4" d="M180 100Q184 126 174 150"/>${petals}<circle cx="180" cy="97" r="6" fill="${GOLD}"/>` +
        `<path fill="${hair}" d="M125 56C92 56 92 88 91 104C90 118 84 126 88 134H162C166 126 160 118 159 104C158 88 158 56 125 56Z"/>` + body + face +
        `<path fill="${hair}" d="M104 88C104 74 112 70 125 68C138 70 146 74 146 88C152 74 146 60 125 60S98 74 104 88Z"/>` +
        `<path fill="${GOLD}" d="M103 66L99 48L112 55L125 43L138 55L151 48L147 66Q125 58 103 66Z"/>` +
        `<g fill="#fff"><circle cx="99" cy="47" r="4"/><circle cx="125" cy="42" r="4"/><circle cx="151" cy="47" r="4"/></g>`
      );
    }
    return (
      `<path fill="${GOLD}" d="M178 60H184V154H178Z"/><path fill="#dfe5ee" d="M181 38L190 62H172ZM184 66C196 66 198 84 194 92C190 86 186 84 184 84Z"/>` + body +
      `<path fill="${hair}" d="M104 68C92 76 92 100 98 110Q106 114 109 106L107 72ZM146 68C158 76 158 100 152 110Q144 114 141 106L143 72Z"/>` + face +
      `<path fill="${robe}" d="M98 70C96 50 116 46 128 47C146 48 155 58 152 70Z"/><path fill="${GOLD}" d="M97 66H153V74H97Z"/>` +
      `<path fill="#fff" d="M146 62C142 46 128 38 112 40C122 44 128 54 146 62Z"/>`
    );
  }

  /** A photo head in a drawn costume. Fills x -80 to 560, y -40 to 640; the neckline is at y 420. */
  function bust(suit, rank) {
    const [robe, trim] = suit % 2 ? [RED, BLUE] : [BLUE, RED];
    const STEEL = '#dfe5ee', WHITE = '#fffdf6';
    const dots = (points, r, fill) =>
      points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');
    const gown =
      `<path fill="${robe}" d="M-80 640V510C-40 440 50 415 120 385C150 436 195 450 240 450S330 436 360 385C430 415 520 440 560 510V640Z"/>` +
      `<path fill="${GOLD}" d="M150 640L120 440H360L330 640Z"/><path fill="${trim}" d="M180 640L150 446H330L300 640Z"/>`;
    let behind, front;

    if (rank === 13) {
      const ermine = [[75, 432], [118, 418], [108, 468], [160, 452], [165, 500], [215, 470], [240, 512],
        [265, 470], [315, 500], [320, 452], [372, 468], [362, 418], [405, 432]]
        .map(([x, y]) => `<path stroke="none" fill="${BLACK}" d="M${x} ${y}q7 12 3 22q-3-6-3-6q0 0-3 6q-4-10 3-22Z"/>`).join('');
      behind =
        `<path fill="${STEEL}" d="M448 420V95L466 60L484 95V420Z"/><path fill="none" d="M466 95V400"/>` +
        `<path fill="${GOLD}" d="M410 400H522V424H410Z"/>`;
      front = gown +
        `<path fill="${WHITE}" d="M120 368C150 403 195 418 240 418C285 418 325 403 352 368C405 385 440 415 455 450C395 520 310 548 240 548S85 520 25 450C40 415 75 385 120 368Z"/>${ermine}` +
        `<path fill="${RED}" d="M150 92L128 20C160 -18 210 -28 240 -12C270 -28 320 -18 352 20L330 92Z"/>` +
        `<path fill="${GOLD}" d="M134 88L98 -2L172 44L240 -30L308 44L382 -2L346 88Z"/>` +
        `<path fill="${GOLD}" d="M126 90Q240 58 354 90L350 138Q240 104 130 138Z"/>` +
        dots([[98, -4], [240, -30], [382, -4]], 11, RED) +
        dots([[170, 99], [310, 99]], 9, BLUE) + dots([[240, 88]], 12, RED);
    } else if (rank === 12) {
      const lace = Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI * (1.12 - i * 0.1033);
        return [Math.round(240 + 235 * Math.cos(a)), Math.round(372 - 190 * Math.sin(a))];
      });
      const petals = [0, 72, 144, 216, 288]
        .map((a) => `<circle cx="505" cy="222" r="24" fill="${RED}" transform="rotate(${a} 505 250)"/>`).join('');
      behind =
        `<path fill="none" stroke="#2c7a3f" stroke-width="12" d="M505 260Q515 360 470 460"/>${petals}` + dots([[505, 250]], 17, GOLD) +
        dots(lace, 27, WHITE) +
        `<path fill="${WHITE}" d="M20 440C-10 280 90 180 240 180S490 280 460 440Z"/>` +
        `<path fill="none" stroke="${GOLD}" d="M52 440C28 300 110 206 240 206S452 300 428 440"/>`;
      front = gown +
        `<path fill="${GOLD}" d="M70 392C110 405 180 425 240 425S370 405 410 392L420 440C365 470 300 482 240 482S115 470 60 440Z"/>` +
        dots([[95, 425], [143, 440], [192, 451], [288, 451], [337, 440], [385, 425]], 9, WHITE) +
        dots([[240, 455]], 17, RED) + `<path fill="${RED}" d="M240 480C262 512 262 540 240 540S218 512 240 480Z"/>` +
        `<path fill="${GOLD}" d="M152 112L132 26L188 58L214 0L248 40L282 0L312 58L366 26L352 112Q250 58 152 112Z"/>` +
        dots([[132, 24], [214, -2], [282, -2], [366, 24]], 10, WHITE) +
        dots([[248, 64]], 11, RED) + dots([[192, 76], [306, 76]], 8, BLUE);
    } else {
      const pleats = Array.from({ length: 13 }, (_, i) => {
        const t = (i - 6) / 6;
        const x = 236 + t * 175, y = 462 - t * t * 62;
        return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="21" ry="46" fill="${WHITE}" transform="rotate(${(-t * 38).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }).join('');
      behind =
        `<path fill="${GOLD}" d="M448 130H466V480H448Z"/><path fill="${STEEL}" d="M457 20L486 120H428ZM466 145C520 135 540 205 520 245C505 215 485 208 466 208Z"/>`;
      front = gown + dots([[240, 540], [240, 590]], 11, GOLD) + pleats +
        `<path fill="${robe}" d="M92 92C50 20 130 -36 235 -34C345 -34 410 20 352 98Q225 44 92 92Z"/>` +
        `<path fill="${GOLD}" d="M88 84Q225 38 356 90L352 122Q225 74 92 116Z"/>` +
        `<path fill="${WHITE}" d="M330 76C300 10 210 -32 96 -18C70 -14 56 4 62 14C90 6 100 14 110 22C190 22 270 40 330 76Z"/>` +
        `<path fill="none" d="M322 70C270 20 190 -4 92 0"/>` + dots([[330, 84]], 14, RED);
    }
    return (
      `<g stroke="${BLACK}" stroke-width="5" stroke-linejoin="round">${behind}</g>` +
      `<image href="${portraits[rank]}" width="480" height="560"/>` +
      `<g stroke="${BLACK}" stroke-width="5" stroke-linejoin="round">${front}</g>`
    );
  }

  /** Double-ended like the drawn courts, in a slightly larger frame to give the face room. */
  function portraitCourt(suit, rank) {
    const clip = `half-${suit}-${rank}`;
    const half =
      `<g clip-path="url(#${clip})"><g transform="translate(57 37) scale(.283)">${bust(suit, rank)}</g></g>` +
      `<g fill="${suit % 2 ? RED : BLACK}">${pip(suit, 64, 46, 28)}</g>`;
    return (
      `<clipPath id="${clip}"><path d="M46 24H204V175H46Z"/></clipPath>` +
      `<path fill="#fff3d6" d="M46 24H204V326H46Z"/>` +
      `${half}<g transform="rotate(180 125 175)">${half}</g>` +
      `<path stroke="${BLACK}" stroke-width="1.8" fill="${GOLD}" d="M46 171H204V179H46Z"/>` +
      `<path fill="none" stroke="${BLUE}" stroke-width="2" d="M46 24H204V326H46Z"/>`
    );
  }

  /** One large figure below the index, for small cards. */
  function compactPortrait(suit, rank) {
    const clip = `bust-${suit}-${rank}`;
    return (
      `<clipPath id="${clip}"><path d="M2 112H248V334Q248 348 234 348H16Q2 348 2 334Z"/></clipPath>` +
      `<g clip-path="url(#${clip})"><path fill="#fff3d6" d="M0 112H250V350H0Z"/>` +
      `<g transform="translate(18 131) scale(.445)">${bust(suit, rank)}</g></g>`
    );
  }

  function court(suit, rank) {
    if (portraits[rank]) return portraitCourt(suit, rank);
    const half =
      `<g stroke="${BLACK}" stroke-width="1.8" stroke-linejoin="round">${courtHalf(suit, rank)}</g>` +
      `<g fill="${suit % 2 ? RED : BLACK}">${pip(suit, 72, 60, 32)}</g>`;
    return (
      `<rect x="50" y="32" width="150" height="286" fill="#fffaf0"/>` +
      `${half}<g transform="rotate(180 125 175)">${half}</g>` +
      `<path stroke="${BLACK}" stroke-width="1.8" fill="${GOLD}" d="M50 169H200V181H50Z"/>` +
      `<path fill="none" stroke="${BLUE}" stroke-width="2" d="M50 32H200V318H50Z"/>`
    );
  }

  const rankText = (rank, x, y, size) =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle"${rank === 10 ? ` textLength="${size * 0.88}" lengthAdjust="spacingAndGlyphs"` : ''}>${RANKS[rank]}</text>`;

  /** compact = large index and one big symbol, for cards too small to show real pips. */
  function face(suit, rank, compact) {
    let art;
    if (compact) {
      art = (portraits[rank] ? compactPortrait(suit, rank) : pip(suit, 125, 232, 160)) +
        rankText(rank, 66, 98, 108) + pip(suit, 186, 62, 78);
    } else {
      const index = rankText(rank, 26, 46, 44) + pip(suit, 26, 66, 27);
      let middle;
      if (rank === 1) middle = pip(suit, 125, 175, suit === 0 ? 150 : 96);
      else if (rank > 10) middle = court(suit, rank);
      else middle = PIPS[rank].map(([x, y]) => pip(suit, x, y, 46, y > 175)).join('');
      if (rank === 1 && suit === 0) middle += `<g fill="#fff">${pip(0, 125, 180, 54)}</g>`;
      art = `${index}<g transform="rotate(180 125 175)">${index}</g>${middle}`;
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
      `<rect x="1" y="1" width="248" height="348" rx="15" fill="#fffefa" stroke="#a9a59a" stroke-width="2"/>` +
      `<g fill="${suit % 2 ? RED : BLACK}" font-family="Georgia,'Times New Roman',serif" font-weight="700">${art}</g></svg>`
    );
  }

  /** The joker is not dealt; it appears when asking for a reshuffle. Its face is drawn in 480 x 640. */
  function joker() {
    const bell = (x, y) =>
      `<circle cx="${x}" cy="${y}" r="26" fill="${GOLD}"/><path fill="none" d="M${x - 25} ${y + 4}H${x + 25}M${x} ${y + 6}V${y + 24}"/>`;
    const head = portraits.joker
      ? `<image href="${portraits.joker}" width="480" height="640"/>`
      : `<g stroke="${BLACK}" stroke-width="6"><path fill="${SKIN}" d="M60 40H440V400C440 540 340 640 250 640S60 540 60 400Z"/>` +
        `<path fill="none" d="M110 230Q150 190 190 230M310 230Q350 190 390 230M250 250L225 350H265M140 440Q250 560 360 440"/></g>`;
    const collar = (t) => [250 + t * 240, 585 - t * t * 75];
    const ruff = Array.from({ length: 9 }, (_, i) => {
      const [x1, y1] = collar((i - 4.5) / 4.5), [x2, y2] = collar((i - 3.5) / 4.5);
      const t = (i - 4) / 4;
      return `<path fill="${[RED, GOLD, BLUE][i % 3]}" d="M${x1} ${y1}L${250 + t * 300} ${770 - Math.abs(t) * 110}L${x2} ${y2}Z"/>` +
        `<circle cx="${250 + t * 300}" cy="${770 - Math.abs(t) * 110}" r="13" fill="${GOLD}"/>`;
    }).join('') + `<path fill="${WHITE_BAND}" d="M4 500Q250 650 496 500L500 530Q250 690 0 530Z"/>`;
    const label =
      `<g fill="${RED}" font-size="25">${[...'JOKER'].map((c, i) => `<text x="21" y="${36 + i * 24}" text-anchor="middle">${c}</text>`).join('')}</g>`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="The Joker">` +
      `<rect x="1" y="1" width="248" height="348" rx="15" fill="#fffefa" stroke="#a9a59a" stroke-width="2"/>` +
      `<g transform="translate(69 112) scale(.23)">${head}` +
      `<g stroke="${BLACK}" stroke-width="6" stroke-linejoin="round">${ruff}` +
      `<path fill="${BLUE}" d="M40 140C20 -40 -60 -70 -110 60C-150 -140 -20 -260 170 -130L200 -20Z"/>` +
      `<path fill="${RED}" d="M464 140C484 -40 560 -70 590 60C640 -140 520 -260 330 -130L300 -20Z"/>` +
      `<path fill="${GOLD}" d="M120 70C130 -120 190 -210 250 -330C310 -210 370 -120 380 70Q250 -10 120 70Z"/>` +
      `<path fill="${WHITE_BAND}" d="M36 150Q250 -70 468 150L462 96Q250 -120 42 96Z"/>` +
      `${bell(-110, 76)}${bell(590, 76)}${bell(250, -330)}</g></g>` +
      `<g font-family="Georgia,'Times New Roman',serif" font-weight="700">${label}<g transform="rotate(180 125 175)">${label}</g></g></svg>`
    );
  }

  const name = (suit, rank) => `${RANK_NAMES[rank]} of ${SUIT_NAMES[suit]}`;
  return { face, joker, name, RATIO: H / W };
})();
