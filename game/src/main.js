// Gobble Run — the game loop and the screen state machine.
// One clear job: own the frame loop, the title / play / pause / caught /
// escaped screens, the best score, and the wiring between input, world,
// renderer and sound. The rules live in world.js, the pictures in render.js.
import { VIEW, STEP, stageIndexAt } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_HIT, EVENT_PICKUP, EVENT_CAUGHT, EVENT_ESCAPED, EVENT_SPOTTED, EVENT_HIDDEN, EVENT_SWEEP } from './world.js';
import {
  drawScene, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_CAUGHT,
  SCREEN_ESCAPED, startButtonRect, restartButtonRect, flashStageBanner,
} from './render.js';
import { createInput } from './input.js';
import {
  unlockAudio, setMuted, isMuted, soundJump, soundSlide, soundCorn,
  soundPumpkin, soundFeather, soundHit, soundSpotted, soundGobble,
  soundEscape, soundCaught,
} from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const BEST_KEY = 'gobble-run-best';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;

const world = createWorld(seed);
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}
let stageIndex = 0;
let shotFrozen = false;
let lastTime = 0;
let accumulator = 0;

function saveBest() {
  const score = Math.floor(world.score);
  if (score > best) {
    best = score;
    try {
      window.localStorage.setItem(BEST_KEY, String(best));
    } catch {
      // Best score is a nicety, never a crash.
    }
  }
}

function startRun() {
  resetWorld(world);
  stageIndex = 0;
  screen = SCREEN_PLAY;
  flashStageBanner('FARMYARD — RUN!');
  unlockAudio();
  soundGobble();
}

function endRun(escaped) {
  saveBest();
  screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
  if (escaped) soundEscape();
  else soundCaught();
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

const input = createInput(canvas, {
  onTap(x, y) {
    unlockAudio();
    if (screen === SCREEN_TITLE && pointInRect(x, y, startButtonRect())) startRun();
    else if ((screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) && pointInRect(x, y, restartButtonRect())) startRun();
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  },
});

function handleEvents(events) {
  if (events & EVENT_PICKUP) {
    const last = world.messages[world.messages.length - 1];
    if (last && last.text.includes('FEATHER')) soundFeather();
    else if (last && last.text.includes('pumpkin')) soundPumpkin();
    else soundCorn();
  }
  if (events & EVENT_HIT) soundHit();
  if (events & EVENT_SPOTTED) soundSpotted();
  if (events & EVENT_HIDDEN) soundGobble();
  if (events & EVENT_SWEEP) soundSpotted();
  if (events & EVENT_CAUGHT) endRun(false);
  if (events & EVENT_ESCAPED) endRun(true);
}

function frame(timestamp) {
  window.requestAnimationFrame(frame);
  if (shotFrozen) return;
  const dt = Math.min(0.1, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  const edges = input.consumeEdges();

  if (edges.mutePressed) {
    setMuted(!isMuted());
  }

  if (screen === SCREEN_TITLE) {
    if (edges.startPressed || edges.jumpPressed) startRun();
    // The farm stays alive behind the title: demo-run the world.
    accumulator += dt;
    while (accumulator >= STEP) {
      stepWorld(world, { jump: false, slide: false }, STEP);
      if (world.phase !== 'run') resetWorld(world);
      accumulator -= STEP;
    }
  } else if (screen === SCREEN_PLAY) {
    if (edges.pausePressed) {
      screen = SCREEN_PAUSE;
    } else {
      accumulator += dt;
      while (accumulator >= STEP) {
        if (edges.jumpPressed && world.turkey.grounded && !world.turkey.sliding) soundJump();
        if (edges.jumpPressed && world.turkey.sliding) soundSlide();
        const events = stepWorld(world, { jump: edges.jumpPressed, slide: input.slideHeld }, STEP);
        edges.jumpPressed = false;
        handleEvents(events);
        if (world.phase !== 'run') break;
        accumulator -= STEP;
      }
      const nextStage = stageIndexAt(world.distance);
      if (nextStage !== stageIndex) {
        stageIndex = nextStage;
        flashStageBanner(nextStage === 1 ? 'BARN — STAY LOW!' : 'KITCHEN — DODGE THE KNIVES!');
      }
    }
  } else if (screen === SCREEN_PAUSE) {
    if (edges.pausePressed || edges.jumpPressed || edges.startPressed) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
    if (edges.restartPressed || edges.jumpPressed) startRun();
  }

  drawScene(ctx, world, screen, { best, muted: isMuted() }, dt);
}

// A ?shot= URL renders one frozen scene for a screenshot and stops: the
// frame is the same every time the same seed is used.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = Math.max(best, staged.best);
  // A screenshot is the game alone: hide the page footer under the canvas.
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  drawScene(ctx, world, screen, { best, muted: true }, 0);
  shotFrozen = true;
  document.title = `Gobble Run — shot ${shotName}`;
} else {
  window.requestAnimationFrame(frame);
}
