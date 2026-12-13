// mapView.js - the descent drawn as a printed chart: eight floors down the page,
// the rooms of each floor inked as marks joined by dotted paths, the room you
// stand in circled in vermilion, and the rooms you may walk to next boxed.
// Choosing a room is the run's one real decision, so the chart shows it plainly.

import { drawPaper, drawCardBack, sectionHead, stamp } from './art.js';
import { sfx } from './audio.js';
import { FLOORS, ROOM_KINDS } from './map.js';
import { nextRooms } from './run.js';
import {
  ASH, BONE, FONT_BODY, FONT_DISPLAY, FONT_MONO, FONT_NUM, H, INK, OLIVE, PAPER, PAPER_DEEP,
  SPOT, SPOT_DARK, W, WAX, inkCircle, inkLine, inkRect, inkText, inkWrap,
} from './theme.js';
import { Button, drawButton } from './ui.js';
import { makeRng } from './rng.js';
import { cardName } from './cards.js';

/** the chart's plot area. */
const PLOT = { x: 96, y: 150, w: 560, h: 470 };

/** where a room sits on the chart. */
export function roomPos(map, room) {
  const floorRooms = map.floors[room.floor];
  const n = floorRooms.length;
  const stepY = PLOT.h / (FLOORS - 1);
  const y = PLOT.y + PLOT.h - room.floor * stepY;
  const spread = n === 1 ? 0 : Math.min(150, PLOT.w / (n + 0.5));
  const x = PLOT.x + PLOT.w / 2 + (room.lane - (n - 1) / 2) * spread;
  return { x, y };
}

/** the map screen. */
export class MapView {
  constructor(app, run) {
    this.app = app;
    this.run = run;
    this.buttons = [];
    this.roomButtons = [];
    this.hoverRoom = null;
    this.showDeck = false;
  }

  /** the rooms you may walk to, as buttons over their marks. */
  enter() {
    this.app.buttons = [];
    this.buildRoomButtons();
  }

  /** a button per reachable room. */
  buildRoomButtons() {
    const rooms = nextRooms(this.run);
    this.roomButtons = rooms.map((room, i) => {
      const pos = roomPos(this.run.map, room);
      return new Button({
        id: `room-${room.id}`, x: pos.x - 62, y: pos.y - 40, w: 124, h: 80, label: '',
        onClick: () => this.walk(room),
      });
    });
    this.deckBtn = new Button({ id: 'deck', x: 700, y: 646, w: 150, h: 40, label: 'View Deck', key: 'd', onClick: () => { this.showDeck = !this.showDeck; sfx.click(); } });
    this.soundBtn = new Button({ id: 'sound', x: 1198, y: 26, w: 62, h: 30, label: 'SOUND', key: 'm', onClick: () => this.app.toggleSound() });
    this.buttons = [...this.roomButtons, this.deckBtn, this.soundBtn];
    this.app.buttons = this.buttons;
  }

  /** walk into a room and hand the run on to its screen. */
  walk(room) {
    sfx.walk();
    this.app.enterRoom(room);
  }

  /** hover bookkeeping. */
  update() {
    this.roomButtons.forEach((b) => {
      b.hover = b.contains(this.app.mx, this.app.my);
    });
  }

  /** a key: 1-3 walks to that room, d toggles the deck. */
  handleKey(key) {
    const n = Number(key);
    if (Number.isInteger(n) && n >= 1 && n <= this.roomButtons.length) {
      this.roomButtons[n - 1].fire();
      return true;
    }
    if (key.toLowerCase() === 'd') {
      this.deckBtn.fire();
      return true;
    }
    return false;
  }

  /** draw the chart, the margin column and the deck overlay. */
  draw(ctx) {
    const run = this.run;
    const p = run.player;
    drawPaper(ctx, W, H);
    const rng = makeRng('map-frame');
    inkRect(ctx, 18, 16, W - 36, H - 32, rng, { width: 2.2 });
    inkRect(ctx, 24, 22, W - 48, H - 44, rng, { width: 0.9 });
    inkText(ctx, 'LAMPLIGHT', 40, 52, { size: 24, font: FONT_DISPLAY, weight: 'bold', spacing: 1 });
    inkText(ctx, 'a descent into the Moth Court', 152, 52, { size: 12, font: FONT_BODY, style: 'italic', color: ASH });
    stamp(ctx, 'THE DESCENT', 760, 46, { size: 13, color: INK, angle: -0.015 });
    inkText(ctx, `SEED ${run.seed}`.toUpperCase(), 1240, 46, { size: 11, font: FONT_MONO, align: 'right', color: ASH, weight: 'bold' });
    inkLine(ctx, 34, 64, W - 34, 64, makeRng('rule-map'), { width: 1.4, amp: 0.5 });

    this.drawChart(ctx);
    this.drawMargin(ctx);
    this.drawStatusLine(ctx);
    if (this.showDeck) this.drawDeck(ctx);
    for (const b of this.buttons) if (b.id === 'deck' || b.id === 'sound') drawButton(ctx, b);
  }

