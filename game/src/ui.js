// ui.js - the small furniture every screen shares: clickable buttons with a
// printed look, hover state, keyboard shortcuts and a tooltip. Views declare
// buttons; this file decides whether a click or a key hit one.

import { FONT_MONO, INK, PAPER, SPOT, inkRect, inkText, setFont } from './theme.js';
import { makeRng } from './rng.js';

/** a clickable thing: a box, a label, an optional shortcut and what it does. */
export class Button {
  constructor({ id, x, y, w, h, label, sub = '', key = null, enabled = true, onClick = null, style = 'ink' }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.label = label;
    this.sub = sub;
    this.key = key;
    this.enabled = enabled;
    this.onClick = onClick;
    this.style = style;
    this.hover = false;
    this.pressed = 0;
  }

  /** whether a point is inside. */
  contains(px, py) {
    return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
  }

  /** fire the button. */
  fire() {
    if (!this.enabled) return false;
    this.pressed = 1;
    if (this.onClick) this.onClick(this);
    return true;
  }
}

/** draw one button: a stamped box, vermilion when hovered or primary. */
export function drawButton(ctx, button) {
  const rng = makeRng(`btn-${button.id}`);
  const primary = button.style === 'primary';
  const lit = button.hover && button.enabled;
  const base = primary ? SPOT : INK;
  const color = button.enabled ? base : '#9a8f78';
  ctx.save();
  if (lit) {
    ctx.fillStyle = primary ? 'rgba(196,66,39,0.12)' : 'rgba(29,25,19,0.08)';
    ctx.fillRect(button.x, button.y, button.w, button.h);
  }
  inkRect(ctx, button.x, button.y, button.w, button.h, rng, { color, width: lit ? 2.6 : 1.8, amp: 0.8 });
  if (primary && button.enabled) {
    inkRect(ctx, button.x + 3, button.y + 3, button.w - 6, button.h - 6, rng, { color, width: 0.8, amp: 0.5 });
  }
  const cx = button.x + button.w / 2;
  const cy = button.y + button.h / 2;
  setFont(ctx, { size: 17, font: FONT_MONO, color, weight: 'bold', spacing: 1.5, align: 'center' });
  ctx.fillText(button.label.toUpperCase(), cx, cy + (button.sub ? -2 : 6));
  if (button.sub) {
    setFont(ctx, { size: 10.5, font: FONT_MONO, color, align: 'center', spacing: 0.5 });
    ctx.fillText(button.sub, cx, cy + 14);
  }
  if (button.key) {
    setFont(ctx, { size: 9, font: FONT_MONO, color, align: 'right', spacing: 1 });
    ctx.fillText(`[${button.key}]`, button.x + button.w - 6, button.y + 11);
  }
  ctx.restore();
}

/** a row of buttons, laid out left to right. */
export function buttonRow(buttons, x, y, gap = 14) {
  let xx = x;
  for (const b of buttons) {
    b.x = xx;
    b.y = y;
    xx += b.w + gap;
  }
  return buttons;
}

/** the topmost button under a point, or null. */
export function hitButton(buttons, px, py) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (b.enabled && b.contains(px, py)) return b;
  }
  return null;
}

/** a keyed button for a key event, or null. */
export function hitKey(buttons, key) {
  const k = key.length === 1 ? key.toLowerCase() : key;
  return buttons.find((b) => b.enabled && b.key && b.key.toLowerCase() === k) ?? null;
}

/** the hover bookkeeping for one frame: returns the button under the pointer. */
export function hoverButtons(buttons, px, py) {
  let hit = null;
  for (const b of buttons) {
    b.hover = b.enabled && b.contains(px, py);
    if (b.hover) hit = b;
  }
  return hit;
}

/** a small tooltip box near the pointer. */
export function drawTooltip(ctx, text, x, y, maxW = 280) {
  if (!text) return;
  const rng = makeRng(`tip-${text}`);
  setFont(ctx, { size: 12, font: FONT_MONO });
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const t = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(t).width > maxW - 16 && line !== '') {
      lines.push(line);
      line = word;
    } else line = t;
  }
  if (line) lines.push(line);
  const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 16);
  const h = lines.length * 15 + 10;
  const bx = Math.min(x + 14, 1280 - w - 8);
  const by = Math.min(y + 14, 720 - h - 8);
  ctx.fillStyle = PAPER;
  ctx.fillRect(bx, by, w, h);
  inkRect(ctx, bx, by, w, h, rng, { width: 1.2, amp: 0.5 });
  lines.forEach((l, i) => inkText(ctx, l, bx + 8, by + 18 + i * 15, { size: 12, font: FONT_MONO, color: INK }));
}
