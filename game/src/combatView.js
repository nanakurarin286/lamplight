// combatView.js - the battle screen: moths with their intents above them, the
// hand fanned at the foot, the energy lantern, the piles, the notes column and
// every floating number. All rules live in combat.js; this file only reads them.

import { HANDFUL } from './combat.js';
import { defOf } from './cards.js';
import { drawActor, drawCardBack, drawCardFace, drawPaper, sectionHead, stamp } from './art.js';
import { sfx } from './audio.js';
import {
  ASH, BONE, FONT_BODY, FONT_DISPLAY, FONT_MONO, FONT_NUM, H, INK, OLIVE, PAPER, PAPER_DEEP,
  SPOT, SPOT_DARK, W, WAX, inkCircle, inkLine, inkRect, inkText, inkWrap, setFont,
} from './theme.js';
import { Button, drawButton } from './ui.js';
import { makeRng } from './rng.js';

const HAND = { cardW: 128, cardH: 176, baseY: 512, gap: 12 };
const ENEMY_BASE = { y: 330 };

/** where each enemy stands on the stage. */
export function enemyPositions(count) {
  const spread = Math.min(300, 840 / Math.max(1, count));
  const startX = 760 - ((count - 1) * spread) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: startX + i * spread, y: ENEMY_BASE.y }));
}

/** the battle screen for one Combat. */
export class CombatView {
  constructor(app, combat, room) {
    this.app = app;
    this.combat = combat;
    this.room = room;
    this.selected = -1;
    this.hoverCard = -1;
    this.buttons = [];
    this.endTurnBtn = null;
    this.finished = false;
    this.victoryDelay = 0;
    combat.onEnd = (result) => {
      this.finished = true;
      this.result = result;
      this.victoryDelay = result === 'victory' ? 1.1 : 1.6;
      if (result === 'victory') sfx.win(); else sfx.lose();
    };
  }

  /** build the buttons that never change: end turn, sound, piles. */
  enter() {
    const c = this.combat;
    this.endTurnBtn = new Button({
      id: 'end-turn', x: 1052, y: 606, w: 190, h: 54, label: 'End Turn', key: 'e',
      onClick: () => this.endTurn(),
    });
    this.soundBtn = new Button({
      id: 'sound', x: 1198, y: 26, w: 62, h: 30, label: 'SOUND', key: 'm', style: 'ink',
      onClick: () => { this.app.toggleSound(); },
    });
    this.buttons = [this.endTurnBtn, this.soundBtn];
    this.app.buttons = this.buttons;
    c.note(`A ${this.room?.kind === 'boss' ? 'desk' : 'den'} on floor ${(this.room?.floor ?? 0) + 1}.`, 'plain');
  }

  /** end the player's turn. */
  endTurn() {
    if (this.combat.over || this.combat.pendingTurnEnd) return;
    this.selected = -1;
    sfx.turn();
    this.combat.endTurn();
  }

  /** play a hand card, aimed at an enemy when it needs one. */
  playCard(handIndex, targetIndex) {
    const card = this.combat.hand[handIndex];
    if (!card) return;
    if (this.combat.needsTarget(card) && this.combat.alive().length > 1 && targetIndex === undefined) {
      this.selected = handIndex;
      sfx.click();
      return;
    }
    const target = targetIndex ?? this.combat.enemies.findIndex((e) => !e.dead);
    if (this.combat.playCard(handIndex, Math.max(0, target))) {
      this.selected = -1;
      sfx.play();
    }
  }

  /** a key: a number plays that card, e ends the turn, escape clears a selection. */
  handleKey(key) {
    if (key === 'Escape') { this.selected = -1; return true; }
    const n = Number(key);
    if (Number.isInteger(n) && n >= 1 && n <= this.combat.hand.length) {
      this.playCard(n - 1);
      return true;
    }
    return false;
  }