  /** the floors, the paths between them and the rooms. */
  drawChart(ctx) {
    const map = this.run.map;
    sectionHead(ctx, 'the descent, eight floors', PLOT.x, 108, PLOT.w);
    const rng = makeRng('chart');
    // the dotted paths
    for (const room of map.floors.flat()) {
      const from = roomPos(map, room);
      for (const id of room.next) {
        const to = roomPos(map, map.byId.get(id));
        const taken = map.byId.get(map.current) === room;
        inkLine(ctx, from.x, from.y, to.x, to.y, rng, { color: taken ? SPOT : ASH, width: taken ? 2 : 1.1, dash: [3, 5], amp: 1 });
      }
    }
    // the floor rules
    for (let f = 0; f < FLOORS; f++) {
      const y = PLOT.y + PLOT.h - f * (PLOT.h / (FLOORS - 1));
      inkText(ctx, `${f + 1}`, PLOT.x - 46, y + 5, { size: 14, font: FONT_NUM, color: ASH, align: 'right', weight: 'bold' });
      inkText(ctx, f === FLOORS - 1 ? 'DESK' : f === 0 ? 'DOOR' : '', PLOT.x - 50, y + 5, { size: 8, font: FONT_MONO, color: ASH, align: 'right' });
      inkLine(ctx, PLOT.x - 30, y, PLOT.x + PLOT.w + 20, y, rng, { color: '#d6c9ab', width: 0.8, amp: 0.3 });
    }
    // the rooms
    for (const room of map.floors.flat()) {
      const pos = roomPos(map, room);
      this.drawRoom(ctx, room, pos);
    }
  }

  /** one room's mark: circle when you are here, box when reachable, plain mark otherwise. */
  drawRoom(ctx, room, pos) {
    const kind = ROOM_KINDS[room.kind];
    const rng = makeRng(`room-${room.id}`);
    const here = room.id === this.run.map.current;
    const reachable = this.roomButtons.some((b) => b.id === `room-${room.id}`);
    const size = kind === 'boss' ? 25 : 19;
    if (here) {
      inkCircle(ctx, pos.x, pos.y, size + 9, rng, { color: SPOT, width: 2.4, fill: 'rgba(196,66,39,0.10)' });
    } else if (reachable) {
      inkRect(ctx, pos.x - size - 6, pos.y - size - 6, (size + 6) * 2, (size + 6) * 2, rng, { color: INK, width: 1.6 });
    }
    inkCircle(ctx, pos.x, pos.y, size, rng, { color: INK, width: 1.4, fill: room.visited ? PAPER_DEEP : BONE });
    inkText(ctx, kind.mark, pos.x, pos.y + 7, { size: 18, font: FONT_DISPLAY, color: here ? SPOT : room.kind === 'boss' ? SPOT_DARK : INK, align: 'center' });
    if (room.floor === 0 || reachable || here) {
      inkText(ctx, kind.label.toUpperCase(), pos.x, pos.y + size + 14, { size: 8.5, font: FONT_MONO, color: here ? SPOT : ASH, align: 'center', weight: 'bold', spacing: 1 });
    }
  }

