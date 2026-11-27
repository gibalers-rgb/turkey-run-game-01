// Gobble Run: the great turkey escape — tuning and stage table.
// One clear job: every number the world, the renderer and the screenshot
// autopilot share lives here, so a balance change touches one file.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 468;
export const GRAVITY = 2100;
export const JUMP_SPEED = 880;
export const SLIDE_SECONDS = 0.62;
export const TURKEY_X = 150;
export const TURKEY_W = 64;
export const TURKEY_H = 58;
export const TURKEY_SLIDE_H = 34;
export const BASE_SPEED = 285;
export const MAX_SPEED = 420;
export const SPEED_PER_METRE = 0.06;
export const FARMER_GAP_START = 230;
export const FARMER_GAP_MAX = 260;
export const FARMER_GAIN_CLEAN = 7;
export const FARMER_LOSS_HIT = 58;
export const FARMER_LOSS_SPOTTED = 34;
export const FARMER_GAIN_HIDDEN = 26;
export const ESCAPE_DISTANCE = 1800;
export const STEP = 1 / 60;

// Distance (metres) where each leg of the escape begins. The farmyard is
// open fences and hay, the barn is dark and cramped, the kitchen is ovens
// and falling carving knives — and past it, the woods and freedom.
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    skyTop: '#f7b733',
    skyMid: '#fcdd8a',
    skyBot: '#f2a65a',
    ground: '#8a5a2b',
    grass: '#7fae4c',
    label: 'Farmyard — run!',
  },
  {
    name: 'BARN',
    from: 600,
    skyTop: '#5b3a29',
    skyMid: '#8a5a35',
    skyBot: '#c98a4b',
    ground: '#6b4423',
    grass: '#5d7d33',
    label: 'Barn — stay low!',
  },
  {
    name: 'KITCHEN',
    from: 1200,
    skyTop: '#3d2b2b',
    skyMid: '#7a3b2e',
    skyBot: '#d97b3f',
    ground: '#54301e',
    grass: '#6b5a2a',
    label: 'Kitchen — dodge the knives!',
  },
];

export function stageAt(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.from) stage = candidate;
  }
  return stage;
}

export function stageIndexAt(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].from) index = i;
  }
  return index;
}

// Points: distance pays a little, corn pays, a golden feather pays a lot.
export const SCORE_PER_METRE = 10;
export const SCORE_CORN = 50;
export const SCORE_PUMPKIN = 150;
export const SCORE_FEATHER = 500;
