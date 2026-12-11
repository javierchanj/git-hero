// The hero: hand-drawn fills (no outlines; Canvas.layer adds soft coloured outlines per part).
// Coordinates are relative to the head's top-left. Symmetric parts are left halves, mirrored.
import { Canvas, mirror, flip, mix, darken, lighten } from './pixel.mjs';

const HEAD = mirror([
  '.....SSSSSS',
  '...SSSSSSSS',
  '..SSSSSSSSS',
  '.SSSSSSSSSS',
  '.SSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'SSSSSSSSSSS',
  'sSSSSSSSSSS',
  '.sSSSSSSSSS',
  '..sSSSSSSSS',
  '...ssSSSSSS',
  '.....ssssss',
]);

// K lash · E iris · e iris light · W shine · R blush · M mouth
const FACE = mirror([
  '...........', '...........', '...........', '...........', '...........',
  '...........', '...........', '...........', '...........',
  '...KKKKK...',
  '...KEWWE...',
  '....EWEE...',
  '....EEEe...',
  '....eeee...',
  '..RR......M',
]);
const BLINK = mirror([
  '...........', '...........', '...........', '...........', '...........',
  '...........', '...........', '...........', '...........',
  '...SSSSS...',
  '...SSSSS...',
  '...KSSSS...',
  '....KKKK...',
  '....SSSS...',
]);

const NECK_Y = 18;
const TORSO = mirror([
  '........NNN',
  '......OOOcN',
  '......OOOOc',
  '......OOOOO',
  '......OOOOO',
  '......oOOOO',
  '......bbbbY',
  '......PPPPP',
]);
const LEGS = mirror([ // from y 26
  '.......PPP.',
  '.......PpP.',
  '......BBBB.',
  '......BbBB.',
]);
const ARMS = mirror([ // from y 19
  '....AA.....',
  '...AAA.....',
  '...AAA.....',
  '...AAa.....',
  '...SSS.....',
  '...sSS.....',
]);
export const HAND = { x: 17, y: 23 }; // right hand

// ---- hair: front (over face) and back (behind head). Coordinates start 2 left, 3 up from the head.
const HAIR = {
  fluffy: {
    front: mirror([
      '.......HHHHHH',
      '.....HHHHHHHH',
      '...HHHHHHHHHH',
      '..HHHHHHHHHHH',
      '.HHLLHLLLHLLL',
      '.HHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHhHHHHhH',
      'HHHHhH.hHHh.H',
      'HHHh...hH...h',
      'HHH.....h....',
      'HHH..........',
      'HHh..........',
      '.Hh..........',
      '.h...........',
    ]),
  },
  long: {
    back: mirror([
      '.............', '.............', '.............', '.............', '.............',
      '.............', '.............', '.............', '.............', '.............',
      '.hHHHHHHHHHHH', '.hHHHHHHHHHHH', '.hHHHHHHHHHHH', '.hHHHHHHHHHHH', '.hHHHHHHHHHHH',
      '.hHHHHHHHHHHH', '.hHHHHHHHHHHH', '.hHHHHHHHHHHH', '.hHHHHHHHHHHH', '.hHHHHHHHHHHH',
      '..hHHHHHHHHHH', '..hHHHHHHHHHH', '..hHHHHHHHHHH', '...hhHhhHhhHh', '....h..h..h..',
    ]),
    front: mirror([
      '.......HHHHHH',
      '.....HHHHHHHH',
      '...HHHHHHHHHH',
      '..HHHHHHHHHHH',
      '.HHLLHLLLHLLL',
      '.HHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHhHHHH',
      'HHHhHHHh.hHHH',
      'HHH.hh.......',
      'HHH..........',
      'HHH..........',
      'HHh..........',
      'HHh..........',
      'HHh..........',
      '.Hh..........',
      '.Hh..........',
      '.h...........',
    ]),
  },
  twintails: {
    backX: -6,
    back: mirror([
      '................', '................', '................', '................', '................', '................',
      '....RR..........',
      '..HHHH..........',
      '.HHHHHH.........',
      'HHHHHHH.........',
      'HHHHHHh.........',
      'HHHHHHh.........',
      '.HHHHHh.........',
      '.HHHHHh.........',
      '.HHHHh..........',
      '..HHHh..........',
      '..HHHh..........',
      '..HHh...........',
      '...Hh...........',
      '...Hh...........',
      '....h...........',
    ]),
    front: mirror([
      '.......HHHHHH',
      '.....HHHHHHHH',
      '...HHHHHHHHHH',
      '..HHHHHHHHHHH',
      '.HHLLHLLLHLLL',
      '.HHHHHHHHHHHH',
      '.RHHHHHHHHHHH',
      '.RHHHHHHHHHHH',
      '.HHHHHHHHHHHH',
      '.HHHHHhHHHhHH',
      '.HHHh.HHHh.hH',
      '.HHh..HHh....',
      '.HH...h......',
      '.Hh..........',
      '..h..........',
    ]),
  },
  spiky: {
    front: mirror([
      '....H....H...',
      '....HH..HHH..',
      '...HHHHHHHHH.',
      '..HHHHLLHHHHH',
      '.HHHHLLHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHhHHHHhH',
      'HHHHhHH.HHhHH',
      'HHHh.Hh..Hh.H',
      'HHh..h...h...',
      'HH...........',
      'Hh...........',
      'h............',
    ]),
  },
  bob: {
    front: mirror([
      '.......HHHHHH',
      '.....HHHHHHHH',
      '...HHHHHHHHHH',
      '..HHHHHHHHHHH',
      '.HHLLHLLLHLLL',
      '.HHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHHHHHHHHHHH',
      'HHHhhhhhhhhhh',
      'HHH..........',
      'HHH..........',
      'HHH..........',
      'HHH..........',
      'HHHh.........',
      'hhhh.........',
    ]),
  },
};
export const HAIR_STYLES = Object.keys(HAIR);
const AHOGE = ['..HH', '.H..', 'H...'];