  /** the margin: what each mark means, and what waits in the room you hover. */
  drawMargin(ctx) {
    const x = 720;
    sectionHead(ctx, 'what the marks mean', x, 108, 480);
    let y = 146;
    for (const [key, kind] of Object.entries(ROOM_KINDS)) {
      const rng = makeRng(`legend-${key}`);
      inkCircle(ctx, x + 16, y - 4, 15, rng, { color: INK, width: 1.2, fill: BONE });
      inkText(ctx, kind.mark, x + 16, y + 2, { size: 14, font: FONT_DISPLAY, align: 'center', color: key === 'boss' ? SPOT_DARK : INK });
      inkText(ctx, kind.label.toUpperCase(), x + 44, y, { size: 12, font: FONT_MONO, weight: 'bold', spacing: 1.5 });
      inkText(ctx, kind.blurb, x + 44, y + 16, { size: 11.5, font: FONT_BODY, style: 'italic', color: ASH });
      y += 42;
    }
    // the waiting card
    const hovered = this.hoverRoom ?? nextRooms(this.run)[0] ?? null;
    if (hovered) {
      const kind = ROOM_KINDS[hovered.kind];
      y += 8;
      sectionHead(ctx, 'ahead of you', x, y, 480);
      y += 26;
      inkText(ctx, kind.label.toUpperCase(), x, y, { size: 18, font: FONT_DISPLAY, weight: 'bold' });
      y += 24;
      y = inkWrap(ctx, kind.blurb, x, y, 460, 18, { size: 13, font: FONT_BODY, color: INK });
      y += 6;
      const hint = hovered.kind === 'camp' ? 'The hearth offers a choice: mend one card, or rest and heal.' :
        hovered.kind === 'boss' ? 'The Archivist ends every run: this one, with its fall, or with your light.' :
        hovered.kind === 'elite' ? 'A hard fight, and a better card for winning it.' :
        'A fight. A card for the deck if you win it.';
      inkWrap(ctx, hint, x, y, 460, 17, { size: 12, font: FONT_BODY, style: 'italic', color: SPOT_DARK });
    }
  }

  /** the little status line: health, deck, floor. */
  drawStatusLine(ctx) {
    const p = this.run.player;
    const rng = makeRng('statusline');
    inkLine(ctx, 700, 600, 1216, 600, rng, { width: 1, amp: 0.4 });
    inkText(ctx, `LIFE ${p.hp}/${p.maxHp}`, 700, 626, { size: 14, font: FONT_MONO, weight: 'bold', spacing: 1 });
    inkText(ctx, `DECK ${p.deck.length}`, 870, 626, { size: 14, font: FONT_MONO, weight: 'bold', spacing: 1 });
    inkText(ctx, `FLOOR ${(p.floorReached ?? 0) + 1}/8`, 1010, 626, { size: 14, font: FONT_MONO, weight: 'bold', spacing: 1 });
    drawCardBack(ctx, 930, 640, 30, 40);
  }

  /** the deck laid out as a row of card faces. */
  drawDeck(ctx) {
    const rng = makeRng('deck-overlay');
    ctx.fillStyle = 'rgba(239,230,208,0.96)';
    ctx.fillRect(40, 90, W - 80, H - 180);
    inkRect(ctx, 40, 90, W - 80, H - 180, rng, { width: 2 });
    sectionHead(ctx, `your deck (${this.run.player.deck.length} cards)`, 64, 122, W - 128);
    const cards = this.run.player.deck;
    const cols = 8;
    cards.slice(0, 24).forEach((card, i) => {
      const cx = 64 + (i % cols) * 142;
      const cy = 146 + Math.floor(i / cols) * 188;
      drawCardFaceSimple(ctx, card, cx, cy);
    });
  }
}

/** a small card face for the deck list: name, cost, type, no woodcut. */
function drawCardFaceSimple(ctx, card, x, y) {
  const rng = makeRng(`mini-${card.uid}`);
  ctx.fillStyle = BONE;
  ctx.fillRect(x, y, 128, 172);
  inkRect(ctx, x, y, 128, 172, rng, { width: 1.4 });
  inkCircle(ctx, x + 16, y + 16, 12, rng, { fill: INK, width: 1 });
  inkText(ctx, String(cardCost(card)), x + 16, y + 21, { size: 15, font: FONT_NUM, color: BONE, align: 'center', weight: 'bold' });
  inkText(ctx, cardName(card).toUpperCase(), x + 64, y + 40, { size: 11, font: FONT_DISPLAY, align: 'center', weight: 'bold' });
  inkLine(ctx, x + 10, y + 48, x + 118, y + 48, rng, { width: 0.8, amp: 0.4 });
  inkWrap(ctx, cardTextOf(card), x + 10, y + 70, 108, 12, { size: 10, font: FONT_BODY });
}

// the card helpers, kept here so the deck list does not import the whole combat.
import { cardText, valuesOf, CARDS } from './cards.js';
const cardCost = (card) => CARDS[card.id].cost;
const cardTextOf = (card) => cardText(card);
