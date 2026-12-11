// Hand-drawn pixel sprites. One char = one pixel, '.' = transparent.
// Symmetric sprites are drawn as the left half and mirrored.

export const mirror = (half) => half.map((r) => r + [...r].reverse().join(''));

// K outline · S skin · E eye · W eye shine · R blush · M mouth
// O outfit · o outfit shade · P pants · B boots
export const BODY = mirror([
  '......KKKK',
  '....KKSSSS',
  '...KSSSSSS',
  '..KSSSSSSS',
  '..KSSSSSSS',
  '.KSSSSSSSS',
  '.KSSSSSSSS',
  '.KSSSSSSSS',
  '.KSSSEESSS',
  '.KSSSEWSSS',
  '.KSSSEESSS',
  '.KSRRSSSSM',
  '.KSSSSSSSS',
  '..KSSSSSSS',
  '...KKSSSSS',
  '....KKKKKK',
  '...KKOOOOO',
  '...KOKOOOO',
  '...KOKOOOO',
  '...KSKoooo',
  '...KKKPPPP',
  '....KPPPPK',
  '....KBBBBK',
  '....KKKKKK',
]);
export const HAND = { x: 15, y: 19 }; // right hand, in BODY coords

// Closed eyes for the blink frame (drawn over the open ones).
export const BLINK = mirror([
  '..........', '..........', '..........', '..........', '..........',
  '..........', '..........', '..........',
  '.....SSSSS',
  '.....KKSSS',
  '.....SSSSS',
]);

// H hair · h hair shade. Drawn one row above the head.
export const HAIR = [
  mirror([ // bob with bangs
    '....KKKKKK',
    '..KKHHHHHH',
    '.KHHHHHHHH',
    '.KHHHHHhHH',
    'KHHHHHHHHH',
    'KHHhHHHHHH',
    'KHHHHHHHHH',
    'KHHHHH.HHH',
    'KHH...H...',
    'KHK.......',
    'KHK.......',
    'KHK.......',
    '.KK.......',
  ]),
  mirror([ // spiky
    '..K...K...',
    '.KHK.KHK.K',
    '.KHHKHHHKH',
    'KHHHHHHHHH',
    'KHHHHHHHHH',
    'KHHhHHHhHH',
    'KHHHHHHHHH',
    'KHHHH.HHH.',
    '.KH...H...',
    '.K........',
  ]),
  mirror([ // twin buns
    'KKK...KKKK',
    'KHHK.KHHHH',
    'KHHHKHHHHH',
    '.KHHHHHHHH',
    '.KHHHHHHHH',
    'KHHhHHHHHH',
    'KHHHHHHHHH',
    'KHHHHHH.HH',
    'KHH...H...',
    'KHK.......',
    'KHK.......',
    '.K........',
  ]),
];

// Weapons: `at` is the grip pixel that sits in the hand.
// G = gear-tier metal/wood colour, g = its shade, Y = gold, h = handle, s = string
export const WEAPONS = {
  Warrior: { at: { x: 2, y: 11 }, rows: [
    '..K..',
    '.KWK.',
    '.KGK.',
    '.KGK.',
    '.KGK.',
    '.KGK.',
    '.KGK.',
    '.KgK.',
    '.KGK.',
    '.KgK.',
    'KYYYK',
    '.KhK.',
    '.KhK.',
    '..K..',
  ] },
  Mage: { at: { x: 2, y: 8 }, rows: [
    '..K..',
    '.KGK.',
    'KGWGK',
    'KGGgK',
    '.KgK.',
    '.KhK.',
    '.KhK.',
    '.KhK.',
    '.KhK.',
    '.KhK.',
    '.KhK.',
    '.KhK.',
    '..K..',
  ] },
  Archer: { at: { x: 1, y: 4 }, rows: [
    'KKK...',
    'KsGK..',
    'Ks.GK.',
    'Ks..GK',
    'Ks..gK',
    'Ks..GK',
    'Ks.GK.',
    'KsGK..',
    'KKK...',
  ] },
  Thief: { at: { x: 0, y: 4 }, rows: [
    '...KK',
    '..KGK',
    '.KGgK',
    'KYK..',
    'KhK..',
    '.K...',
  ] },
};

// Unlocks
export const CAPE = mirror([ // drawn behind the body, from body row 16
  '..KCCCCCCC',
  '..KC......',
  '..KC......',
  '.KCC......',
  '.KCC......',
  '.KCC......',
  '.KKK......',
]);

export const CROWN = [
  'K..KK..K',
  'KYKYYKYK',
  'KYYRYYYK',
  'KKKKKKKK',
];

export const PLASTER = ['ppp', 'pqp'];

export const PET = mirror([ // a round mochi buddy
  '..KKKK',
  '.KPPPP',
  'KPPPPP',
  'KPPEPP',
  'KPRPPM',
  '.KKKKK',
]);

export const SPARKLE = ['.W.', 'WWW', '.W.'];

export const CLOUD = [
  '....WWWW......',
  '..WWWWWWWW.WW.',
  '.WWWWWWWWWWWWW',
  'WWWWWWWWWWWWWW',
  '.ccccccccccccc',
];
