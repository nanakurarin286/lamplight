// rewardView.js - the two pauses between fights: the card a den leaves behind
// (pick one of three, or none, and the other two are gone), and the ember hearth
// (mend one card, or rest for health - never both). Both write to the run and
// hand it back to the map.

import { drawPaper, drawCardFace, sectionHead, stamp } from './art.js';
import { sfx } from './audio.js';
import { cardText, canUpgrade, cardName } from './cards.js';
import { heal, restAmount, takeCard, upgradeCard, upgradableCards } from './rewards.js';
import {
  ASH, BONE, FONT_BODY, FONT_DISPLAY, FONT_MONO, FONT_NUM, H, INK, OLIVE, PAPER_DEEP,
  SPOT, SPOT_DARK, W, WAX, inkCircle, inkLine, inkRect, inkText, inkWrap,
} from './theme.js';
import { Button, drawButton } from './ui.js';
import { makeRng } from './rng.js';

/** the card-reward screen after a fight. */
export class RewardView {
  constructor(app, run, offers, { elite = false, boss = false } = {}) {
    this.app = app;
    this.run = run;
    this.offers = offers;
    this.elite = elite;
    this.boss = boss;
    this.buttons = [];
    this.hover = -1;
    this.taken = null;
    this.healed = heal(run.player, 4 + Math.round(run.player.maxHp * 0.05));
  }

  enter() {
    this.skipBtn = new Button({ id: 'skip', x: 700, y: 596, w: 210, h: 48, label: 'Take Nothing', sub: 'the deck stays lean', key: 's', onClick: () => this.skip() });
    this.contBtn = new Button({ id: 'continue', x: 700, y: 596, w: 210, h: 48, label: 'Onward', key: 'Enter', style: 'primary', onClick: () => this.done() });
    this.cardButtons = this.offers.map((card, i) => new Button({
      id: `offer-${card.uid}`, x: 120 + i * 260, y: 200, w: 216, h: 280, label: '',
      onClick: () => this.take(i),
    }));
    this.buttons = [...this.cardButtons, this.skipBtn];
    this.app.buttons = this.buttons;
  }

  take(i) {
    if (this.taken !== null) return;
    this.taken = i;
    takeCard(this.run.player, this.offers[i]);
    this.offers = [this.offers[i]];
    this.buttons = [this.contBtn];
    this.app.buttons = this.buttons;
    sfx.reward();
  }

  skip() {
    this.taken = -1;
    this.offers = [];
    this.buttons = [this.contBtn];
    this.app.buttons = this.buttons;
    sfx.click();
  }

  done() {
    this.app.backToMap();
  }

  handleKey(key) {
    const n = Number(key);
    if (this.taken === null && Number.isInteger(n) && n >= 1 && n <= this.offers.length) {
      this.take(n - 1);
      return true;
    }
    if ((key === 'Enter' || key === ' ') && this.taken !== null) {
      this.done();
      return true;
    }
    if (key.toLowerCase() === 's' && this.taken === null) {
      this.skip();
      return true;
    }
    return false;
  }

  update() {
    this.cardButtons?.forEach((b, i) => { b.hover = b.contains(this.app.mx, this.app.my); if (b.hover) this.hover = i; });
  }