// ---- fashion (seeded per user, like a cosmetic wardrobe)
export const HAIR_ACCESSORIES = ['none', 'ahoge', 'ribbon', 'flower', 'star'];
const HAIR_ACC = {
  ribbon: { rows: ['RR...RR', 'RRRrRRR', 'RR...RR'], pal: { R: '#ff7aa8', r: '#d94f80' } },
  flower: { rows: ['.p.', 'pYp', '.p.'], pal: { p: '#ffffff', Y: '#ffcf40' } },
  star: { rows: ['..Y..', '.YYY.', 'YYYYY', '.Y.Y.'], pal: { Y: '#ffcf40' } },
};
export const FACE_ACCESSORIES = ['none', 'hearts', 'star', 'glasses'];
const FACE_ACC = {
  hearts: { rows: mirror(['...........', '...R.R.....', '...RRR.....', '....R......']), at: 12, pal: { R: '#ff7a9a' } },
  star: { rows: ['..Y', '.YYY', '..Y'].map((r) => r.padEnd(4, '.')), at: 13, x: 2, pal: { Y: '#ffcf40' } },
  glasses: { rows: mirror([
    '..GGGGGG...',
    '..G.....G..',
    '..G.....GGG',
    '..G.....G..',
    '..GGGGGG...',
  ]), at: 9, pal: { G: '#5a3b52' } },
};
export const SHOES = { brown: '#7a4a2e', red: '#e5484d', blue: '#3b6fd8', white: '#f2f2f2', black: '#2f2a3a', pink: '#ff9ec7' };