  /** per-frame: tick the battle's animations and rebuild the clickable things. */
  update(dt) {
    this.combat.tick(dt);
    if (this.finished) {
      this.victoryDelay -= dt;
      if (this.victoryDelay <= 0) this.app.afterCombat(this.result);
      return;
    }
    this.buttons = [this.endTurnBtn, this.soundBtn];
    this.endTurnBtn.enabled = !this.combat.over && !this.combat.pendingTurnEnd;
    // the hand
    const c = this.combat;
    const n = c.hand.length;
    const total = n * HAND.cardW + (n - 1) * HAND.gap;
    const x0 = 390 + (760 - total) / 2;
    c.hand.forEach((card, i) => {
      const lift = this.hoverCard === i ? 16 : 0;
      const arc = Math.abs(i - (n - 1) / 2) * 4;
      this.buttons.push(new Button({
        id: `hand-${card.uid}`, x: x0 + i * (HAND.cardW + HAND.gap), y: HAND.baseY + arc - lift,
        w: HAND.cardW, h: HAND.cardH, label: '',
        onClick: () => this.playCard(i),
      }));
    });
    // the enemies, clickable while a card waits for a target
    if (this.selected >= 0 && c.hand[this.selected]) {
      enemyPositions(c.enemies.length).forEach((pos, i) => {
        const enemy = c.enemies[i];
        if (!enemy || enemy.dead) return;
        this.buttons.push(new Button({
          id: `target-${enemy.uid}`, x: pos.x - 90, y: pos.y - 130, w: 180, h: 200, label: '',
          onClick: () => this.playCard(this.selected, i),
        }));
      });
    }
  }

  /** draw the whole battle. */
  draw(ctx) {
    const c = this.combat;
    drawPaper(ctx, W, H);
    this.drawFrame(ctx);
    this.drawStage(ctx);
    this.drawHud(ctx);
    this.drawHand(ctx);
    this.drawPiles(ctx);
    this.drawNotes(ctx);
    this.drawFloaters(ctx);
    for (const b of this.buttons) if (b.id !== 'hand-' && !b.id.startsWith('hand-') && !b.id.startsWith('target-')) drawButton(ctx, b);
    if (this.selected >= 0) {
      inkText(ctx, 'PICK A MOTH', 390, 496, { size: 12, font: FONT_MONO, color: SPOT, weight: 'bold', spacing: 2 });
    }
  }

  /** the printed frame and masthead. */
  drawFrame(ctx) {
    const rng = makeRng('combat-frame');
    inkRect(ctx, 18, 16, W - 36, H - 32, rng, { width: 2.2 });
    inkRect(ctx, 24, 22, W - 48, H - 44, rng, { width: 0.9 });
    inkText(ctx, 'LAMPLIGHT', 40, 52, { size: 24, font: FONT_DISPLAY, weight: 'bold', spacing: 1 });
    inkText(ctx, 'a descent into the Moth Court', 152, 52, { size: 12, font: FONT_BODY, style: 'italic', color: ASH });
    const label = this.room?.kind === 'boss' ? 'THE ARCHIVIST\u2019S DESK' : this.room?.kind === 'elite' ? 'A WEB, AND SOMETHING IN IT' : `DEN, FLOOR ${(this.room?.floor ?? 0) + 1}`;
    stamp(ctx, label, 760, 46, { size: 13, color: INK, angle: -0.015 });
    inkText(ctx, `TURN ${this.combat.turn}`, 1240, 46, { size: 12, font: FONT_MONO, align: 'right', color: ASH, weight: 'bold', spacing: 1 });
    inkLine(ctx, 34, 64, W - 34, 64, makeRng('rule-1'), { width: 1.4, amp: 0.5 });
  }