  draw(ctx) {
    drawPaper(ctx, W, H);
    const rng = makeRng('reward-frame');
    inkRect(ctx, 18, 16, W - 36, H - 32, rng, { width: 2.2 });
    inkRect(ctx, 24, 22, W - 48, H - 44, rng, { width: 0.9 });
    inkText(ctx, 'LAMPLIGHT', 40, 52, { size: 24, font: FONT_DISPLAY, weight: 'bold', spacing: 1 });
    stamp(ctx, this.boss ? 'THE DESK IS CLEAR' : this.elite ? 'THE WEB IS CUT' : 'THE DEN IS QUIET', 760, 46, { size: 13, color: INK, angle: -0.015 });

    sectionHead(ctx, this.taken === null ? 'the moths leave something behind: take one' : 'taken', 96, 130, 700);
    if (this.taken === null) {
      this.offers.forEach((card, i) => {
        const x = 120 + i * 260;
        drawCardFace(ctx, card, x, 180 - (this.hover === i ? 10 : 0), 216, 280, { glow: this.hover === i ? 1 : null, seed: i });
        inkText(ctx, `${i + 1}`, x + 12, 476, { size: 12, font: FONT_MONO, color: ASH });
        inkText(ctx, cardText(card), x + 108, 476, { size: 11, font: FONT_BODY, color: ASH, align: 'center' });
      });
    } else if (this.taken >= 0) {
      drawCardFace(ctx, this.offers[0], 340, 180, 216, 280, { seed: 0 });
      inkText(ctx, 'A new card, tucked into your deck.', 560, 300, { size: 16, font: FONT_BODY, style: 'italic' });
    } else {
      inkText(ctx, 'You leave it all on the floor. Leaner is sometimes sharper.', 340, 300, { size: 16, font: FONT_BODY, style: 'italic' });
    }

    // the side column: what the fight cost and what it gave back
    const p = this.run.player;
    sectionHead(ctx, 'the ledger', 700, 130, 480);
    inkText(ctx, `LIFE  ${p.hp} / ${p.maxHp}`, 700, 170, { size: 16, font: FONT_MONO, weight: 'bold' });
    inkText(ctx, `+${this.healed} from the wreck of the room`, 700, 192, { size: 12, font: FONT_BODY, style: 'italic', color: OLIVE });
    inkText(ctx, `DECK  ${p.deck.length} cards`, 700, 218, { size: 16, font: FONT_MONO, weight: 'bold' });
    inkWrap(ctx, this.elite ? 'An elite leaves better cards than a den does.' : this.boss ? 'The Archivist is done. The Court is quiet.' : 'A den leaves a card, and a little light.', 700, 250, 470, 18, { size: 13, font: FONT_BODY, color: ASH });

    for (const b of this.buttons) drawButton(ctx, b);
  }
}

/** the campfire: mend a card from the deck, or rest and heal. */
export class CampView {
  constructor(app, run) {
    this.app = app;
    this.run = run;
    this.buttons = [];
    this.mode = 'choose';
    this.chosen = null;
    this.healed = 0;
    this.scroll = 0;
  }

  enter() {
    this.restBtn = new Button({ id: 'rest', x: 700, y: 210, w: 230, h: 56, label: 'Rest', sub: `heal ${restAmount(this.run.player)}`, key: 'r', onClick: () => this.rest() });
    this.mendBtn = new Button({ id: 'mend', x: 700, y: 282, w: 230, h: 56, label: 'Mend a Card', sub: 'upgrade one', key: 'm', onClick: () => this.mendMode() });
    this.leaveBtn = new Button({ id: 'leave', x: 700, y: 380, w: 230, h: 48, label: 'Onward', key: 'Enter', style: 'primary', onClick: () => this.app.backToMap() });
    this.buttons = [this.restBtn, this.mendBtn];
    this.app.buttons = this.buttons;
  }

  rest() {
    if (this.mode !== 'choose') return;
    this.healed = heal(this.run.player, restAmount(this.run.player));
    this.mode = 'rested';
    this.buttons = [this.leaveBtn];
    this.app.buttons = this.buttons;
    sfx.heal();
  }

  mendMode() {
    if (this.mode !== 'choose') return;
    const cards = upgradableCards(this.run.player);
    if (cards.length === 0) {
      this.mode = 'nothing';
      this.buttons = [this.leaveBtn];
      this.app.buttons = this.buttons;
      return;
    }
    this.mode = 'mend';
    this.cardButtons = cards.map((card, i) => new Button({
      id: `mend-${card.uid}`, x: 100 + (i % 4) * 142, y: 210 + Math.floor(i / 4) * 190, w: 128, h: 176, label: '',
      onClick: () => this.mend(card.uid),
    }));
    this.buttons = [...this.cardButtons, this.leaveBtn];
    this.app.buttons = this.buttons;
  }

