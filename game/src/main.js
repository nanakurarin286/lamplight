// main.js - the entry point: builds the stage, reads the mouse and the keys,
// keeps the run's scene in view, and draws one frame at a time. The rulebook is
// in cards.js and combat.js; the chart in map.js; the ink in art.js and theme.js.

import { Combat } from './combat.js';
import { CombatView } from './combatView.js';
import { ENCOUNTERS } from './enemies.js';
import { H, W, grainCanvas } from './theme.js';
import { MapView } from './mapView.js';
import { CampView, RewardView } from './rewardView.js';
import { ResultView } from './resultView.js';
import { rollCardOffers } from './rewards.js';
import { endRun, startRun } from './run.js';
import { TitleView } from './titleView.js';
import { hitButton, hitKey } from './ui.js';
import { sfx, toggleSound } from './audio.js';

/** the stage and the game loop: one scene at a time, drawn on one canvas. */
class App {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mx = -100;
    this.my = -100;
    this.buttons = [];
    this.scene = null;
    this.run = null;
    this.room = null;
    this.combat = null;
    this.grain = null;
    this.seedCounter = 1;
    const params = new URLSearchParams(location.search);
    this.fixedSeed = params.get('seed');
    this.bindInput(canvas);
    this.setScene(new TitleView(this));
  }

  /** mouse and keys, mapped from the page into the canvas's own 1280x720. */
  bindInput(canvas) {
    const toStage = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mx = ((event.clientX - rect.left) / rect.width) * W;
      this.my = ((event.clientY - rect.top) / rect.height) * H;
    };
    canvas.addEventListener('mousemove', (event) => { toStage(event); });
    canvas.addEventListener('mousedown', (event) => {
      toStage(event);
      const button = hitButton(this.buttons, this.mx, this.my);
      if (button) {
        sfx.click();
        button.fire();
      }
    });
    window.addEventListener('keydown', (event) => {
      const key = event.key;
      if (key === 'm') { toggleSound(); return; }
      if (this.scene?.handleKey?.(key)) { event.preventDefault(); return; }
      const button = hitKey(this.buttons, key);
      if (button) {
        button.fire();
        event.preventDefault();
      }
    });
  }

  /** flip to another scene, letting it lay out its buttons. */
  setScene(view) {
    this.scene = view;
    this.buttons = [];
    view.enter?.();
  }

  /** toggle the sound and keep the button label honest. */
  toggleSound() {
    const on = toggleSound();
    for (const b of this.buttons) if (b.id === 'sound') b.label = on ? 'SOUND' : 'MUTED';
  }

  /** start a fresh descent from a seed. */
  newRun() {
    const seed = this.fixedSeed ?? `LAMPLIGHT-${this.seedCounter++}-${Math.floor(Math.random() * 9999)}`;
    this.run = startRun(seed);
    this.toMap();
  }

  /** back to the chart. */
  toMap() {
    this.setScene(new MapView(this, this.run));
    this.room = null;
  }

  /** walk into a room: a den starts a fight, a hearth starts a camp. */
  enterRoom(room) {
    this.room = room;
    const run = this.run;
    if (room.kind === 'camp') {
      this.setScene(new CampView(this, run));
      return;
    }
    const key = room.kind === 'fight' ? 'fight' : room.kind;
    const encounter = run.rng.pick(ENCOUNTERS[key]);
    this.combat = new Combat({ player: run.player, enemyIds: encounter, rng: run.rng, onEnd: null });
    this.setScene(new CombatView(this, this.combat, room));
  }

  /** a battle's end: a win offers a card, a loss ends the run, the boss's fall ends it too. */
  afterCombat(result, combat) {
    const run = this.run;
    run.player.fights++;
    if (result === 'victory') {
      run.player.kills += combat ? combat.enemies.filter((e) => e.dead).length : 0;
      if (this.room?.kind === 'boss') {
        endRun(run, true);
        this.setScene(new ResultView(this, run));
        return;
      }
      const offers = rollCardOffers(run.rng, { elite: this.room?.kind === 'elite' });
      this.setScene(new RewardView(this, run, offers, { elite: this.room?.kind === 'elite' }));
      return;
    }
    endRun(run, false);
    this.setScene(new ResultView(this, run));
  }

  /** back to the chart from a reward or a hearth. */
  backToMap() {
    this.toMap();
  }

  /** one frame: update, draw the scene, then the paper grain over it. */
  frame(dt) {
    const ctx = this.ctx;
    this.scene?.update?.(dt);
    this.scene?.draw?.(ctx);
    if (this.grain === null) this.grain = grainCanvas(W, H, this.run?.rng ?? Math.random);
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.drawImage(this.grain, 0, 0);
    ctx.restore();
  }
}

const canvas = document.getElementById('stage');
const app = new App(canvas);
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  app.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
