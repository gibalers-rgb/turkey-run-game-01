// Gobble Run — all sound is synthesised with WebAudio, no audio files.
// One clear job: turn game events (jump, corn, hit, gobble, escape) into
// short bleeps, and keep a mute flag the HUD and the M key share.
let context = null;
let muted = false;

function audioContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

function tone(freq, seconds, type, volume, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export function unlockAudio() {
  const ctx = audioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

export function soundJump() {
  tone(280, 0.16, 'square', 0.08, 0, 620);
}

export function soundSlide() {
  tone(420, 0.12, 'sine', 0.06, 0, 160);
}

export function soundCorn() {
  tone(880, 0.09, 'sine', 0.1);
  tone(1318, 0.12, 'sine', 0.08, 0.07);
}

export function soundPumpkin() {
  tone(523, 0.1, 'triangle', 0.1);
  tone(659, 0.1, 'triangle', 0.1, 0.08);
  tone(784, 0.16, 'triangle', 0.1, 0.16);
}

export function soundFeather() {
  tone(1046, 0.1, 'sine', 0.1);
  tone(1318, 0.1, 'sine', 0.1, 0.08);
  tone(1568, 0.2, 'sine', 0.1, 0.16);
}

export function soundHit() {
  tone(160, 0.22, 'sawtooth', 0.14, 0, 60);
  tone(90, 0.25, 'square', 0.1, 0.02, 45);
}

export function soundSpotted() {
  tone(700, 0.1, 'square', 0.09);
  tone(700, 0.1, 'square', 0.09, 0.14);
  tone(980, 0.18, 'square', 0.09, 0.28);
}

export function soundGobble() {
  // A turkey's gobble: three quick low warbles, rising.
  tone(220, 0.09, 'sawtooth', 0.07, 0, 180);
  tone(260, 0.09, 'sawtooth', 0.07, 0.11, 210);
  tone(310, 0.14, 'sawtooth', 0.08, 0.22, 240);
}

export function soundEscape() {
  const notes = [523, 659, 784, 1046, 1318];
  notes.forEach((freq, index) => tone(freq, 0.22, 'triangle', 0.1, index * 0.11));
}

export function soundCaught() {
  const notes = [392, 330, 262, 196];
  notes.forEach((freq, index) => tone(freq, 0.25, 'sawtooth', 0.09, index * 0.16));
}