// ---- class gear
const PAULDRON = mirror([ // warrior, from y 18, x -1
  '...TTTT.....',
  '..TTTTTt....',
  '..tTTtt.....',
]);
const CHEST = mirror([ // warrior, from y 20
  '...........',
  '........TTT',
  '.......TTTT',
  '.......tTTT',
  '........ttt',
]);
const ROBE = mirror([ // mage, from y 24
  '......bbbbY',
  '.....OOOOOO',
  '.....OOOOOO',
  '....oOOOOOO',
  '....TTTTTTT',
]);
const WIZARD_HAT = [ // mage, from y -13, x -3 (28 wide)
  '...............HH...........',
  '..............HHHh..........',
  '.............HHHHh..........',
  '............HHHHHh..........',
  '...........HHHHHHh..........',
  '..........HHHHHHHHh.........',
  '..........HHHHHHHHh.........',
  '.........HHHHHHHHHHh........',
  '.........HHHHHHHHHHh........',
  '........HHHHHHHHHHHHh.......',
  '........YYYYYGYYYYYYY.......',
  '........HHHHHHHHHHHHh.......',
  '...HHHHHHHHHHHHHHHHHHHHHh...',
  '..hHHHHHHHHHHHHHHHHHHHHHHh..',
  '....hhhhhhhhhhhhhhhhhhhh....',
];
const ARCHER_CAP = [ // from y -4, x -1 (24 wide)
  '........HHHHHH.......FF.',
  '......HHHHHHHHHH...FFf..',
  '.....HHHHHHHHHHHHHFFf...',
  '....HHHHHHHHHHHHHHHf....',
  '...hHHHHHHHHHHHHHHHh....',
  '..hhhhhhhhhhhhhhhhhhh...',
];
const QUIVER = [ // archer, behind the body, from y 12, x 1
  '.FF.F.',
  '.FfFf.',
  '.hhhh.',
  'qqqq..',
  'qQqq..',
  'qQqq..',
  'qQqq..',
  'qQqq..',
  'qqqq..',
  '.qq...',
];
const SCARF = [ // thief, from y 17, x 5
  '..XXXXXXXXXXXX..',
  '.XXXXXXXXXXXXXX.',
  'XXxXXXXXXXXXXxXX',
];
const SCARF_TAIL = [['XX..', 'XXX.', '.XXX', '..Xx', '...X'], ['XX...', 'XXX..', '.XXXX', '...Xx', '.....']];
const HEADBAND = ['XXXXXXXXXXXXXXXXXXXXXXXX', 'xxxxxxxxxxxxxxxxxxxxxxxx'];

// ---- weapons; `at` is the grip pixel held in the right hand
export const WEAPONS = {
  Warrior: { at: { x: 3, y: 15 }, rows: [
    '...L...',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '..LGg..',
    '.YYJYY.',
    'Y.YYY.Y',
    '...h...',
    '...h...',
    '...h...',
    '..YJY..',
  ] },
  Mage: { at: { x: 3, y: 12 }, rows: [
    '.w...w.',
    'w.GGG.w',
    'w.GLGgw',
    '.wGGgw.',
    '..wgw..',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...h...',
    '...Y...',
  ] },
  Archer: { at: { x: 1, y: 8 }, rows: [
    'GG....',
    'GsGG..',
    '.s..G.',
    '.s...G',
    '.s...G',
    '.s...G',
    '.s...G',
    '.s...h',
    'Ys...h',
    '.s...h',
    '.s...G',
    '.s...G',
    '.s...G',
    '.s...G',
    '.s..G.',
    'GsGG..',
    'GG....',
  ] },
  Thief: { at: { x: 1, y: 8 }, rows: [
    '....L',
    '...LG',
    '..LGg',
    '.LGg.',
    'LGg..',
    'Gg...',
    'YJY..',
    '.h...',
    '.h...',
    '.Y...',
  ] },
};

const CAPE = [ // behind the body, from y 19, x 2; two flutter frames
  mirror(['....CCCCCCC', '...CCCCCCCC', '...CCCCCCCC', '..CCCCCCCCC', '..CCCCCCCCC', '.CCCCCCCCCC', '.CCCCCCCCCC', '.cCcCcCcCcC']),
  mirror(['....CCCCCCC', '...CCCCCCCC', '...CCCCCCCC', '..CCCCCCCCC', '.CCCCCCCCCC', '.CCCCCCCCCC', 'CCCCCCCCCCC', 'cCcCcCcCcCc']),
];
const CROWN = ['Y..Y..Y', 'YYJYJYY', 'YYYYYYY'];
const PLASTER = ['pPp', 'ppp'];

