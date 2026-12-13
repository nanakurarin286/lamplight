// audio.js - the game's sounds, synthesised in the browser with WebAudio: a
// woodblock tick for a card, a low thud for a hit, a papery fanfare for a reward.
// Nothing is loaded from a file; every sound is an oscillator and a noise burst.

let context = null;
let master = null;
let enabled = true;

/** make (or wake) the audio context. Browsers only allow it after a gesture. */
function ensure() {
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

/** one short tone: frequency, length, shape and a decay. */
function tone(freq, dur, { type = 'triangle', gain = 0.6, slide = 0, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** a noise burst through a band-pass: paper, dust, a moth's wings. */
function noise(dur, { gain = 0.35, freq = 1200, q = 0.8, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + delay;
  const frames = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

/** the named sounds the game asks for. */
export const sfx = {
  play() { tone(540, 0.07, { type: 'square', gain: 0.25 }); noise(0.06, { freq: 2400, gain: 0.12 }); },
  draw() { noise(0.05, { freq: 3200, gain: 0.08 }); },
  hit() { tone(140, 0.16, { type: 'sawtooth', gain: 0.5, slide: -80 }); noise(0.1, { freq: 500, gain: 0.3 }); },
  block() { tone(220, 0.12, { type: 'sine', gain: 0.4, slide: 60 }); },
  burn() { noise(0.22, { freq: 900, gain: 0.22, q: 0.4 }); tone(320, 0.14, { type: 'sine', gain: 0.2, slide: -120 }); },
  heal() { tone(420, 0.12, { gain: 0.3 }); tone(620, 0.16, { gain: 0.25, delay: 0.07 }); },
  click() { tone(720, 0.04, { type: 'square', gain: 0.18 }); },
  hover() { tone(900, 0.02, { type: 'sine', gain: 0.06 }); },
  turn() { tone(180, 0.18, { type: 'triangle', gain: 0.3, slide: 40 }); noise(0.12, { freq: 700, gain: 0.12 }); },
  win() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.34, { gain: 0.3, delay: i * 0.11 })); },
  lose() { [330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: 'sine', gain: 0.3, delay: i * 0.16 })); },
  reward() { tone(520, 0.1, { gain: 0.25 }); tone(660, 0.12, { gain: 0.22, delay: 0.08 }); tone(880, 0.2, { gain: 0.2, delay: 0.16 }); },
  walk() { noise(0.12, { freq: 800, gain: 0.14 }); tone(260, 0.08, { type: 'triangle', gain: 0.16 }); },
};

/** toggle sound on or off; returns the new state. */
export function toggleSound() {
  enabled = !enabled;
  return enabled;
}

/** whether sound is on. */
export function soundOn() {
  return enabled;
}
