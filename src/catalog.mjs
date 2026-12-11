// What the hero can wear. Art: Liberated Pixel Cup (LPC) sprites, see assets/lpc/CREDITS.md.
// Only the front-facing rows of four animations are kept (scripts/fetch-lpc.mjs).

export const SOURCE_ROWS = [3, 7, 11, 15, 19]; // spellcast, thrust, walk, slash, shoot, all facing right (side view)
export const CUSTOM_ROW = 3; // custom sheets have one row per direction: n, w, s, e
export const ANIMS = {
  spellcast: { row: 0, frames: 7 },
  thrust: { row: 1, frames: 8 },
  walk: { row: 2, frames: 9 },
  slash: { row: 3, frames: 6 },
  shoot: { row: 4, frames: 13 },
};
// big weapon swings live in their own larger sheets (frame size 128 or 192)
export const CUSTOM = { slash_128: { anim: 'slash', size: 128 }, thrust_oversize: { anim: 'thrust', size: 192 } };
// idle pose, then the class move
export const MOVES = {
  Warrior: { idle: ['walk', 0], action: 'slash' },
  Mage: { idle: ['walk', 0], action: 'thrust' },
  Archer: { idle: ['shoot', 0], action: 'shoot' },
  Thief: { idle: ['walk', 0], action: 'slash' },
};

// character creation
export const BODIES = ['female', 'male'];
export const SKINS = ['light', 'amber', 'olive', 'bronze', 'brown', 'black'];
export const HAIR_STYLES = ['bangs', 'bob', 'long', 'pixie', 'ponytail', 'pigtails', 'spiked', 'messy1', 'princess', 'curly_short'];
export const HAIR_COLORS = ['blonde', 'dark brown', 'black', 'pink', 'violet', 'blue', 'platinum', 'ginger', 'rose', 'green'];
export const EYES = ['blue', 'brown', 'green', 'purple', 'gray'];
export const GLASSES = ['none', 'round'];

const CAPE = { Warrior: 'red', Mage: 'purple', Archer: 'forest', Thief: 'charcoal' };

// [definition, variant] pairs the hero wears, back to front order is decided by each layer's zPos
export function wardrobe({ cls, tier, body, skin, hair, hairColor, eyes, glasses, cape, crown }) {
  const w = [
    ['shadow', 'shadow'],
    ['body', skin],
    [body === 'female' ? 'heads_human_female' : 'heads_human_male', skin],
    ['eyes', eyes],
    [`hair_${hair}`, hairColor],
  ];
  if (glasses === 'round') w.push(['facial_glasses_round', 'base']);
  const hat = (def, v) => w.push(crown ? ['hat_formal_crown', 'crown_gold'] : [def, v]);

  if (cls === 'Warrior') {
    w.push(['legs_pants', 'brown'], ['feet_boots', 'brown']);
    w.push(...[
      [['torso_armour_leather', 'leather']],
      [['torso_chainmail', 'gray'], ['shoulders_plate', 'iron']],
      [['torso_armour_plate', 'steel'], ['shoulders_plate', 'steel']],
      [['torso_armour_plate', 'gold'], ['shoulders_plate', 'gold']],
    ][tier]);
    w.push(['weapon_sword_arming', ['iron', 'steel', 'silver', 'gold'][tier]]);
    if (crown) hat();
  } else if (cls === 'Mage') {
    // (the robe has no thrust animation, so mages wear a longsleeve)
    w.push(['legs_pants', 'navy'], ['torso_clothes_longsleeve', tier === 3 ? 'white' : 'purple']);
    w.push(['feet_boots', 'brown']);
    hat('hat_magic_wizard', tier === 3 ? 'white' : 'purple');
    w.push([['weapon_magic_simple', 'simple'], ['weapon_magic_gnarled', 'medium'], ['weapon_magic_crystal', 'purple'], ['weapon_magic_diamond', 'gold']][tier]);
  } else if (cls === 'Archer') {
    w.push(['legs_pants', 'brown'], ['feet_boots', 'brown'], ['torso_clothes_longsleeve', 'forest'], ['quiver', 'quiver']);
    if (tier >= 1) w.push(['torso_armour_leather', 'forest']);
    hat('hat_cap_feather', 'forest');
    w.push([['weapon_ranged_bow_normal', 'light'], ['weapon_ranged_bow_recurve', 'medium'], ['weapon_ranged_bow_great', 'steel'], ['weapon_ranged_bow_great', 'gold']][tier]);
  } else {
    w.push(['legs_pants', 'charcoal'], ['feet_boots', 'black'], ['torso_clothes_longsleeve', 'charcoal'], ['neck_scarf', 'red']);
    if (tier >= 2) w.push(['torso_armour_leather', tier === 3 ? 'maroon' : 'black']);
    hat('hat_bandana', 'bandana_red');
    w.push(['weapon_sword_dagger', 'dagger']);
  }
  if (cape) w.push(['cape_solid', CAPE[cls]]);
  return w;
}

// every [definition, variant] any hero can need, for the fetch script
export function everything() {
  const need = new Map();
  const add = ([def, v]) => need.set(def, (need.get(def) ?? new Set()).add(v));
  for (const cls of ['Warrior', 'Mage', 'Archer', 'Thief']) for (let tier = 0; tier < 4; tier++) for (const body of BODIES)
    for (const cape of [false, true]) for (const crown of [false, true])
      wardrobe({ cls, tier, body, skin: SKINS[0], hair: HAIR_STYLES[0], hairColor: HAIR_COLORS[0], eyes: EYES[0], glasses: 'round', cape, crown }).forEach(add);
  SKINS.forEach((s) => { add(['body', s]); add(['heads_human_female', s]); add(['heads_human_male', s]); });
  EYES.forEach((e) => add(['eyes', e]));
  HAIR_STYLES.forEach((h) => HAIR_COLORS.forEach((c) => add([`hair_${h}`, c])));
  return need;
}