  /** the stage: player on the left, moths on the right, intents overhead. */
  drawStage(ctx) {
    const c = this.combat;
    const rng = makeRng('stage');
    ctx.save();
    if (c.shake > 0) ctx.translate((rng() - 0.5) * c.shake * 10, (rng() - 0.5) * c.shake * 8);
    // the player
    drawActor(ctx, 'player', 210, 336, 1.5, 'you', { lit: c.player.hp > 0 });
    // the moths
    const positions = enemyPositions(c.enemies.length);
    c.enemies.forEach((enemy, i) => {
      const pos = positions[i];
      if (enemy.dead) {
        ctx.globalAlpha = 0.25;
        drawActor(ctx, enemy.art, pos.x, pos.y + 26, 0.9, i);
        ctx.globalAlpha = 1;
        inkText(ctx, 'DUST', pos.x, pos.y + 60, { size: 12, font: FONT_MONO, align: 'center', color: ASH, weight: 'bold' });
        return;
      }
      const targeted = this.selected >= 0;
      if (targeted) inkCircle(ctx, pos.x, pos.y - 6, 96, makeRng(`ring${i}`), { color: SPOT, width: 2, dash: null });
      if (enemy.flash > 0) {
        ctx.save();
        ctx.globalAlpha = enemy.flash * 0.5;
        inkCircle(ctx, pos.x, pos.y - 6, 60, makeRng(`flash${i}`), { color: SPOT, fill: SPOT, width: 1 });
        ctx.restore();
      }
      drawActor(ctx, enemy.art, pos.x, pos.y - 6, enemy.art === 'archivist' ? 1.15 : 1.05, i);
      this.drawEnemyPlate(ctx, enemy, pos);
      this.drawIntent(ctx, enemy, pos);
    });
    ctx.restore();
  }

  /** the name, health bar and statuses under a moth. */
  drawEnemyPlate(ctx, enemy, pos) {
    const rng = makeRng(`plate-${enemy.uid}`);
    const bw = 170;
    const x = pos.x - bw / 2;
    const y = pos.y + 52;
    inkText(ctx, enemy.name.toUpperCase(), pos.x, y, { size: 12, font: FONT_MONO, align: 'center', weight: 'bold', spacing: 1 });
    inkRect(ctx, x, y + 8, bw, 12, rng, { width: 1.2 });
    const frac = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = SPOT;
    ctx.fillRect(x + 2, y + 10, (bw - 4) * frac, 8);
    inkText(ctx, `${enemy.hp}/${enemy.maxHp}`, pos.x, y + 32, { size: 10, font: FONT_NUM, align: 'center', color: ASH, weight: 'bold' });
    let sx = x;
    for (const [name, value] of Object.entries(enemy.statuses)) {
      if (!value) continue;
      this.drawStatusPip(ctx, name, value, sx, y + 38);
      sx += 44;
    }
    if (enemy.block > 0) this.drawBlockPip(ctx, enemy.block, x + bw - 18, y + 12);
  }

  /** a status tag: short name and its stack count. */
  drawStatusPip(ctx, name, value, x, y) {
    const rng = makeRng(`status-${name}-${x}`);
    const short = { burn: 'BRN', weak: 'WEAK', vulnerable: 'FRAG', strength: 'STR', scorch: 'SCOR' }[name] ?? name.slice(0, 4).toUpperCase();
    inkRect(ctx, x, y, 38, 15, rng, { width: 1, color: name === 'burn' ? SPOT : INK });
    inkText(ctx, `${short} ${value}`, x + 19, y + 11, { size: 9, font: FONT_MONO, align: 'center', weight: 'bold', color: name === 'burn' ? SPOT_DARK : INK });
  }

  /** a small shield with a number. */
  drawBlockPip(ctx, value, x, y) {
    const rng = makeRng(`block-${x}-${y}`);
    inkCircle(ctx, x, y, 14, rng, { fill: WAX, width: 1.4 });
    inkText(ctx, String(value), x, y + 5, { size: 13, font: FONT_NUM, align: 'center', weight: 'bold' });
  }

