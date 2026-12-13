// combat.js - one battle: the turn loop, energy, burn and block ticking, enemy
// intents resolving, and the pile of floating numbers the views animate.
//
// Friction is deliberate: energy is not handed back in full - the lantern dims as
// a fight drags (one energy less every eighth turn, never below two) - block is
// wiped at the end of every round, burn fades by one each time it bites, and a few
// cards charge their price in HP. Every number lives here, never in a view.

import { cardText, defOf, valuesOf } from './cards.js';
import { intentText, rollIntent, spawnEnemy } from './enemies.js';

/** the statuses that tick down at the end of each round, with the ones that are stacks. */
export const DECAYING = ['weak', 'vulnerable', 'scorch'];
export const HANDFUL = 5;

/** a floating number or word over an actor, kept for the views to animate. */
let floaterSeq = 0;
function floater(list, side, index, text, kind) {
  list.push({ id: ++floaterSeq, side, index, text: String(text), kind, age: 0 });
}

/** one battle. `player` is the run's own record: hp, maxHp and deck are shared with it. */
export class Combat {
  constructor({ player, enemyIds, rng, onEnd }) {
    this.player = player;
    this.rng = rng;
    this.onEnd = onEnd;
    this.enemies = enemyIds.map((id) => spawnEnemy(id, rng));
    this.turn = 0;
    this.maxEnergy = 3;
    this.energy = 0;
    this.block = 0;
    this.statuses = {};
    this.drawPile = rng.shuffle(player.deck.slice());
    this.discardPile = [];
    this.exhaustPile = [];
    this.hand = [];
    this.over = false;
    this.result = null;
    this.log = [];
    this.floaters = [];
    this.shake = 0;
    this.pendingTurnEnd = false;
    this.beginPlayerTurn(true);
  }

  /** the energy this turn: the lantern dims as the fight drags. */
  energyForTurn() {
    return Math.max(2, this.maxEnergy - Math.floor(this.turn / 8));
  }

  /** say a line in the battle's notes. */
  note(text, tone = 'plain') {
    this.log.push({ text, tone });
    if (this.log.length > 60) this.log.shift();
  }

  /** start the player's turn: unblock, refill energy, draw a hand. */
  beginPlayerTurn(first = false) {
    this.turn++;
    this.block = 0;
    this.energy = this.energyForTurn();
    if (!first) this.note(`Turn ${this.turn}. Your move.`);
    for (const e of this.alive()) if (!e.intent) rollIntent(e, this.rng);
    this.drawTo(HANDFUL);
    if (this.turn === 1) this.note('The moths stir. Read their intent before you strike.');
  }

  /** the enemies still standing. */
  alive() {
    return this.enemies.filter((e) => !e.dead);
  }

  /** one enemy by index. */
  enemyAt(index) {
    return this.enemies[index] ?? null;
  }

