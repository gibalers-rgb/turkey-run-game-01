// Gobble Run — the screenshot scenes behind ?shot=start|play|kitchen|end.
// One clear job: play the real rules forward from a fresh world for a
// fixed number of steps, steered by a simple autopilot, so each frame is
// what a short game really looks like — and the same seed always gives
// the same frame. The autopilot only presses jump and slide, like a player.
import { STEP, TURKEY_X, TURKEY_W, GROUND_Y, ESCAPE_DISTANCE } from './config.js';
import { stepWorld, resetWorld, EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_CAUGHT, SCREEN_ESCAPED } from './render.js';

const SAMPLE = STEP;
const START_SECONDS = 4;
const PLAY_SECONDS = 13;
const KITCHEN_TARGET = 1300;
const LIMIT_SECONDS = 600;

// The autopilot: jump the fence, bale, oven or stuck knife in front of you,
// slide under a sweeping cleaver, and jump a knife that is about to land
// on you — while you are airborne the blade sticks in the dirt behind you.
export function autopilot(world) {
  const t = world.turkey;
  const ahead = world.obstacles
    .filter((ob) => !ob.passed && ob.x + ob.w > TURKEY_X - 10)
    .sort((a, b) => a.x - b.x)[0];
  if (!ahead) return { jump: false, slide: false };

  const gap = ahead.x - (TURKEY_X + TURKEY_W);
  const speed = world.speed;
  if (ahead.kind === 'cleaver') {
    if (gap < 190 && gap > -40 && t.grounded) return { jump: false, slide: true };
    return { jump: false, slide: false };
  }
  if (ahead.kind === 'knife-drop' && ahead.falling) {
    // Seconds until the blade reaches the ground, from falling physics:
    // d = vy*t + 0.5*2600*t^2. Jump while the turkey can still be near the
    // top of her jump when it lands, and where it will land, not where it is.
    const remaining = GROUND_Y - ahead.h - ahead.y;
    const fallLeft = (-ahead.vy + Math.sqrt(ahead.vy * ahead.vy + 2 * 2600 * Math.max(0, remaining))) / 2600;
    const landX = ahead.x - speed * fallLeft;
    const landsOnMe = landX + ahead.w > TURKEY_X && landX < TURKEY_X + TURKEY_W + 40;
    if (landsOnMe && fallLeft < 0.45 && t.grounded) return { jump: true, slide: false };
    return { jump: false, slide: false };
  }
  if (ahead.kind === 'mud') return { jump: false, slide: false };
  // Jump late: the jump must still be high when the obstacle's far edge
  // passes under the turkey, so a wide oven needs a later jump than a fence.
  const jumpAt = speed * 0.2;
  if (gap < jumpAt && gap > -50 && t.grounded) return { jump: true, slide: false };
  return { jump: false, slide: false };
}

function runFor(world, seconds, pilot) {
  let events = 0;
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? autopilot(world) : { jump: false, slide: false };
    events |= stepWorld(world, input, SAMPLE);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    if (world.phase !== 'run') break;
  }
  return events;
}

function runUntilDistance(world, target, pilot) {
  let events = 0;
  const steps = Math.floor(LIMIT_SECONDS / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? autopilot(world) : { jump: false, slide: false };
    events |= stepWorld(world, input, SAMPLE);
    if (world.distance >= target || world.phase !== 'run') break;
  }
  return events;
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: Math.floor(world.score) };
  }
  if (name === 'kitchen') {
    runUntilDistance(world, KITCHEN_TARGET, true);
    return { screen: SCREEN_PLAY, best: Math.floor(world.score) };
  }
  if (name === 'end') {
    // A hurried player who never jumps: the farmer catches her.
    runFor(world, LIMIT_SECONDS, false);
    return { screen: world.phase === 'escaped' ? SCREEN_ESCAPED : SCREEN_CAUGHT, best: Math.floor(world.score) };
  }
  if (name === 'escape') {
    runUntilDistance(world, ESCAPE_DISTANCE, true);
    return { screen: world.phase === 'escaped' ? SCREEN_ESCAPED : SCREEN_PLAY, best: Math.floor(world.score) };
  }
  runFor(world, START_SECONDS, false);
  return { screen: SCREEN_TITLE, best: 0 };
}