  /** the intent bubble above a moth: what it will do, before it does it. */
  drawIntent(ctx, enemy, pos) {
    const intent = enemy.intent;
    if (!intent) return;
    const rng = makeRng(`intent-${enemy.uid}-${enemy.turn}`);
    const x = pos.x;
    const y = pos.y - 132;
    const color = intent.kind === 'attack' ? SPOT_DARK : intent.kind === 'block' ? INK : OLIVE;
    inkRect(ctx, x - 36, y - 26, 72, 40, rng, { width: 1.6, color, fill: BONE });
    if (intent.kind === 'attack') {
      this.drawDagger(ctx, x - 18, y - 6, 1, color);
      inkText(ctx, `${intent.value}${intent.hits > 1 ? `x${intent.hits}` : ''}`, x + 6, y + 4, { size: 20, font: FONT_NUM, weight: 'bold', color, align: 'left' });
    } else if (intent.kind === 'block') {
      this.drawShield(ctx, x - 18, y - 6, 1, color);
      inkText(ctx, String(intent.value), x + 6, y + 4, { size: 20, font: FONT_NUM, weight: 'bold', color, align: 'left' });
    } else if (intent.kind === 'buff') {
      inkText(ctx, 'UP', x, y + 2, { size: 16, font: FONT_MONO, weight: 'bold', color, align: 'center' });
      inkText(ctx, intent.status.slice(0, 4).toUpperCase(), x, y + 10, { size: 8, font: FONT_MONO, color, align: 'center' });
    } else if (intent.kind === 'debuff') {
      this.drawEye(ctx, x, y - 8, 1, color);
      inkText(ctx, intent.status.slice(0, 4).toUpperCase(), x, y + 8, { size: 9, font: FONT_MONO, color, align: 'center', weight: 'bold' });
    }
  }

  /** a tiny dagger. */
  drawDagger(ctx, x, y, s, color) {
    const rng = makeRng(`dagger-${x}-${y}`);
    inkLine(ctx, x - 8 * s, y + 10 * s, x + 8 * s, y - 10 * s, rng, { color, width: 2.4 });
    inkLine(ctx, x - 8 * s, y + 2 * s, x - 2 * s, y + 8 * s, rng, { color, width: 1.6 });
  }

  /** a tiny shield. */
  drawShield(ctx, x, y, s, color) {
    const rng = makeRng(`shield-${x}-${y}`);
    inkBlob(ctx, [[x - 8 * s, y - 8 * s], [x + 8 * s, y - 8 * s], [x + 6 * s, y + 4 * s], [x, y + 10 * s], [x - 6 * s, y + 4 * s]], rng, { color, fill: WAX, amp: 0.6 });
  }

  /** a tiny eye. */
  drawEye(ctx, x, y, s, color) {
    const rng = makeRng(`eye-${x}-${y}`);
    inkBlob(ctx, [[x - 9 * s, y], [x, y - 5 * s], [x + 9 * s, y], [x, y + 5 * s]], rng, { color, fill: BONE, amp: 0.5 });
    inkCircle(ctx, x, y, 3 * s, rng, { color, fill: color, width: 0.8 });
  }

  /** the player's own numbers: health, block, statuses, energy. */
  drawHud(ctx) {
    const c = this.combat;
    const rng = makeRng('hud');
    // health block, left of the hand
    inkText(ctx, 'THE LAMPLIGHTER', 210, 430, { size: 12, font: FONT_MONO, align: 'center', weight: 'bold', spacing: 1 });
    inkRect(ctx, 130, 440, 160, 12, rng, { width: 1.2 });
    ctx.fillStyle = INK;
    ctx.fillRect(132, 442, 156 * Math.max(0, c.player.hp / c.player.maxHp), 8);
    inkText(ctx, `${c.player.hp}/${c.player.maxHp}`, 210, 466, { size: 13, font: FONT_NUM, align: 'center', weight: 'bold' });
    let sx = 130;
    for (const [name, value] of Object.entries(c.statuses)) {
      if (!value) continue;
      this.drawStatusPip(ctx, name, value, sx, 474);
      sx += 44;
    }
    if (c.block > 0) this.drawBlockPip(ctx, c.block, 300, 452);
    // energy
    inkCircle(ctx, 90, 600, 38, rng, { fill: INK, width: 2 });
    inkCircle(ctx, 90, 600, 32, rng, { color: SPOT, width: 1.4 });
    inkText(ctx, String(c.energy), 90, 614, { size: 38, font: FONT_NUM, color: BONE, align: 'center', weight: 'bold' });
    inkText(ctx, `/${c.energyForTurn()}`, 90, 646, { size: 13, font: FONT_MONO, color: ASH, align: 'center', weight: 'bold' });
    inkText(ctx, 'ENERGY', 90, 664, { size: 9, font: FONT_MONO, color: ASH, align: 'center', spacing: 2 });
  }