  mend(uid) {
    if (this.mode !== 'mend') return;
    if (upgradeCard(this.run.player, uid)) {
      this.mode = 'mended';
      this.chosen = this.run.player.deck.find((c) => c.uid === uid);
      this.buttons = [this.leaveBtn];
      this.app.buttons = this.buttons;
      sfx.reward();
    }
  }

  handleKey(key) {
    if (this.mode === 'choose' && key.toLowerCase() === 'r') { this.rest(); return true; }
    if (this.mode === 'choose' && key.toLowerCase() === 'm') { this.mendMode(); return true; }
    if ((this.mode === 'rested' || this.mode === 'mended' || this.mode === 'nothing') && (key === 'Enter' || key === ' ')) {
      this.app.backToMap();
      return true;
    }
    return false;
  }

  update() {
    this.cardButtons?.forEach((b) => { b.hover = b.contains(this.app.mx, this.app.my); });
  }

  draw(ctx) {
    drawPaper(ctx, W, H);
    const rng = makeRng('camp-frame');
    inkRect(ctx, 18, 16, W - 36, H - 32, rng, { width: 2.2 });
    inkRect(ctx, 24, 22, W - 48, H - 44, rng, { width: 0.9 });
    inkText(ctx, 'LAMPLIGHT', 40, 52, { size: 24, font: FONT_DISPLAY, weight: 'bold', spacing: 1 });
    stamp(ctx, 'A WARM HEARTH', 760, 46, { size: 13, color: SPOT, angle: -0.02 });
    sectionHead(ctx, 'the ember room: one favour only', 96, 130, 560);
    // a fire, drawn plainly
    const fx = 340;
    const fy = 420;
    for (let i = 0; i < 7; i++) {
      const h = 60 + i * 10;
      inkLine(ctx, fx, fy, fx + Math.sin(i) * 26, fy - h - Math.abs(Math.sin(i * 2)) * 30, makeRng(`fire${i}`), { color: i % 2 ? SPOT : SPOT_DARK, width: 3 - i * 0.2, amp: 3 });
    }
    inkRect(ctx, fx - 60, fy, 120, 16, makeRng('logs'), { width: 2, fill: PAPER_DEEP });
    inkText(ctx, 'one favour: rest, or mend', fx, fy + 62, { size: 14, font: FONT_BODY, style: 'italic', align: 'center', color: ASH });

    if (this.mode === 'mend') {
      sectionHead(ctx, 'mend one card', 96, 190, 560);
      upgradableCards(this.run.player).slice(0, 8).forEach((card, i) => {
        const x = 100 + (i % 4) * 142;
        const y = 210 + Math.floor(i / 4) * 190;
        drawCardFace(ctx, card, x, y, 128, 176, { seed: i, glow: this.cardButtons[i]?.hover ? 1 : null });
      });
    } else if (this.mode === 'mended') {
      drawCardFace(ctx, this.chosen, 260, 220, 160, 220, { seed: 1 });
      inkText(ctx, `${cardName(this.chosen)} is mended.`, 450, 330, { size: 18, font: FONT_BODY, style: 'italic' });
    } else if (this.mode === 'rested') {
      inkText(ctx, `You sleep by the fire. +${this.healed} life.`, 260, 330, { size: 18, font: FONT_BODY, style: 'italic' });
    } else if (this.mode === 'nothing') {
      inkText(ctx, 'Every card you own is already mended.', 260, 330, { size: 18, font: FONT_BODY, style: 'italic' });
    }
    // the status column
    const p = this.run.player;
    sectionHead(ctx, 'you, just now', 700, 130, 480);
    inkText(ctx, `LIFE  ${p.hp} / ${p.maxHp}`, 700, 170, { size: 16, font: FONT_MONO, weight: 'bold' });
    for (const b of this.buttons) drawButton(ctx, b);
  }
}
