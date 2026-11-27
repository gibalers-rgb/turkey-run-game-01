// Gobble Run — the world: physics, spawning, collisions, the farmer.
// One clear job: own the whole simulation. The renderer only draws this
// state, the screenshots only step it, and main.js only feeds it input.
// No DOM in here, so the simulation can be tested headlessly in Node.
import {
  GROUND_Y, GRAVITY, JUMP_SPEED, SLIDE_SECONDS, TURKEY_X, TURKEY_W,
  TURKEY_H, TURKEY_SLIDE_H, BASE_SPEED, MAX_SPEED, SPEED_PER_METRE,
  FARMER_GAP_START, FARMER_GAP_MAX, FARMER_GAIN_CLEAN, FARMER_LOSS_HIT,
  FARMER_LOSS_SPOTTED, FARMER_GAIN_HIDDEN, ESCAPE_DISTANCE, STEP,
  SCORE_PER_METRE, SCORE_CORN, SCORE_PUMPKIN, SCORE_FEATHER,
  stageIndexAt,
} from './config.js';
import { makeRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_HIDDEN = 32;
export const EVENT_SWEEP = 64;

const SPAWN_AHEAD = 1050;
const DESPAWN_BEHIND = -220;

export function createWorld(seed = 1) {
  const world = {
    seed,
    random: makeRandom(seed),
    time: 0,
    distance: 0,
    score: 0,
    corn: 0,
    lives: 3,
    speed: BASE_SPEED,
    farmerGap: FARMER_GAP_START,
    phase: 'run',
    turkey: {
      x: TURKEY_X, y: GROUND_Y - TURKEY_H, vy: 0,
      grounded: true, sliding: false, slideTime: 0, hidden: false,
    },
    obstacles: [],
    pickups: [],
    haystacks: [],
    decorations: [],
    particles: [],
    messages: [],
    sweep: { active: false, timer: 14, timeLeft: 0, resolved: false },
    spawnIn: 420,
    mudTime: 0,
    flash: 0,
    shake: 0,
    steps: 0,
    stats: { jumps: 0, slides: 0, hits: 0, pickups: 0, hides: 0 },
  };
  seedDecorations(world);
  return world;
}

export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function seedDecorations(world) {
  for (let i = 0; i < 26; i += 1) {
    world.decorations.push({
      x: world.random.range(0, 2400),
      kind: world.random.pick(['tree', 'fence-post', 'pumpkin-patch', 'cloud', 'bush']),
      size: world.random.range(0.7, 1.4),
      depth: world.random.pick([0.25, 0.5, 0.8]),
    });
  }
}

export function cleaverBladeBox(ob) {
  // The blade sweeps at head height: a standing turkey is hit, a sliding
  // turkey ducks under it. Render and physics share this one formula.
  const y = ob.y + 80 + Math.sin(ob.swing) * 16;
  return { x: ob.x - 6, y, w: ob.w + 12, h: 14 };
}

function turkeyBox(world) {
  const t = world.turkey;
  const height = t.sliding ? TURKEY_SLIDE_H : TURKEY_H;
  return { x: t.x + 6, y: t.y + (TURKEY_H - height), w: TURKEY_W - 14, h: height };
}

function addMessage(world, text, color = '#fff2cf') {
  world.messages.push({ text, color, life: 1.6 });
  if (world.messages.length > 4) world.messages.shift();
}

function burst(world, x, y, color, count = 10) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y,
      vx: world.random.range(-140, 140),
      vy: world.random.range(-220, -20),
      life: world.random.range(0.4, 0.9),
      color,
      size: world.random.range(3, 7),
    });
  }
}