export const PALETTES = {
  hair: {
    brown: ['#6b4630', '#4e321f'], black: ['#3a3346', '#241f2f'], blonde: ['#ffd977', '#e2ae45'], pink: ['#ff9ec7', '#e0739f'],
    lavender: ['#b9a3ff', '#8f78e0'], mint: ['#8ee3c8', '#58bf9e'], ginger: ['#ff9f5a', '#db7433'], silver: ['#f1f1f6', '#c5c5d6'],
  },
  skin: { porcelain: ['#ffe6d2', '#f5c7a9'], fair: ['#f9d2b2', '#e9b08b'], tan: ['#e8b18a', '#cf9168'], brown: ['#c98d62', '#a96d45'] },
  eyes: { brown: ['#6a3f2a', '#b37a52'], blue: ['#2f62c9', '#76a8ff'], green: ['#2f8f58', '#7fd69a'], purple: ['#7a43c8', '#c09bff'], amber: ['#b5701c', '#f2b45a'] },
};

export const CLASS_LOOK = {
  //        outfit     shade      pants      boots      accent (hat/scarf/cape)
  Warrior: ['#ef6f62', '#c4483f', '#5e4a5a', '#7a4a2e', '#c4483f'],
  Mage: ['#9d82ea', '#7257c4', '#4a3d73', '#5b3d6e', '#5f47ad'],
  Archer: ['#79c86f', '#4d9a4a', '#6b5038', '#7a4a2e', '#4d9a4a'],
  Thief: ['#59628c', '#3c4466', '#2f3349', '#2a2a3a', '#e5484d'],
};

export const TIER_COLORS = [ // [main, shade, shine]
  ['#c8935a', '#9c6a3c', '#e8bc85'],
  ['#dfe6ee', '#9aa6b7', '#ffffff'],
  ['#ffd54a', '#e0a92a', '#fff3b0'],
  ['#ff8be0', '#b56cff', '#ffe0fb'],
];

