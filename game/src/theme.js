// theme.js - the look of the game and the ink primitives every view draws with.
// Visual reference: a 1973 British underground-press zine, two-ink letterpress on
// cream newsprint - black ink, one vermilion spot, halftone shading, wobbly hand-ruled
// borders. Nothing glows; everything is printed.

export const W = 1280;
export const H = 720;

export const INK = '#1d1913';
export const PAPER = '#efe6d0';
export const PAPER_DEEP = '#e2d6bb';
export const PAPER_SHADOW = '#cbbfa4';
export const SPOT = '#c44227';
export const SPOT_DARK = '#8e2c18';
export const WAX = '#b3862c';
export const ASH = '#7d7159';
export const OLIVE = '#5c5b32';
export const BONE = '#f7f0de';

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'Georgia, "Times New Roman", serif';
export const FONT_MONO = '"Courier New", Courier, monospace';
export const FONT_NUM = '"Arial Narrow", "Liberation Sans Narrow", "Helvetica Neue", Arial, sans-serif';

/** set the ink font, size, colour and optional letter spacing. */
export function setFont(ctx, { size = 16, font = FONT_BODY, color = INK, weight = '', style = '', spacing = 0, align = 'left' } = {}) {
  ctx.font = `${style} ${weight} ${size}px ${font}`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
}

/** printed text: one line, spaced, in the ink colour. */
export function inkText(ctx, text, x, y, opts = {}) {
  setFont(ctx, opts);
  ctx.fillText(text, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

/** text wrapped to a width, returns the y after the last line. */
export function inkWrap(ctx, text, x, y, maxW, lineH, opts = {}) {
  setFont(ctx, opts);
  const words = String(text).split(/\s+/);
  let line = '';
  let yy = y;
  for (const word of words) {
    const tryLine = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(tryLine).width > maxW && line !== '') {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else {
      line = tryLine;
    }
  }
  if (line !== '') {
    ctx.fillText(line, x, yy);
    yy += lineH;
  }
  return yy;
}

/** measure one line of text under the same options inkText would use. */
export function textW(ctx, text, opts = {}) {
  setFont(ctx, opts);
  return ctx.measureText(text).width;
}

/** a hand-ruled line: a slightly wobbling ink stroke between two points. */
export function inkLine(ctx, x1, y1, x2, y2, rng, { color = INK, width = 1.6, amp = 1.2, dash = null } = {}) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.round(dist / 18));
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const jx = i === 0 || i === steps ? 0 : (rng() - 0.5) * amp * 2;
    const jy = i === 0 || i === steps ? 0 : (rng() - 0.5) * amp * 2;
    const x = x1 + (x2 - x1) * t + jx;
    const y = y1 + (y2 - y1) * t + jy;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (dash) ctx.setLineDash([]);
}

/** a hand-ruled rectangle (the zine's box rule). */
export function inkRect(ctx, x, y, w, h, rng, opts = {}) {
  const { color = INK, width = 1.6, amp = 1.1, fill = null } = opts;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  inkLine(ctx, x, y, x + w, y, rng, { color, width, amp });
  inkLine(ctx, x + w, y, x + w, y + h, rng, { color, width, amp });
  inkLine(ctx, x + w, y + h, x, y + h, rng, { color, width, amp });
  inkLine(ctx, x, y + h, x, y, rng, { color, width, amp });
}

/** a hand-ruled circle. */
export function inkCircle(ctx, cx, cy, r, rng, { color = INK, width = 1.6, amp = 1.4, fill = null } = {}) {
  const steps = Math.max(10, Math.round(r));
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r + (i === 0 || i === steps ? 0 : (rng() - 0.5) * amp * 2);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** a filled blob with a wobbly hand-inked edge. */
export function inkBlob(ctx, points, rng, { color = INK, amp = 1.2, fill = null } = {}) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    const jx = (rng() - 0.5) * amp * 2;
    const jy = (rng() - 0.5) * amp * 2;
    if (i === 0) ctx.moveTo(x + jx, y + jy);
    else ctx.lineTo(x + jx, y + jy);
  });
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** halftone shading: dots inside a rectangle whose radius follows a gradient. */
export function halftone(ctx, x, y, w, h, rng, { color = INK, gap = 7, maxR = 2.6, dir = 'down', fade = 1 } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  for (let yy = y + gap / 2; yy < y + h; yy += gap) {
    for (let xx = x + gap / 2; xx < x + w; xx += gap) {
      const t = dir === 'down' ? (yy - y) / h : dir === 'up' ? 1 - (yy - y) / h : (xx - x) / w;
      const r = maxR * Math.max(0.05, Math.min(1, t)) * fade * (0.75 + rng() * 0.5);
      if (r < 0.3) continue;
      ctx.beginPath();
      ctx.arc(xx + (rng() - 0.5) * 1.2, yy + (rng() - 0.5) * 1.2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** a paper grain sheet: noise flecks and a few fibres, cached by size. */
const grainCache = new Map();
export function grainCanvas(w, h, rng) {
  const key = `${w}x${h}`;
  if (grainCache.has(key)) return grainCache.get(key);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0)';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 34; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const a = 0.02 + rng() * 0.05;
    g.fillStyle = `rgba(60,44,24,${a.toFixed(3)})`;
    g.fillRect(x, y, 1 + rng() * 1.6, 1);
  }
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(60,44,24,${(0.02 + rng() * 0.03).toFixed(3)})`;
    g.lineWidth = 0.7;
    g.beginPath();
    const x = rng() * w;
    const y = rng() * h;
    g.moveTo(x, y);
    g.lineTo(x + (rng() - 0.5) * 26, y + (rng() - 0.5) * 8);
    g.stroke();
  }
  grainCache.set(key, c);
  return c;
}

/** clamp a number. */
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** linear interpolation. */
export const lerp = (a, b, t) => a + (b - a) * t;
/** an eased pulse from 0 to 1 over t. */
export const easeOut = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