  /** draw until the hand holds `n` cards, shuffling the discard back when the pile empties. */
  drawTo(n) {
    while (this.hand.length < n) {
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) return;
        this.drawPile = this.rng.shuffle(this.discardPile);
        this.discardPile = [];
      }
      this.hand.push(this.drawPile.pop());
    }
  }

  /** draw n more. */
  draw(n) {
    this.drawTo(this.hand.length + n);
  }

  /** the context a card's effect is played through: numbers only, no views. */
  contextFor(targetIndex) {
    const target = () => this.enemyAt(targetIndex);
    const pushF = (side, index, text, kind) => floater(this.floaters, side, index, text, kind);
    const str = this.statuses.strength ?? 0;
    const weak = (this.statuses.weak ?? 0) > 0 ? 0.75 : 1;
    const out = {
      damage: (n) => {
        const e = target();
        if (!e || e.dead) return;
        const vuln = (e.statuses.vulnerable ?? 0) > 0 ? 1.5 : 1;
        const amount = Math.max(0, Math.round(n * str * weak * vuln));
        this.hitEnemy(e, amount);
        pushF('enemy', targetIndex, `-${amount}`, 'damage');
      },
      damageAll: (n) => {
        for (const e of this.alive()) {
          const vuln = (e.statuses.vulnerable ?? 0) > 0 ? 1.5 : 1;
          const amount = Math.max(0, Math.round(n * str * weak * vuln));
          this.hitEnemy(e, amount);
          pushF('enemy', this.enemies.indexOf(e), `-${amount}`, 'damage');
        }
      },
      block: (n) => {
        const amount = Math.max(0, Math.round(n));
        this.block += amount;
        pushF('player', 0, `+${amount}`, 'block');
      },
      burn: (n) => {
        const e = target();
        if (!e || e.dead) return;
        e.statuses.burn = (e.statuses.burn ?? 0) + n;
        pushF('enemy', targetIndex, `burn +${n}`, 'burn');
      },
      burnAll: (n) => {
        for (const e of this.alive()) {
          e.statuses.burn = (e.statuses.burn ?? 0) + n;
          pushF('enemy', this.enemies.indexOf(e), `burn +${n}`, 'burn');
        }
      },
      status: (name, n) => {
        const e = target();
        if (!e || e.dead) return;
        e.statuses[name] = (e.statuses[name] ?? 0) + n;
        pushF('enemy', targetIndex, `${name} +${n}`, name === 'vulnerable' ? 'debuff' : 'debuff');
      },
      doubleBurn: () => {
        const e = target();
        if (!e || e.dead) return;
        e.statuses.burn = (e.statuses.burn ?? 0) * 2;
        pushF('enemy', targetIndex, 'burn x2', 'burn');
      },
      stripBlock: () => {
        const e = target();
        if (!e || e.dead) return;
        e.block = 0;
      },
      draw: (n) => this.draw(n),
      energy: (n) => {
        this.energy += n;
        pushF('player', 0, `+${n} energy`, 'energy');
      },
      heal: (n) => {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + n);
        pushF('player', 0, `+${n}`, 'heal');
      },
      hpLoss: (n) => {
        this.player.hp = Math.max(0, this.player.hp - n);
        pushF('player', 0, `-${n}`, 'damage');
        if (this.player.hp <= 0) this.finish('defeat');
      },
      maxEnergy: (n) => {
        this.maxEnergy += n;
        this.energy += n;
        pushF('player', 0, `+${n} max energy`, 'energy');
      },
      burnOf: () => {
        const e = target();
        return e && !e.dead ? e.statuses.burn ?? 0 : 0;
      },
      blockOf: () => this.block,
    };
    return out;
  }

  /** deal `amount` to one enemy, through its block. */
  hitEnemy(enemy, amount) {
    let left = amount;
    if (enemy.block > 0) {
      const soaked = Math.min(enemy.block, left);
      enemy.block -= soaked;
      left -= soaked;
    }
    enemy.hp = Math.max(0, enemy.hp - left);
    enemy.flash = 1;
    this.shake = Math.min(1, this.shake + 0.25);
    if (enemy.hp <= 0 && !enemy.dead) {
      enemy.dead = true;
      this.note(`${enemy.name} comes apart in a puff of dust.`, 'good');
    }
  }

  /** the player takes `amount`, through block. */
  hitPlayer(amount) {
    let left = amount;
    if (this.block > 0) {
      const soaked = Math.min(this.block, left);
      this.block -= soaked;
      left -= soaked;
      floater(this.floaters, 'player', 0, `-${soaked} block`, 'block');
    }
    if (left > 0) {
      this.player.hp = Math.max(0, this.player.hp - left);
      floater(this.floaters, 'player', 0, `-${left}`, 'damage');
      this.shake = 1;
    }
    if (this.player.hp <= 0) this.finish('defeat');
  }

  /** whether a card can be played right now. */
  canPlay(card) {
    if (this.over || this.pendingTurnEnd) return false;
    return defOf(card).cost <= this.energy;
  }

  /** whether a card needs an enemy picked before it is played. */
  needsTarget(card) {
    const def = defOf(card);
    return def.type === 'attack' && this.alive().length > 0;
  }

  /** play the card at hand index, aimed at enemy index (ignored by cards that hit all). */
  playCard(handIndex, targetIndex = 0) {
    const card = this.hand[handIndex];
    if (!card || !this.canPlay(card)) return false;
    const def = defOf(card);
    this.energy -= def.cost;
    this.hand.splice(handIndex, 1);
    const target = this.enemyAt(targetIndex);
    this.note(`You play ${def.name}${card.upgraded ? '+' : ''}${target && def.type === 'attack' ? ` on ${target.name}` : ''}.`, 'card');
    def.play(this.contextFor(targetIndex), valuesOf(card));
    if (def.exhaust) this.exhaustPile.push(card);
    else this.discardPile.push(card);
    if (this.alive().length === 0) this.finish('victory');
    return true;
  }

  /** end the player's turn: the moths act, burn bites, statuses fade. */
  endTurn() {
    if (this.over || this.pendingTurnEnd) return;
    this.pendingTurnEnd = true;
    this.discardPile.push(...this.hand);
    this.hand = [];
    this.note('You end your turn.', 'plain');
    this.resolveEnemies();
  }

  /** every living enemy carries out its intent, then the end-of-round ticks. */
  resolveEnemies() {
    for (const enemy of this.alive()) {
      if (this.over) break;
      this.act(enemy);
    }
    if (this.over) return;
    this.tickRound();
    if (this.over) return;
    this.pendingTurnEnd = false;
    this.beginPlayerTurn();
  }

  /** one enemy's telegraphed move. */
  act(enemy) {
    const intent = enemy.intent ?? rollIntent(enemy, this.rng);
    const strength = enemy.statuses.strength ?? 0;
    if (intent.kind === 'attack') {
      const hits = intent.hits ?? 1;
      for (let i = 0; i < hits && !this.over; i++) this.hitPlayer(intent.value + strength);
      if (intent.heal) {
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + intent.heal);
        floater(this.floaters, 'enemy', this.enemies.indexOf(enemy), `+${intent.heal}`, 'heal');
      }
      this.note(`${enemy.name} attacks for ${intent.value + strength}${hits > 1 ? ` x${hits}` : ''}.`, 'bad');
    } else if (intent.kind === 'block') {
      enemy.block += intent.value;
      floater(this.floaters, 'enemy', this.enemies.indexOf(enemy), `+${intent.value} block`, 'block');
      this.note(`${enemy.name} shields itself.`, 'plain');
    } else if (intent.kind === 'buff') {
      enemy.statuses[intent.status] = (enemy.statuses[intent.status] ?? 0) + intent.value;
      floater(this.floaters, 'enemy', this.enemies.indexOf(enemy), `${intent.status} +${intent.value}`, 'debuff');
      this.note(`${enemy.name} gathers itself: ${intentText(intent)}.`, 'bad');
    } else if (intent.kind === 'debuff') {
      if (intent.status === 'scorch') {
        this.statuses.scorch = (this.statuses.scorch ?? 0) + intent.value;
        floater(this.floaters, 'player', 0, `scorch +${intent.value}`, 'burn');
      } else {
        this.statuses[intent.status] = (this.statuses[intent.status] ?? 0) + intent.value;
        floater(this.floaters, 'player', 0, `${intent.status} +${intent.value}`, 'debuff');
      }
      this.note(`${enemy.name} works a hex on you.`, 'bad');
    }
    enemy.turn++;
    enemy.block = 0;
    if (!this.over) rollIntent(enemy, this.rng);
  }

  /** end of round: burn on the moths, scorch on you, statuses lose a turn. */
  tickRound() {
    for (const enemy of this.alive()) {
      const burn = enemy.statuses.burn ?? 0;
      if (burn > 0) {
        this.hitEnemy(enemy, burn);
        floater(this.floaters, 'enemy', this.enemies.indexOf(enemy), `-${burn} burn`, 'burn');
        enemy.statuses.burn = burn - 1;
        if (enemy.statuses.burn <= 0) delete enemy.statuses.burn;
      }
      for (const name of DECAYING) {
        if (enemy.statuses[name] > 0) {
          enemy.statuses[name]--;
          if (enemy.statuses[name] <= 0) delete enemy.statuses[name];
        }
      }
      if (this.over) return;
    }
    const scorch = this.statuses.scorch ?? 0;
    if (scorch > 0) {
      this.player.hp = Math.max(0, this.player.hp - scorch);
      floater(this.floaters, 'player', 0, `-${scorch} scorch`, 'burn');
      this.statuses.scorch = scorch - 1;
      if (this.statuses.scorch <= 0) delete this.statuses.scorch;
      if (this.player.hp <= 0) {
        this.finish('defeat');
        return;
      }
    }
    for (const name of DECAYING) {
      if (this.statuses[name] > 0) {
        this.statuses[name]--;
        if (this.statuses[name] <= 0) delete this.statuses[name];
      }
    }
  }

  /** close the battle once and hand the result on. */
  finish(result) {
    if (this.over) return;
    this.over = true;
    this.result = result;
    this.pendingTurnEnd = false;
    this.note(result === 'victory' ? 'The room falls quiet.' : 'The lantern goes out.', result === 'victory' ? 'good' : 'bad');
    if (this.onEnd) this.onEnd(result, this);
  }

  /** advance the little animations (floaters, flashes, shake) by dt seconds. */
  tick(dt) {
    for (const f of this.floaters) f.age += dt;
    this.floaters = this.floaters.filter((f) => f.age < 1.4);
    for (const e of this.enemies) if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 4);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
  }

  /** the words under a card in hand, for the tooltip and the log. */
  describe(card) {
    return cardText(card);
  }
}
