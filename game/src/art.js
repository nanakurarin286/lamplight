// art.js - everything drawn that is not a word: the lamplighter, the moths, the
// card faces, the paper. Two inks only (black and vermilion), halftone for shade,
// wobbly rules for edges. Each drawing seeds its own little rng so the wobble is
// steady from frame to frame instead of boiling.

import { makeRng } from './rng.js';
import {
  ASH, BONE, FONT_BODY, FONT_DISPLAY, FONT_MONO, FONT_NUM, INK, OLIVE, PAPER, PAPER_DEEP,
  PAPER_SHADOW, SPOT, SPOT_DARK, WAX, halftone, inkBlob, inkCircle, inkLine, inkRect,
  inkText, inkWrap, setFont,
} from './theme.js';
import { CARDS, cardName, cardText } from './cards.js';

/** a fixed-seed rng for one drawing, so its wobble never changes. */
const steady = (seed) => makeRng(`lamplight-art-${seed}`);

/** the paper ground of a whole screen: cream sheet, mottling, a printed rule at the foot. */
export function drawPaper(ctx, w, h) {
  const rng = steady(`paper${w}x${h}`);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(120,96,56,${(0.02 + rng() * 0.04).toFixed(3)})`;
    const x = rng() * w;
    const y = rng() * h;
    const r = 8 + rng() * 46;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.3 + rng() * 0.5), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  inkLine(ctx, 24, h - 18, w - 24, h - 18, rng, { color: INK, width: 1, amp: 0.6 });
}

/** a section head in the zine's manner: a small caps label over a heavy rule. */
export function sectionHead(ctx, label, x, y, w, { color = INK } = {}) {
  const rng = steady(`head-${label}-${x}-${y}`);
  inkText(ctx, label.toUpperCase(), x, y, { size: 13, font: FONT_MONO, color, spacing: 3, weight: 'bold' });
  inkLine(ctx, x, y + 7, x + w, y + 7, rng, { color, width: 2.4, amp: 0.7 });
}

/** a stamp: a boxed word, slightly askew, the way a zine stamps a section. */
export function stamp(ctx, word, x, y, { color = SPOT, size = 15, angle = -0.06 } = {}) {
  const rng = steady(`stamp-${word}-${x}-${y}`);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  setFont(ctx, { size, font: FONT_MONO, weight: 'bold', spacing: 2 });
  const w = ctx.measureText(word).width + 14;
  inkRect(ctx, -w / 2, -size, w, size + 10, rng, { color, width: 2, amp: 0.8 });
  inkText(ctx, word, -w / 2 + 7, 0, { size, font: FONT_MONO, color, weight: 'bold', spacing: 2 });
  ctx.restore();
}

// ---------------------------------------------------------------- actors

/** a moth with three-tone wings: ink body, halftone shade, vermilion eye spot. */
function moth(ctx, x, y, s, seed, { hurt = 0 } = {}) {
  const rng = steady(`moth${seed}`);
  const flap = 1;
  // wings
  for (const side of [-1, 1]) {
    inkBlob(ctx, [
      [x, y - 6 * s],
      [x + side * 34 * s * flap, y - 30 * s],
      [x + side * 44 * s * flap, y - 2 * s],
      [x + side * 26 * s, y + 20 * s],
      [x + side * 4 * s, y + 8 * s],
    ], rng, { fill: PAPER_DEEP, amp: 1.2 });
    inkBlob(ctx, [
      [x, y - 2 * s],
      [x + side * 26 * s, y + 16 * s],
      [x + side * 20 * s, y + 34 * s],
      [x + side * 2 * s, y + 18 * s],
    ], rng, { fill: PAPER_DEEP, amp: 1 });
    inkCircle(ctx, x + side * 26 * s, y - 12 * s, 5 * s, rng, { fill: SPOT, width: 1.2 });
    inkCircle(ctx, x + side * 15 * s, y + 22 * s, 3 * s, rng, { fill: INK, width: 1 });
  }
  // body
  inkBlob(ctx, [
    [x - 5 * s, y - 18 * s], [x + 5 * s, y - 18 * s], [x + 7 * s, y + 20 * s], [x - 7 * s, y + 20 * s],
  ], rng, { fill: INK, amp: 0.7 });
  // antennae
  inkLine(ctx, x - 3 * s, y - 18 * s, x - 14 * s, y - 34 * s, rng, { width: 1.4 });
  inkLine(ctx, x + 3 * s, y - 18 * s, x + 14 * s, y - 34 * s, rng, { width: 1.4 });
  inkCircle(ctx, x - 14 * s, y - 34 * s, 1.8 * s, rng, { fill: INK, width: 1 });
  inkCircle(ctx, x + 14 * s, y - 34 * s, 1.8 * s, rng, { fill: INK, width: 1 });
  // eyes
  inkCircle(ctx, x - 3 * s, y - 12 * s, 1.6 * s, rng, { fill: BONE, width: 0.8 });
  inkCircle(ctx, x + 3 * s, y - 12 * s, 1.6 * s, rng, { fill: BONE, width: 0.8 });
}

/** a fat grub: ringed segments and a small honest face. */
function grub(ctx, x, y, s, seed) {
  const rng = steady(`grub${seed}`);
  for (let i = 3; i >= 0; i--) {
    inkCircle(ctx, x + (i - 1.5) * 14 * s, y + Math.sin(i) * 4 * s, (16 - i * 1.6) * s, rng, { fill: i % 2 ? PAPER_DEEP : BONE, width: 1.6 });
  }
  inkCircle(ctx, x + 22 * s, y - 6 * s, 9 * s, rng, { fill: BONE, width: 1.6 });
  inkCircle(ctx, x + 25 * s, y - 8 * s, 1.6 * s, rng, { fill: INK, width: 0.8 });
  inkCircle(ctx, x + 18 * s, y - 9 * s, 1.6 * s, rng, { fill: INK, width: 0.8 });
  inkLine(ctx, x + 24 * s, y + 2 * s, x + 30 * s, y + 8 * s, rng, { width: 1.2 });
}

/** a skipper: a small dart with a long wake of dust. */
function skipper(ctx, x, y, s, seed) {
  const rng = steady(`skip${seed}`);
  for (let i = 0; i < 5; i++) inkCircle(ctx, x - 26 * s - i * 9 * s, y + (rng() - 0.5) * 10 * s, (3 - i * 0.4) * s, rng, { color: ASH, width: 0.9 });
  inkBlob(ctx, [[x - 10 * s, y], [x + 18 * s, y - 16 * s], [x + 30 * s, y], [x + 18 * s, y + 16 * s]], rng, { fill: PAPER_DEEP, amp: 1 });
  inkBlob(ctx, [[x - 10 * s, y], [x + 10 * s, y - 6 * s], [x + 10 * s, y + 6 * s]], rng, { fill: INK, amp: 0.6 });
  inkCircle(ctx, x + 22 * s, y - 2 * s, 2 * s, rng, { fill: SPOT, width: 1 });
}

/** a beetle in wax armour: plated back, heavy horn. */
function beetle(ctx, x, y, s, seed) {
  const rng = steady(`beetle${seed}`);
  inkBlob(ctx, [[x - 28 * s, y + 14 * s], [x - 18 * s, y - 16 * s], [x + 18 * s, y - 16 * s], [x + 28 * s, y + 14 * s]], rng, { fill: PAPER_DEEP, amp: 1 });
  for (let i = 0; i < 3; i++) {
    inkLine(ctx, x - 20 * s + i * 12 * s, y - 14 * s, x - 22 * s + i * 12 * s, y + 12 * s, rng, { width: 1.4 });
  }
  inkBlob(ctx, [[x + 20 * s, y - 4 * s], [x + 38 * s, y - 14 * s], [x + 40 * s, y + 2 * s], [x + 22 * s, y + 8 * s]], rng, { fill: WAX, amp: 0.8 });
  inkCircle(ctx, x - 12 * s, y - 2 * s, 2.2 * s, rng, { fill: INK, width: 0.8 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) inkLine(ctx, x + (i - 1) * 10 * s, y + 12 * s, x + (i - 1) * 14 * s + side * 8 * s, y + 26 * s, rng, { width: 1.4 });
  }
}

/** the lantern eater: a huge moth with a lantern caught in its jaws. */
function eater(ctx, x, y, s, seed) {
  const rng = steady(`eater${seed}`);
  moth(ctx, x, y - 8 * s, s * 1.15, `${seed}-m`);
  inkCircle(ctx, x, y + 22 * s, 10 * s, rng, { fill: SPOT, width: 1.8 });
  inkCircle(ctx, x, y + 22 * s, 4.6 * s, rng, { fill: BONE, width: 1 });
  inkBlob(ctx, [[x - 12 * s, y + 16 * s], [x - 4 * s, y + 30 * s], [x - 14 * s, y + 34 * s]], rng, { fill: INK, amp: 0.6 });
  inkBlob(ctx, [[x + 12 * s, y + 16 * s], [x + 4 * s, y + 30 * s], [x + 14 * s, y + 34 * s]], rng, { fill: INK, amp: 0.6 });
}

/** the collector: a tall moth pinned with a hat and a case of needles. */
function collector(ctx, x, y, s, seed) {
  const rng = steady(`collector${seed}`);
  moth(ctx, x, y, s, `${seed}-m`);
  inkBlob(ctx, [[x - 34 * s, y - 40 * s], [x + 34 * s, y - 40 * s], [x + 20 * s, y - 52 * s], [x - 20 * s, y - 52 * s]], rng, { fill: INK, amp: 0.8 });
  inkRect(ctx, x - 46 * s, y + 30 * s, 92 * s, 26 * s, rng, { width: 1.4, fill: PAPER_DEEP });
  for (let i = 0; i < 5; i++) inkLine(ctx, x - 36 * s + i * 18 * s, y + 34 * s, x - 36 * s + i * 18 * s, y + 52 * s, rng, { color: SPOT, width: 1.4 });
}

/** the archivist: a great hooded moth at a lectern, the boss. */
function archivist(ctx, x, y, s, seed) {
  const rng = steady(`arch${seed}`);
  for (const side of [-1, 1]) {
    inkBlob(ctx, [[x, y - 10 * s], [x + side * 70 * s, y - 60 * s], [x + side * 86 * s, y + 10 * s], [x + side * 40 * s, y + 40 * s]], rng, { fill: PAPER_DEEP, amp: 1.4 });
    halftone(ctx, x + (side < 0 ? -86 : 40) * s, y - 60 * s, 46 * s, 100 * s, rng, { gap: 5, maxR: 2.2, fade: 0.7 });
  }
  inkBlob(ctx, [[x - 26 * s, y - 20 * s], [x + 26 * s, y - 20 * s], [x + 22 * s, y + 56 * s], [x - 22 * s, y + 56 * s]], rng, { fill: INK, amp: 1 });
  inkBlob(ctx, [[x - 34 * s, y - 22 * s], [x, y - 62 * s], [x + 34 * s, y - 22 * s]], rng, { fill: INK, amp: 1 });
  inkCircle(ctx, x - 9 * s, y - 26 * s, 3 * s, rng, { fill: SPOT, width: 1 });
  inkCircle(ctx, x + 9 * s, y - 26 * s, 3 * s, rng, { fill: SPOT, width: 1 });
  inkLine(ctx, x - 20 * s, y - 62 * s, x - 34 * s, y - 82 * s, rng, { width: 1.6 });
  inkLine(ctx, x + 20 * s, y - 62 * s, x + 34 * s, y - 82 * s, rng, { width: 1.6 });
  inkRect(ctx, x - 30 * s, y + 56 * s, 60 * s, 12 * s, rng, { width: 1.6, fill: PAPER_DEEP });
}

/** the lamplighter: a small figure with a hood, a pole and a burning lantern. */
export function lamplighter(ctx, x, y, s, seed = 'you', { lit = true } = {}) {
  const rng = steady(`lamp${seed}`);
  // cloak
  inkBlob(ctx, [[x - 20 * s, y + 40 * s], [x - 12 * s, y - 18 * s], [x + 12 * s, y - 18 * s], [x + 20 * s, y + 40 * s]], rng, { fill: INK, amp: 0.9 });
  // hood
  inkBlob(ctx, [[x - 14 * s, y - 16 * s], [x - 10 * s, y - 40 * s], [x + 10 * s, y - 40 * s], [x + 14 * s, y - 16 * s]], rng, { fill: INK, amp: 0.8 });
  // face
  inkCircle(ctx, x, y - 24 * s, 8 * s, rng, { fill: BONE, width: 1.2 });
  inkCircle(ctx, x - 3 * s, y - 25 * s, 1.2 * s, rng, { fill: INK, width: 0.6 });
  inkCircle(ctx, x + 3 * s, y - 25 * s, 1.2 * s, rng, { fill: INK, width: 0.6 });
  // pole and lantern
  inkLine(ctx, x + 18 * s, y + 34 * s, x + 30 * s, y - 44 * s, rng, { width: 2 });
  inkRect(ctx, x + 22 * s, y - 58 * s, 16 * s, 18 * s, rng, { width: 1.4, fill: lit ? SPOT : ASH });
  if (lit) {
    inkCircle(ctx, x + 30 * s, y - 50 * s, 4 * s, rng, { fill: BONE, width: 0.8 });
    for (let i = 0; i < 6; i++) inkLine(ctx, x + 30 * s, y - 66 * s, x + 30 * s + (rng() - 0.5) * 16 * s, y - 78 * s - rng() * 6 * s, rng, { color: SPOT, width: 1.1, amp: 1.5 });
  }
  // feet
  inkBlob(ctx, [[x - 18 * s, y + 40 * s], [x - 4 * s, y + 40 * s], [x - 6 * s, y + 48 * s], [x - 20 * s, y + 48 * s]], rng, { fill: INK, amp: 0.4 });
  inkBlob(ctx, [[x + 4 * s, y + 40 * s], [x + 18 * s, y + 40 * s], [x + 20 * s, y + 48 * s], [x + 6 * s, y + 48 * s]], rng, { fill: INK, amp: 0.4 });
}

/** draw one actor by its art name. */
export function drawActor(ctx, kind, x, y, s, seed = 0, opts = {}) {
  ctx.save();
  switch (kind) {
    case 'player': lamplighter(ctx, x, y, s, 'you', opts); break;
    case 'moth': moth(ctx, x, y, s, seed, opts); break;
    case 'grub': grub(ctx, x, y, s, seed); break;
    case 'skipper': skipper(ctx, x, y, s, seed); break;
    case 'beetle': beetle(ctx, x, y, s, seed); break;
    case 'eater': eater(ctx, x, y, s, seed); break;
    case 'collector': collector(ctx, x, y, s, seed); break;
    case 'archivist': archivist(ctx, x, y, s, seed); break;
    default: inkCircle(ctx, x, y, 12 * s, steady(`blob${kind}`), { fill: PAPER_DEEP });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- card faces

/** the little woodcut on a card, by its icon name. */
function cardIcon(ctx, icon, x, y, s, seed) {
  const rng = steady(`icon-${icon}-${seed}`);
  switch (icon) {
    case 'strike':
      inkLine(ctx, x - 14 * s, y + 14 * s, x + 14 * s, y - 14 * s, rng, { width: 3.4, amp: 0.6 });
      inkLine(ctx, x - 8 * s, y - 10 * s, x + 6 * s, y + 4 * s, rng, { width: 2, amp: 0.4 });
      inkCircle(ctx, x - 14 * s, y + 14 * s, 3.4 * s, rng, { fill: INK, width: 1 });
      break;
    case 'shield':
      inkBlob(ctx, [[x - 14 * s, y - 12 * s], [x + 14 * s, y - 12 * s], [x + 10 * s, y + 8 * s], [x, y + 16 * s], [x - 10 * s, y + 8 * s]], rng, { fill: WAX, amp: 0.9 });
      inkCircle(ctx, x, y - 2 * s, 4 * s, rng, { fill: PAPER, width: 1 });
      break;
    case 'flame':
      inkBlob(ctx, [[x, y - 18 * s], [x + 10 * s, y + 2 * s], [x + 4 * s, y + 16 * s], [x - 4 * s, y + 16 * s], [x - 10 * s, y + 2 * s]], rng, { fill: SPOT, amp: 0.8 });
      inkBlob(ctx, [[x, y - 6 * s], [x + 5 * s, y + 6 * s], [x, y + 12 * s], [x - 5 * s, y + 6 * s]], rng, { fill: BONE, amp: 0.4 });
      break;
    case 'draw':
      inkBlob(ctx, [[x - 16 * s, y], [x, y - 10 * s], [x + 16 * s, y], [x, y + 10 * s]], rng, { fill: BONE, amp: 0.7 });
      inkCircle(ctx, x, y, 5 * s, rng, { fill: INK, width: 1 });
      break;
    case 'heart':
      inkBlob(ctx, [[x, y + 14 * s], [x - 14 * s, y - 2 * s], [x - 8 * s, y - 14 * s], [x, y - 6 * s], [x + 8 * s, y - 14 * s], [x + 14 * s, y - 2 * s]], rng, { fill: SPOT, amp: 0.6 });
      break;
    case 'eye':
    default:
      inkBlob(ctx, [[x - 16 * s, y], [x, y - 9 * s], [x + 16 * s, y], [x, y + 9 * s]], rng, { fill: BONE, amp: 0.7 });
      inkCircle(ctx, x, y, 5 * s, rng, { fill: INK, width: 1 });
      inkCircle(ctx, x + 1.6 * s, y - 1.6 * s, 1.4 * s, rng, { fill: PAPER, width: 0.5 });
  }
}

/**
 * one card face. `scale` 1 is the hand's 150x210; the deck list and reward slips
 * draw it smaller. `lift` raises it on hover; `spent` greys a card you cannot pay for.
 */
export function drawCardFace(ctx, card, x, y, w, h, { lift = 0, spent = false, glow = null, seed = 0 } = {}) {
  const def = CARDS[card.id];
  const rng = steady(`card-${card.id}-${card.upgraded}-${seed}`);
  const yy = y - lift;
  ctx.save();
  // the card's shadow on the table
  ctx.fillStyle = 'rgba(29,25,19,0.22)';
  ctx.fillRect(x + 4, yy + 6, w, h);
  // the paper
  ctx.fillStyle = spent ? '#e6dcc4' : BONE;
  ctx.fillRect(x, yy, w, h);
  inkRect(ctx, x, yy, w, h, rng, { width: 1.8, amp: 0.7 });
  inkRect(ctx, x + 4, yy + 4, w - 8, h - 8, rng, { width: 0.8, amp: 0.5, color: def.type === 'attack' ? SPOT : INK });
  if (glow !== null) {
    inkRect(ctx, x - 3, yy - 3, w + 6, h + 6, rng, { width: 2.6, color: SPOT, amp: 1.4 });
  }
  // the cost: a big numeral in a black disc
  inkCircle(ctx, x + 20, yy + 20, 15, rng, { fill: INK, width: 1.2 });
  inkText(ctx, String(def.cost), x + 20, yy + 27, { size: 22, font: FONT_NUM, color: BONE, weight: 'bold', align: 'center' });
  // the name, set tight, a rule under it
  const name = cardName(card);
  inkText(ctx, name.toUpperCase(), x + w / 2, yy + 46, { size: name.length > 13 ? 14 : 16, font: FONT_DISPLAY, weight: 'bold', align: 'center', spacing: 0.5, color: card.upgraded ? SPOT_DARK : INK });
  inkLine(ctx, x + 12, yy + 53, x + w - 12, yy + 53, rng, { width: 1, amp: 0.5 });
  // the woodcut
  cardIcon(ctx, def.icon, x + w / 2, yy + h * 0.42, Math.min(w, h) / 150, seed);
  halftone(ctx, x + 10, yy + h * 0.52, w - 20, h * 0.18, rng, { gap: 6, maxR: 1.4, fade: 0.5, dir: 'up' });
  // the words
  inkWrap(ctx, cardText(card), x + 12, yy + h - 62, w - 24, 13, { size: 11.5, font: FONT_BODY, color: INK });
  // the type strip
  inkText(ctx, def.type.toUpperCase(), x + 10, yy + h - 10, { size: 9, font: FONT_MONO, spacing: 1.5, color: ASH, weight: 'bold' });
  if (def.exhaust) inkText(ctx, 'EXHAUST', x + w - 10, yy + h - 10, { size: 9, font: FONT_MONO, color: SPOT_DARK, align: 'right', weight: 'bold' });
  ctx.restore();
}

/** a card back: the moth seal, for the draw pile. */
export function drawCardBack(ctx, x, y, w, h) {
  const rng = steady(`back-${w}x${h}`);
  ctx.fillStyle = SPOT_DARK;
  ctx.fillRect(x, y, w, h);
  inkRect(ctx, x + 5, y + 5, w - 10, h - 10, rng, { color: BONE, width: 1.4, amp: 0.8 });
  moth(ctx, x + w / 2, y + h / 2, Math.min(w, h) / 130, 'back');
}

/** a stat pip: a label, a numeral, and a bar of ink underneath. */
export function statPip(ctx, label, value, x, y, { color = INK, size = 20 } = {}) {
  const rng = steady(`pip-${label}-${x}-${y}`);
  inkText(ctx, label.toUpperCase(), x, y, { size: 10, font: FONT_MONO, spacing: 2, color: ASH, weight: 'bold' });
  inkText(ctx, String(value), x, y + size + 2, { size, font: FONT_NUM, weight: 'bold', color });
  inkLine(ctx, x, y + size + 8, x + 58, y + size + 8, rng, { color, width: 1.4, amp: 0.5 });
}

export { OLIVE, FONT_MONO, PAPER_SHADOW };
