/* Draws the playing cards as standalone SVG strings. */
const CardArt = (() => {
  const W = 250, H = 350;
  const RED = '#c4182b', BLACK = '#17171a', BLUE = '#21408f', GOLD = '#f0b429', SKIN = '#fbe6cf';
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

  function court(suit, rank) {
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
      art = rankText(rank, 66, 98, 108) + pip(suit, 186, 62, 78) + pip(suit, 125, 232, 160);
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

  const name = (suit, rank) => `${RANK_NAMES[rank]} of ${SUIT_NAMES[suit]}`;
  return { face, name, RATIO: H / W };
})();