  /** the hand, fanned. */
  drawHand(ctx) {
    const c = this.combat;
    const n = c.hand.length;
    const total = n * HAND.cardW + (n - 1) * HAND.gap;
    const x0 = 390 + (760 - total) / 2;
    c.hand.forEach((card, i) => {
      const lift = this.hoverCard === i ? 16 : 0;
      const arc = Math.abs(i - (n - 1) / 2) * 4;
      const spent = defOf(card).cost > c.energy;
      drawCardFace(ctx, card, x0 + i * (HAND.cardW + HAND.gap), HAND.baseY + arc - lift, HAND.cardW, HAND.cardH, {
        lift: 0, spent, glow: this.selected === i ? 1 : null, seed: i,
      });
      inkText(ctx, String(i + 1), x0 + i * (HAND.cardW + HAND.gap) + 8, HAND.baseY + arc - lift + HAND.cardH - 4, { size: 10, font: FONT_MONO, color: ASH });
    });
    if (n === 0) inkText(ctx, 'the hand is empty', 760, 600, { size: 14, font: FONT_BODY, style: 'italic', color: ASH, align: 'center' });
  }

  /** the draw and discard piles in the corners. */
  drawPiles(ctx) {
    const c = this.combat;
    drawCardBack(ctx, 40, 646, 46, 60);
    inkText(ctx, `DRAW ${c.drawPile.length}`, 63, 636, { size: 10, font: FONT_MONO, align: 'center', weight: 'bold', spacing: 1 });
    drawCardBack(ctx, 1194, 646, 46, 60);
    inkText(ctx, `DISCARD ${c.discardPile.length}`, 1217, 636, { size: 10, font: FONT_MONO, align: 'center', weight: 'bold', spacing: 1 });
    if (c.exhaustPile.length > 0) inkText(ctx, `EXHAUST ${c.exhaustPile.length}`, 1217, 700, { size: 9, font: FONT_MONO, align: 'center', color: ASH });
  }

  /** the last few lines of the battle's notes, printed in the margin. */
  drawNotes(ctx) {
    const lines = this.combat.log.slice(-3);
    const rng = makeRng('notes');
    inkRect(ctx, 1000, 92, 244, 78, rng, { width: 0.9, color: ASH });
    inkText(ctx, 'FIELD NOTES', 1012, 108, { size: 9, font: FONT_MONO, color: ASH, weight: 'bold', spacing: 2 });
    let y = 124;
    for (const line of lines) {
      const color = line.tone === 'bad' ? SPOT_DARK : line.tone === 'good' ? OLIVE : INK;
      y = inkWrap(ctx, line.text, 1012, y, 220, 13, { size: 10.5, font: FONT_BODY, color, style: 'italic' }) + 1;
    }
  }

  /** floating numbers rising off the actors they belong to. */
  drawFloaters(ctx) {
    const positions = enemyPositions(this.combat.enemies.length);
    for (const f of this.combat.floaters) {
      const t = f.age / 1.4;
      const alpha = 1 - t * t;
      const base = f.side === 'player' ? { x: 210, y: 300 } : { x: positions[f.index]?.x ?? 760, y: 290 };
      const y = base.y - t * 54;
      const color = f.kind === 'damage' ? SPOT_DARK : f.kind === 'heal' ? OLIVE : f.kind === 'block' ? INK : f.kind === 'burn' ? SPOT : WAX;
      ctx.save();
      ctx.globalAlpha = alpha;
      inkText(ctx, f.text, base.x + (f.index % 3) * 8 - 8, y, { size: f.kind === 'damage' ? 24 : 16, font: FONT_NUM, weight: 'bold', color, align: 'center' });
      ctx.restore();
    }
  }
}