function spawnObstacle(world) {
  const stage = stageIndexAt(world.distance);
  const roll = world.random.next();
  const x = SPAWN_AHEAD;
  let kind;
  if (stage === 2) {
    kind = roll < 0.3 ? 'oven' : roll < 0.55 ? 'knife-drop' : roll < 0.75 ? 'cleaver' : roll < 0.9 ? 'bale' : 'fence';
  } else if (stage === 1) {
    kind = roll < 0.32 ? 'bale' : roll < 0.55 ? 'fence' : roll < 0.72 ? 'cleaver' : roll < 0.88 ? 'knife-drop' : 'mud';
  } else {
    kind = roll < 0.4 ? 'fence' : roll < 0.68 ? 'bale' : roll < 0.84 ? 'mud' : 'knife-drop';
  }
  if (kind === 'fence') {
    world.obstacles.push({ kind, x, w: 26, h: 48, y: GROUND_Y - 48, passed: false });
  } else if (kind === 'bale') {
    world.obstacles.push({ kind, x, w: 56, h: 64, y: GROUND_Y - 64, passed: false });
  } else if (kind === 'oven') {
    world.obstacles.push({ kind, x, w: 96, h: 58, y: GROUND_Y - 58, passed: false, flame: world.random.next() * 6 });
  } else if (kind === 'mud') {
    world.obstacles.push({ kind, x, w: 110, h: 12, y: GROUND_Y - 12, passed: false });
  } else if (kind === 'knife-drop') {
    // Falls from the sky and sticks in the ground: jump it like a fence
    // once it lands, or be airborne above the blade as it lands.
    world.obstacles.push({ kind, x, w: 18, h: 74, y: -90, vy: 0, falling: true, landed: false, landTime: 0, passed: false });
  } else if (kind === 'cleaver') {
    world.obstacles.push({ kind, x, w: 30, h: 120, y: GROUND_Y - 150, passed: false, swing: world.random.next() * 6 });
  }
}

function spawnPickup(world) {
  const roll = world.random.next();
  const x = SPAWN_AHEAD + world.random.range(0, 160);
  if (roll < 0.62) {
    // A line of corn on the ground, sometimes arced for a jump.
    const arc = world.random.next() < 0.45;
    const count = 3;
    for (let i = 0; i < count; i += 1) {
      const px = x + i * 34;
      const py = arc ? GROUND_Y - 26 - Math.sin((i / (count - 1)) * Math.PI) * 74 : GROUND_Y - 26;
      world.pickups.push({ kind: 'corn', x: px, y: py, taken: false, bob: world.random.next() * 6 });
    }
  } else if (roll < 0.86) {
    world.pickups.push({ kind: 'pumpkin', x, y: GROUND_Y - 110, taken: false, bob: 0 });
  } else {
    world.pickups.push({ kind: 'feather', x, y: GROUND_Y - 170, taken: false, bob: 0 });
  }
}

function spawnHaystack(world) {
  world.haystacks.push({ x: SPAWN_AHEAD, w: 84, h: 62, y: GROUND_Y - 62 });
}

// The farmer's lantern sweep: every so often he stops and sweeps the yard
// with his lamp. Duck into a haystack (slide while touching one) and he
// loses your trail; get caught in the open and he closes in fast.
function updateSweep(world, dt, events) {
  const sweep = world.sweep;
  if (!sweep.active) {
    sweep.timer -= dt;
    if (sweep.timer <= 0 && world.distance < ESCAPE_DISTANCE - 120) {
      sweep.active = true;
      sweep.timeLeft = 2.6;
      sweep.resolved = false;
      return EVENT_SWEEP;
    }
    return EVENT_NONE;
  }
  sweep.timeLeft -= dt;
  const t = world.turkey;
  const hiding = t.sliding && world.haystacks.some((h) => t.x + TURKEY_W > h.x + 6 && t.x < h.x + h.w - 6);
  t.hidden = hiding;
  if (!sweep.resolved) {
    if (hiding) {
      sweep.resolved = true;
      world.farmerGap = Math.min(FARMER_GAP_MAX, world.farmerGap + FARMER_GAIN_HIDDEN);
      world.stats.hides += 1;
      addMessage(world, 'Hidden! The farmer loses your trail!', '#b8f79a');
      burst(world, t.x + 30, t.y + 10, '#e8c96a', 8);
      return EVENT_HIDDEN;
    }
    if (sweep.timeLeft <= 0) {
      sweep.resolved = true;
      world.farmerGap = Math.max(0, world.farmerGap - FARMER_LOSS_SPOTTED);
      addMessage(world, 'SPOTTED! The farmer saw you!', '#ff9a7a');
      world.flash = 0.35;
      return EVENT_SPOTTED;
    }
  }
  if (sweep.timeLeft <= 0) {
    sweep.active = false;
    sweep.timer = world.random.range(13, 19);
    t.hidden = false;
  }
  return events;
}

