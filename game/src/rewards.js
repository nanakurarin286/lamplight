// rewards.js - what a room leaves behind: the three cards offered after a fight,
// the campfire's mend-or-rest bargain, and the trinkets an elite drops. A reward
// choice always closes the door on the other two, which is the point.

import { CARDS, REWARD_POOL, canUpgrade, makeCard } from './cards.js';

/** rarity weights: rares are rare, and an elite tips the scale. */
const WEIGHT = { common: 5, uncommon: 2.6, rare: 1 };

/** three card offers, one of each pick rolled from the pool. */
export function rollCardOffers(rng, { elite = false, boss = false } = {}) {
  const pool = REWARD_POOL.filter((id) => (boss || elite ? true : CARDS[id].rarity !== 'rare'));
  const offers = [];
  const used = new Set();
  while (offers.length < 3 && used.size < pool.length) {
    const id = rng.weighted(pool.filter((x) => !used.has(x)), (x) => WEIGHT[CARDS[x].rarity] ?? 1);
    used.add(id);
    offers.push(makeCard(id));
  }
  return offers;
}

/** a card's offer price in words, for the reward slip. */
export function offerLine(card) {
  const def = CARDS[card.id];
  return `${def.name} - ${def.cost} energy, ${def.type}`;
}

/** how much a campfire rest heals. */
export function restAmount(player) {
  return Math.min(player.maxHp, Math.max(12, Math.round(player.maxHp * 0.3)));
}

/** how much a fight's spoils heal, or the gold... there is no gold: only the light. */
export function fightHeal(player) {
  return Math.min(player.maxHp, 4 + Math.round(player.maxHp * 0.05));
}

/** the cards in the player's deck that can still be mended. */
export function upgradableCards(player) {
  return player.deck.filter(canUpgrade);
}

/** mend one card in the deck (by uid). */
export function upgradeCard(player, uid) {
  const card = player.deck.find((c) => c.uid === uid);
  if (!card || !canUpgrade(card)) return false;
  card.upgraded = true;
  return true;
}

/** take an offered card into the deck. */
export function takeCard(player, card) {
  player.deck.push(card);
  player.cardsTaken++;
  return card;
}

/** heal the player by n, never past max. */
export function heal(player, n) {
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + n);
  return player.hp - before;
}
