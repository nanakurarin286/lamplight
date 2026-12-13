// resultView.js - the slip at the end of a run: what you reached, what you
// killed, the deck you die with or live with, and the button that starts again.

import { drawActor, drawCardFace, drawPaper } from './art.js';
import { sfx } from './audio.js';
import { runSummary } from './run.js';
import {
  ASH, BONE, FONT_BODY, FONT_DISPLAY, FONT_MONO, FONT_NUM, H, INK, OLIVE, PAPER_DEEP,
  SPOT, SPOT_DARK, W, inkCircle, inkLine, inkRect, inkText, inkWrap,
} from './theme.js';
import { Button, drawButton } from './ui.js';
import { makeRng } from './rng.js';

/** the end-of-run screen. */
export class ResultView {
  constructor(app, run) {
    this.app = app;
    this.run = run;
    this.buttons = [];
  }

  enter() {
    this.againBtn = new Button({ id: 'again', x: 500, y: 600, w: 280, h: 56, label: 'Descend Again', key: 'Enter', style: 'primary', onClick: () => this.app.newRun() });
    this.buttons = [this.againBtn];
    this.app.buttons = this.buttons;
    if (this.run.won) sfx.win(); else sfx.lose();
  }

  handleKey(key) {
    if (key === 'Enter' || key === ' ') { this.app.newRun(); return true; }
    return false;
  }

  update() {}

  draw(ctx) {
    const run = this.run;
    const p = run.player;
    drawPaper(ctx, W, H);
    const rng = makeRng('result');
    inkRect(ctx, 18, 16, W - 36, H - 32, rng, { width: 2.4 });
    inkRect(ctx, 24, 22, W - 48, H - 44, rng, { width: 0.9 });
    inkText(ctx, run.won ? 'THE DESK IS CLEAR' : 'THE LANTERN IS OUT', W / 2, 120, { size: 56, font: FONT_DISPLAY, weight: 'bold', align: 'center', color: run.won ? INK : SPOT_DARK });
    inkLine(ctx, 260, 138, W - 260, 138, rng, { width: 2.4, amp: 0.6 });
    inkText(ctx, run.won ? 'You put out the Archivist. The Moth Court goes quiet.' : 'The moths take the light. Every run ends at the desk, one way or another.', W / 2, 172, { size: 18, font: FONT_BODY, style: 'italic', align: 'center', color: SPOT_DARK });
    drawActor(ctx, run.won ? 'player' : 'archivist', 300, 360, run.won ? 1.7 : 1.3, 'end', { lit: run.won });
    drawActor(ctx, run.won ? 'archivist' : 'moth', 980, 380, run.won ? 0.7 : 1.6, 'end2');

    // the tally
    const rows = [
      ['FLOOR', `${Math.min(8, (p.floorReached ?? 0) + 1)} / 8`],
      ['FIGHTS', String(p.fights)],
      ['MOTHS', String(p.kills)],
      ['CARDS TAKEN', String(p.cardsTaken)],
      ['DECK', String(p.deck.length)],
      ['LIFE LEFT', `${p.hp} / ${p.maxHp}`],
    ];
    rows.forEach(([k, v], i) => {
      const x = 470 + (i % 3) * 140;
      const y = 440 + Math.floor(i / 3) * 54;
      inkText(ctx, k, x, y, { size: 10, font: FONT_MONO, color: ASH, weight: 'bold', spacing: 1.5 });
      inkText(ctx, v, x, y + 24, { size: 24, font: FONT_NUM, weight: 'bold' });
    });
    inkWrap(ctx, runSummary(run), 470, 556, 420, 17, { size: 12, font: FONT_BODY, color: ASH, style: 'italic' });
    for (const b of this.buttons) drawButton(ctx, b);
    inkText(ctx, `seed ${run.seed}`, 40, 690, { size: 10, font: FONT_MONO, color: ASH });
  }
}
