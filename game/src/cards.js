// cards.js - every card in the game: its cost, its numbers, the words on its face
// and what it does when it is played. Effects receive a context from combat.js
// (damage, block, burn, draw, energy, heal, status) so this file never reaches
// into the combat state itself.
//
// Two plans are meant to combine: EMBER (stack burn, then detonate or spread it)
// and WAX (stack block, then spend it with Backdraft). A card is `vals` per level
// (index 0 unplayed, 1 mended) so upgrades are one table, not a second card.

export const STARTER_DECK = [
  'ember-strike', 'ember-strike', 'ember-strike', 'ember-strike',
  'wax-guard', 'wax-guard', 'wax-guard', 'wax-guard',
  'kindle', 'snuff',
];

/** every card, by id. */
export const CARDS = {
  // ---- starters
  'ember-strike': {
    name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', icon: 'strike',
    vals: { dmg: [6, 9] },
    text: (v) => `Deal ${v.dmg} damage.`,
    play: (ctx, v) => ctx.damage(v.dmg),
  },
  'wax-guard': {
    name: 'Wax Guard', cost: 1, type: 'skill', rarity: 'starter', icon: 'shield',
    vals: { block: [5, 8] },
    text: (v) => `Gain ${v.block} block.`,
    play: (ctx, v) => ctx.block(v.block),
  },
  kindle: {
    name: 'Kindle', cost: 1, type: 'skill', rarity: 'starter', icon: 'flame',
    vals: { burn: [2, 3] },
    text: (v) => `Apply ${v.burn} burn.`,
    play: (ctx, v) => ctx.burn(v.burn),
  },
  snuff: {
    name: 'Snuff', cost: 0, type: 'skill', rarity: 'starter', icon: 'draw',
    vals: { draw: [1, 2] },
    text: (v) => `Draw ${v.draw}.`,
    play: (ctx, v) => ctx.draw(v.draw),
  },

  // ---- common
  'cinder-slash': {
    name: 'Cinder Slash', cost: 1, type: 'attack', rarity: 'common', icon: 'strike',
    vals: { dmg: [8, 11] },
    text: (v) => `Deal ${v.dmg} damage.`,
    play: (ctx, v) => ctx.damage(v.dmg),
  },
  'tallow-skin': {
    name: 'Tallow Skin', cost: 1, type: 'skill', rarity: 'common', icon: 'shield',
    vals: { block: [6, 9] },
    text: (v) => `Gain ${v.block} block. Draw 1.`,
    play: (ctx, v) => { ctx.block(v.block); ctx.draw(1); },
  },
  'soot-veil': {
    name: 'Soot Veil', cost: 1, type: 'skill', rarity: 'common', icon: 'eye',
    vals: { weak: [2, 3] },
    text: (v) => `Apply ${v.weak} weak.`,
    play: (ctx, v) => ctx.status('weak', v.weak),
  },
  'moth-dust': {
    name: 'Moth Dust', cost: 1, type: 'skill', rarity: 'common', icon: 'eye',
    vals: { vuln: [2, 3] },
    text: (v) => `Apply ${v.vuln} fragile.`,
    play: (ctx, v) => ctx.status('vulnerable', v.vuln),
  },
  'wick-toss': {
    name: 'Wick Toss', cost: 1, type: 'attack', rarity: 'common', icon: 'strike',
    vals: { dmg: [3, 3], hits: [2, 3] },
    text: (v) => `Deal ${v.dmg} damage ${v.hits} times.`,
    play: (ctx, v) => { for (let i = 0; i < v.hits; i++) ctx.damage(v.dmg); },
  },
  'lantern-bloom': {
    name: 'Lantern Bloom', cost: 1, type: 'skill', rarity: 'common', icon: 'heart',
    vals: { heal: [3, 5], block: [3, 5] },
    text: (v) => `Heal ${v.heal}. Gain ${v.block} block.`,
    play: (ctx, v) => { ctx.heal(v.heal); ctx.block(v.block); },
  },
  quickdraw: {
    name: 'Quickdraw', cost: 0, type: 'skill', rarity: 'common', icon: 'draw',
    vals: { draw: [2, 3], hp: [2, 1] },
    text: (v) => `Draw ${v.draw}. Lose ${v.hp} HP.`,
    play: (ctx, v) => { ctx.draw(v.draw); ctx.hpLoss(v.hp); },
  },
  ignition: {
    name: 'Ignition', cost: 0, type: 'skill', rarity: 'common', icon: 'flame',
    vals: { energy: [1, 2] },
    text: (v) => `If the target is burning, gain ${v.energy} energy.`,
    play: (ctx, v) => { if (ctx.burnOf() > 0) ctx.energy(v.energy); },
  },
  'ash-mantle': {
    name: 'Ash Mantle', cost: 2, type: 'skill', rarity: 'common', icon: 'shield',
    vals: { block: [12, 16] },
    text: (v) => `Gain ${v.block} block.`,
    play: (ctx, v) => ctx.block(v.block),
  },

  // ---- uncommon
  'fan-flame': {
    name: 'Fan the Flame', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'flame',
    vals: { burn: [0, 2] },
    text: (v) => `${v.burn > 0 ? `Apply ${v.burn} burn, then d` : 'D'}ouble the target's burn.`,
    play: (ctx, v) => { if (v.burn > 0) ctx.burn(v.burn); ctx.doubleBurn(); },
  },
  backdraft: {
    name: 'Backdraft', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'strike',
    vals: { extra: [0, 3] },
    text: (v) => `Deal damage equal to your block${v.extra > 0 ? ` + ${v.extra}` : ''}.`,
    play: (ctx, v) => { ctx.block(v.extra); ctx.damage(ctx.blockOf()); },
  },
  melt: {
    name: 'Melt', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'flame',
    vals: { burn: [3, 4] },
    text: (v) => `The target loses its block. Apply ${v.burn} burn.`,
    play: (ctx, v) => { ctx.stripBlock(); ctx.burn(v.burn); },
  },
  flare: {
    name: 'Flare', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'strike',
    vals: { dmg: [14, 18] },
    text: (v) => `Deal ${v.dmg} damage.`,
    play: (ctx, v) => ctx.damage(v.dmg),
  },
  emberstorm: {
    name: 'Emberstorm', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'flame',
    vals: { dmg: [5, 7], burn: [2, 3] },
    text: (v) => `Deal ${v.dmg} damage and apply ${v.burn} burn to all enemies.`,
    play: (ctx, v) => { ctx.damageAll(v.dmg); ctx.burnAll(v.burn); },
  },
  smoulder: {
    name: 'Smoulder', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'flame',
    vals: { burn: [3, 4] },
    text: (v) => `Apply ${v.burn} burn. Draw 1.`,
    play: (ctx, v) => { ctx.burn(v.burn); ctx.draw(1); },
  },
  'wick-snipe': {
    name: 'Wick Snipe', cost: 1, type: 'attack', rarity: 'uncommon', icon: 'strike',
    vals: { dmg: [5, 7], bonus: [5, 7] },
    text: (v) => `Deal ${v.dmg} damage. If the target is burning, ${v.bonus} more.`,
    play: (ctx, v) => ctx.damage(v.dmg + (ctx.burnOf() > 0 ? v.bonus : 0)),
  },
  candlemas: {
    name: 'Candlemas', cost: 2, type: 'skill', rarity: 'uncommon', icon: 'heart',
    vals: { block: [8, 11], heal: [4, 6] },
    text: (v) => `Gain ${v.block} block. Heal ${v.heal}.`,
    play: (ctx, v) => { ctx.block(v.block); ctx.heal(v.heal); },
  },
  guttering: {
    name: 'Guttering', cost: 0, type: 'skill', rarity: 'uncommon', icon: 'flame',
    vals: { energy: [1, 2], hp: [3, 3] },
    text: (v) => `Gain ${v.energy} energy. Lose ${v.hp} HP.`,
    play: (ctx, v) => { ctx.energy(v.energy); ctx.hpLoss(v.hp); },
  },

  // ---- rare
  pyre: {
    name: 'Pyre', cost: 2, type: 'attack', rarity: 'rare', icon: 'flame',
    vals: { mult: [2, 3] },
    text: (v) => `Deal damage equal to ${v.mult} times the target's burn.`,
    play: (ctx, v) => ctx.damage(ctx.burnOf() * v.mult),
  },
  'molten-core': {
    name: 'Molten Core', cost: 2, type: 'attack', rarity: 'rare', icon: 'flame',
    vals: { dmg: [10, 13], burn: [4, 5] },
    text: (v) => `Deal ${v.dmg} damage. Apply ${v.burn} burn.`,
    play: (ctx, v) => { ctx.damage(v.dmg); ctx.burn(v.burn); },
  },
  'ember-heart': {
    name: 'Ember Heart', cost: 1, type: 'skill', rarity: 'rare', icon: 'heart', exhaust: true,
    vals: { energy: [1, 1], draw: [0, 2] },
    text: (v) => `Gain ${v.energy} max energy for the rest of this battle.${v.draw > 0 ? ` Draw ${v.draw}.` : ''} Exhaust.`,
    play: (ctx, v) => { ctx.maxEnergy(v.energy); if (v.draw > 0) ctx.draw(v.draw); },
  },
  'wax-idol': {
    name: 'Wax Idol', cost: 2, type: 'skill', rarity: 'rare', icon: 'shield', exhaust: true,
    vals: { block: [20, 26] },
    text: (v) => `Gain ${v.block} block. Exhaust.`,
    play: (ctx, v) => ctx.block(v.block),
  },
};

/** the ids a reward pool can draw from, by rarity. */
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

/** a card instance: its definition id and whether it is mended. */
export function makeCard(id, upgraded = false) {
  return { uid: `${id}-${Math.random().toString(36).slice(2, 8)}`, id, upgraded };
}

/** the card instance's definition. */
export function defOf(card) {
  return CARDS[card.id];
}

/** the values of a card at its level, every `vals` entry resolved. */
export function valuesOf(card) {
  const def = CARDS[card.id];
  const lv = card.upgraded ? 1 : 0;
  const out = {};
  for (const [k, arr] of Object.entries(def.vals)) out[k] = arr[Math.min(lv, arr.length - 1)];
  return out;
}

/** the words on a card's face. */
export function cardText(card) {
  const def = CARDS[card.id];
  return def.text(valuesOf(card));
}

/** the card's display name, with a mark when mended. */
export function cardName(card) {
  return CARDS[card.id].name + (card.upgraded ? '+' : '');
}

/** whether a card can still be mended. */
export function canUpgrade(card) {
  return !card.upgraded && Object.values(CARDS[card.id].vals).some((arr) => arr.length > 1 && arr[1] !== arr[0]);
}
