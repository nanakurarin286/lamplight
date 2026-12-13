// titleView.js - the front page: the masthead, the one-line promise, the rules
// in three short columns, and the button that starts the descent.

import { drawActor, drawPaper } from './art.js';
import { sfx } from './audio.js';
import {
  ASH, BONE, FONT_BODY, FONT_DISPLAY, FONT_MONO, FONT_NUM, H, INK, OLIVE, PAPER, PAPER_DEEP,
  SPOT, SPOT_DARK, W, WAX, inkCircle, inkLine, inkRect, inkText, inkWrap,
} from './theme.js';
import { Button, drawButton } from './ui.js';
import { makeRng } from './rng.js';

/** the title screen. */
export class TitleView {
  constructor(app) {
    this.app = app;
    this.buttons = [];
  }

  enter() {
    this.beginBtn = new Button({ id: 'begin', x: 470, y: 520, w: 340, h: 62, label: 'Begin the Descent', key: 'Enter', style: 'primary', onClick: () => this.begin() });
    this.buttons = [this.beginBtn];
    this.app.buttons = this.buttons;
  }

  begin() {
    sfx.reward();
    this.app.newRun();
  }

  handleKey(key) {
    if (key === 'Enter' || key === ' ') { this.begin(); return true; }
    return false;
  }

  update() {}

  draw(ctx) {
    drawPaper(ctx, W, H);
    const rng = makeRng('title');
    inkRect(ctx, 18, 16, W - 36, H - 32, rng, { width: 2.4 });
    inkRect(ctx, 24, 22, W - 48, H - 44, rng, { width: 0.9 });
    // the masthead, set tight and big
    inkText(ctx, 'LAMPLIGHT', W / 2, 148, { size: 96, font: FONT_DISPLAY, weight: 'bold', align: 'center', spacing: 2 });
    inkLine(ctx, 240, 166, W - 240, 166, rng, { width: 3, amp: 0.6 });
    inkText(ctx, 'a descent into the Moth Court', W / 2, 196, { size: 22, font: FONT_BODY, style: 'italic', align: 'center', color: SPOT_DARK });
    inkText(ctx, 'a roguelike deckbuilder in two inks', W / 2, 222, { size: 12, font: FONT_MONO, align: 'center', color: ASH, spacing: 3 });
    // the two figures
    drawActor(ctx, 'player', 300, 330, 1.5, 'title');
    drawActor(ctx, 'moth', 980, 320, 1.5, 'title');
    drawActor(ctx, 'grub', 1090, 380, 0.8, 't');
    drawActor(ctx, 'archivist', 860, 380, 0.55, 't');
    // the rules, three short columns
    const cols = [
      ['THE DECK', 'Ten cards to start. Every den leaves one behind, and the deck remembers every choice.'],
      ['THE LANTERN', 'Three energy a turn, and the lantern dims as a fight drags on. Burn the moths fast, or keep your block.'],
      ['THE DESCENT', 'Eight floors to the Archivist\u2019s desk. You end every run there: with its fall, or with your light.'],
    ];
    cols.forEach(([head, body], i) => {
      const x = 180 + i * 320;
      inkText(ctx, head, x, 410, { size: 13, font: FONT_MONO, weight: 'bold', spacing: 2 });
      inkLine(ctx, x, 418, x + 260, 418, makeRng(`col${i}`), { width: 1.6, amp: 0.4 });
      inkWrap(ctx, body, x, 438, 260, 16, { size: 12.5, font: FONT_BODY, color: INK });
    });
    inkText(ctx, 'mouse to pick, 1-5 to play a card, E to end the turn, M to mute', W / 2, 500, { size: 11, font: FONT_MONO, align: 'center', color: ASH });
    for (const b of this.buttons) drawButton(ctx, b);
    inkText(ctx, 'printed in the Moth Court \u00b7 two inks \u00b7 no network', W / 2, 660, { size: 10, font: FONT_MONO, align: 'center', color: ASH });
  }
}