// opts: { cls, tier, hair, hairColor, skin, eyes, hairAcc, faceAcc, shoes, cape, crown, plaster }
// frame: 0 idle, 1 breathe (upper body 1px down, cape flutters), 2 blink
export function drawHero(opts, frame = 0) {
  const W = 44, H = 50, ox = 11, oy = 16; // head origin inside the canvas
  const cv = new Canvas(W, H);
  const b = frame === 1 ? 1 : 0; // breathing offset for everything above the hips
  const [O, o, P, B, X] = CLASS_LOOK[opts.cls];
  const [S, s] = opts.skin;
  const [Hc, hc] = opts.hairColor;
  const [E, e] = opts.eyes;
  const [T, t, Tl] = TIER_COLORS[opts.tier];
  const pal = {
    S, s, N: s, E, e, W: '#ffffff', K: '#3b2433', R: '#ff9fb0', M: '#c45a62',
    O, o, c: lighten(O, 0.45), A: O, a: o, P, p: darken(P, 0.25), B: opts.shoes ?? B, b: lighten(opts.shoes ?? B, 0.25),
    Y: '#ffcf40', J: '#ff6b8b', T, t, H: Hc, h: hc, L: lighten(Hc, 0.45),
  };
  const at = (rows, p, x, y) => (l) => l.sprite(rows, p, ox + x, oy + y);
  const hairDef = HAIR[opts.hair];
  const hatHidesTop = opts.cls === 'Mage' || opts.cls === 'Archer';

  // back layers
  if (opts.cape) cv.layer(at(CAPE[frame === 1 ? 1 : 0], { C: X, c: darken(X, 0.25) }, 0, 19 + b));
  if (opts.cls === 'Archer') cv.layer(at(QUIVER, { F: '#ffffff', f: '#ff8f8f', h: '#8a5a3b', q: '#a0673f', Q: '#c88b55' }, 1, 12 + b));
  if (opts.cls === 'Thief') cv.layer(at(SCARF_TAIL[frame === 1 ? 1 : 0], { X, x: darken(X, 0.25) }, 1, 19 + b));
  if (hairDef.back) cv.layer(at(hairDef.back, pal, hairDef.backX ?? -2, -3 + b));

  // body
  cv.layer(at(LEGS, pal, 0, 26));
  cv.layer(at(TORSO, pal, 0, NECK_Y + b));
  if (opts.cls === 'Mage') cv.layer(at(ROBE, { ...pal, T: '#ffcf40', b: X, Y: '#ffcf40' }, 0, 24));
  if (opts.cls === 'Warrior') cv.layer(at(CHEST, pal, 0, 20 + b));
  if (opts.cls === 'Thief') cv.layer(at(SCARF, { X, x: darken(X, 0.25) }, 3, 17 + b));
  cv.layer(at(ARMS, pal, 0, 19 + b));
  if (opts.cls === 'Warrior') cv.layer(at(PAULDRON, pal, -1, 18 + b));

  // head
  cv.layer((l) => {
    l.sprite(HEAD, pal, ox, oy + b);
    l.sprite(FACE, pal, ox, oy + b);
    if (frame === 2) l.sprite(BLINK, pal, ox, oy + b);
    const fa = FACE_ACC[opts.faceAcc];
    if (fa && !(opts.faceAcc === 'glasses' && frame === 2)) l.sprite(fa.rows, fa.pal, ox + (fa.x ?? 0), oy + fa.at + b);
    if (opts.plaster) l.sprite(PLASTER, { p: '#fff1d6', P: '#e8c79a' }, ox + 15, oy + 13 + b);
  });
  cv.layer((l) => {
    l.sprite(hairDef.front, pal, ox - 2, oy - 3 + b);
    if (opts.hairAcc === 'ahoge' && !hatHidesTop) l.sprite(AHOGE, pal, ox + 11, oy - 6 + b);
  });
  const ha = HAIR_ACC[opts.hairAcc];
  if (ha) cv.layer(at(ha.rows, ha.pal, hatHidesTop ? 18 : 16, (hatHidesTop ? 4 : -1) + b), 0.5); // side of the head under a hat
  if (opts.cls === 'Thief') cv.layer(at(HEADBAND, { X, x: darken(X, 0.25) }, -1, 5 + b), 0.5);
  if (opts.cls === 'Mage') cv.layer(at(WIZARD_HAT, { H: X, h: darken(X, 0.3), Y: '#ffcf40', G: T }, -3, -13 + b));
  if (opts.cls === 'Archer') cv.layer(at(ARCHER_CAP, { H: X, h: darken(X, 0.3), F: '#ff7a7a', f: '#d94f5c' }, -1, -4 + b));
  if (opts.crown) {
    const cy = opts.cls === 'Mage' ? -4 : opts.cls === 'Archer' ? -6 : -4;
    cv.layer(at(CROWN, { Y: '#ffcf40', J: '#ff6b8b' }, 8, cy + b));
  }

  // weapon in the right hand
  const w = WEAPONS[opts.cls];
  cv.layer(at(w.rows, { ...pal, G: T, g: t, L: Tl, h: '#8a5a3b', w: '#a0673f', s: '#f4f0e6' }, HAND.x - w.at.x, HAND.y - w.at.y + b));

  return { canvas: cv, feet: { x: ox + 11, y: oy + 30 } };
}

// every hand-drawn grid, so tests can check the rows line up
export const ALL_SPRITES = {
  HEAD, FACE, BLINK, TORSO, LEGS, ARMS, AHOGE, PAULDRON, CHEST, ROBE, WIZARD_HAT, ARCHER_CAP, QUIVER, SCARF, HEADBAND, CROWN, PLASTER,
  ...Object.fromEntries(SCARF_TAIL.map((r, i) => ['SCARF_TAIL' + i, r])),
  ...Object.fromEntries(CAPE.map((r, i) => ['CAPE' + i, r])),
  ...Object.fromEntries(Object.entries(HAIR).flatMap(([k, v]) => Object.entries(v).filter(([, g]) => Array.isArray(g)).map(([part, g]) => [`hair.${k}.${part}`, g]))),
  ...Object.fromEntries(Object.entries(HAIR_ACC).map(([k, v]) => ['hairAcc.' + k, v.rows])),
  ...Object.fromEntries(Object.entries(FACE_ACC).map(([k, v]) => ['faceAcc.' + k, v.rows])),
  ...Object.fromEntries(Object.entries(WEAPONS).map(([k, v]) => ['weapon.' + k, v.rows])),
};