function hitTurkey(world, source) {
  if (world.phase !== 'run') return EVENT_NONE;
  world.lives -= 1;
  world.stats.hits += 1;
  world.farmerGap = Math.max(0, world.farmerGap - FARMER_LOSS_HIT);
  world.flash = 0.4;
  world.shake = 0.4;
  const t = world.turkey;
  burst(world, t.x + 30, t.y + 20, '#ff6b4a', 14);
  burst(world, t.x + 30, t.y + 20, '#fff2cf', 8);
  addMessage(world, source === 'knife' ? 'OUCH! Carving knife!' : 'THUD! You tripped!', '#ff9a7a');
  if (world.lives <= 0 || world.farmerGap <= 0) {
    world.phase = 'caught';
    return EVENT_HIT | EVENT_CAUGHT;
  }
  return EVENT_HIT;
}

// One simulation step. `input` is { jump: boolean (edge), slide: boolean }.
export function stepWorld(world, input, dt = STEP) {
  if (world.phase !== 'run') return EVENT_NONE;
  let events = EVENT_NONE;
  world.time += dt;
  world.steps += 1;

  const stageSpeed = Math.min(MAX_SPEED, BASE_SPEED + world.distance * SPEED_PER_METRE);
  const mudFactor = world.mudTime > 0 ? 0.55 : 1;
  world.speed = stageSpeed * mudFactor;
  if (world.mudTime > 0) world.mudTime -= dt;

  const distanceGain = (world.speed * dt) / 14;
  world.distance += distanceGain;
  world.score += distanceGain * SCORE_PER_METRE;

  // The farmer gains on you when you dawdle and loses ground when you run clean.
  if (world.mudTime > 0) world.farmerGap = Math.max(0, world.farmerGap - 14 * dt);
  else world.farmerGap = Math.min(FARMER_GAP_MAX, world.farmerGap + FARMER_GAIN_CLEAN * dt);
  if (world.farmerGap <= 0) {
    world.phase = 'caught';
    return EVENT_CAUGHT;
  }
  if (world.distance >= ESCAPE_DISTANCE) {
    world.phase = 'escaped';
    world.score += 1000;
    return EVENT_ESCAPED;
  }

  // Turkey vertical physics + slide.
  const t = world.turkey;
  if (input.jump && t.grounded && !t.sliding) {
    t.vy = -JUMP_SPEED;
    t.grounded = false;
    world.stats.jumps += 1;
  }
  // Slide is hold-to-duck: holding the key keeps the turkey low, and a
  // tap still slides for the full slide time. This matters most under a
  // sweeping cleaver — the slide must not end mid-blade.
  if (input.slide && t.grounded) {
    if (!t.sliding) {
      t.sliding = true;
      world.stats.slides += 1;
    }
    t.slideTime = SLIDE_SECONDS;
  }
  if (t.sliding) {
    t.slideTime -= dt;
    if (t.slideTime <= 0 || !t.grounded) t.sliding = false;
  }
  if (!t.grounded) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y - TURKEY_H) {
      t.y = GROUND_Y - TURKEY_H;
      t.vy = 0;
      t.grounded = true;
    }
  }

  // Spawning: obstacles, pickups and the odd haystack to hide in.
  world.spawnIn -= world.speed * dt;
  if (world.spawnIn <= 0) {
    const gap = world.random.range(340, 560) - Math.min(120, world.distance * 0.05);
    world.spawnIn = Math.max(240, gap);
    spawnObstacle(world);
    if (world.random.next() < 0.55) spawnPickup(world);
    if (world.random.next() < 0.3) spawnHaystack(world);
  }

  const scroll = world.speed * dt;
  for (const deco of world.decorations) {
    deco.x -= scroll * deco.depth;
    if (deco.x < -120) {
      deco.x = 1000 + world.random.range(0, 300);
      deco.kind = world.random.pick(['tree', 'fence-post', 'pumpkin-patch', 'cloud', 'bush']);
    }
  }

  // Obstacles scroll, fall, swing — and collide.
  const box = turkeyBox(world);
  for (const ob of world.obstacles) {
    ob.x -= scroll;
    if (ob.kind === 'knife-drop' && ob.falling) {
      ob.vy += 2600 * dt;
      ob.y += ob.vy * dt;
      if (ob.y >= GROUND_Y - ob.h) {
        ob.y = GROUND_Y - ob.h;
        ob.falling = false;
        ob.landed = true;
        ob.landTime = 1.4;
      }
    }
    if (ob.kind === 'knife-drop' && ob.landed) {
      ob.landTime -= dt;
      if (ob.landTime <= 0) ob.passed = true;
    }
    if (ob.kind === 'cleaver') ob.swing += dt * 3.2;
    if (ob.passed) continue;

    if (ob.kind === 'mud') {
      if (box.x + box.w > ob.x && box.x < ob.x + ob.w && t.grounded) {
        world.mudTime = 0.9;
        ob.passed = true;
        addMessage(world, 'Mud! Slowing down...', '#d8c49a');
      }
      continue;
    }

    let hit = false;
    if (ob.kind === 'knife-drop' && !ob.landed) {
      // A falling blade only hurts if it lands on you: be airborne above
      // it, or be somewhere else, when it reaches the ground.
      const bladeBottom = ob.y + ob.h;
      const willLandOnTurkey = ob.x + ob.w > box.x && ob.x < box.x + box.w;
      if (willLandOnTurkey && bladeBottom >= box.y && bladeBottom <= GROUND_Y + 4 && t.grounded) hit = true;
      if (willLandOnTurkey && !ob.falling && t.grounded) hit = true;
    } else if (ob.kind === 'cleaver') {
      // The blade sweeps at head height: slide under it.
      const bladeBox = cleaverBladeBox(ob);
      if (!t.sliding && box.x + box.w > bladeBox.x && box.x < bladeBox.x + bladeBox.w
        && box.y + box.h > bladeBox.y && box.y < bladeBox.y + bladeBox.h) hit = true;
    } else {
      // Fence, bale, oven, landed knife: solid, jump over.
      if (box.x + box.w > ob.x + 4 && box.x < ob.x + ob.w - 4
        && box.y + box.h > ob.y + 6 && box.y < ob.y + ob.h) hit = true;
    }
    if (hit) {
      ob.passed = true;
      events |= hitTurkey(world, ob.kind === 'knife-drop' || ob.kind === 'cleaver' ? 'knife' : 'trip');
      if (world.phase !== 'run') return events;
    } else if (ob.x + ob.w < box.x && !ob.passed) {
      ob.passed = true;
      world.score += 25;
    }
  }
  world.obstacles = world.obstacles.filter((ob) => ob.x > DESPAWN_BEHIND && !(ob.passed && ob.x + ob.w < -40));

  // Pickups.
  for (const pk of world.pickups) {
    pk.x -= scroll;
    pk.bob += dt * 4;
    if (pk.taken) continue;
    const px = pk.x;
    const py = pk.y + Math.sin(pk.bob) * 3;
    const size = pk.kind === 'corn' ? 16 : pk.kind === 'pumpkin' ? 26 : 22;
    if (box.x + box.w > px - size && box.x < px + size
      && box.y + box.h > py - size && box.y < py + size) {
      pk.taken = true;
      world.stats.pickups += 1;
      if (pk.kind === 'corn') {
        world.score += SCORE_CORN;
        world.corn += 1;
        addMessage(world, '+50 corn!', '#ffe27a');
      } else if (pk.kind === 'pumpkin') {
        world.score += SCORE_PUMPKIN;
        addMessage(world, '+150 pumpkin!', '#ffb347');
      } else {
        world.score += SCORE_FEATHER;
        addMessage(world, '+500 GOLDEN FEATHER!', '#fff2a8');
      }
      burst(world, px, py, pk.kind === 'corn' ? '#ffd94a' : pk.kind === 'pumpkin' ? '#ff8c2e' : '#fff2a8', 8);
      events |= EVENT_PICKUP;
    }
  }
  world.pickups = world.pickups.filter((pk) => !pk.taken && pk.x > DESPAWN_BEHIND);

  // Haystacks scroll past; hiding is resolved inside the sweep.
  for (const hay of world.haystacks) hay.x -= scroll;
  world.haystacks = world.haystacks.filter((hay) => hay.x + hay.w > DESPAWN_BEHIND);

  // The lantern sweep.
  events |= updateSweep(world, dt, events);
  if (world.phase !== 'run') return events;

  // Particles and messages decay; screen shake and flash decay.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const m of world.messages) m.life -= dt;
  world.messages = world.messages.filter((m) => m.life > 0);
  if (world.flash > 0) world.flash -= dt;
  if (world.shake > 0) world.shake -= dt;

  return events;
}
