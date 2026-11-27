// Gobble Run — every pixel the player sees, drawn on one canvas.
// One clear job: turn a world state into a picture. It never changes the
// world, so a screenshot is just a world stepped forward, then drawn.
import { VIEW, GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H, stageAt, ESCAPE_DISTANCE } from './config.js';
import { cleaverBladeBox } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

let stageBanner = { text: '', life: 0 };

export function flashStageBanner(text) {
  stageBanner = { text, life: 2.6 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const stage = stageAt(world.distance);
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, stage.skyTop);
  gradient.addColorStop(0.55, stage.skyMid);
  gradient.addColorStop(1, stage.skyBot);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
  // Low autumn sun.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(820, 84, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(820, 84, 66, 0, Math.PI * 2);
  ctx.fill();
  // Clouds drift with the world.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  for (const deco of world.decorations) {
    if (deco.kind !== 'cloud') continue;
    const cx = ((deco.x * 0.5) % 1100 + 1100) % 1100 - 80;
    const cy = 52 + ((deco.size * 97) % 60);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * deco.size, 15 * deco.size, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 36 * deco.size, 12 * deco.size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills and the farm silhouette.
  ctx.fillStyle = stage.name === 'KITCHEN' ? '#4a2c22' : '#6b7a3a';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW.width; x += 60) {
    ctx.lineTo(x, GROUND_Y - 46 - Math.sin((x + world.distance * 8) * 0.004) * 26);
  }
  ctx.lineTo(VIEW.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  if (stage.name !== 'KITCHEN') {
    // The barn on the horizon, roof and all.
    ctx.fillStyle = '#7a2e22';
    ctx.fillRect(668, GROUND_Y - 108, 130, 108);
    ctx.beginPath();
    ctx.moveTo(656, GROUND_Y - 108);
    ctx.lineTo(733, GROUND_Y - 158);
    ctx.lineTo(810, GROUND_Y - 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(712, GROUND_Y - 62, 42, 62);
    ctx.strokeStyle = '#f2e3c2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(712, GROUND_Y - 62);
    ctx.lineTo(754, GROUND_Y);
    ctx.moveTo(754, GROUND_Y - 62);
    ctx.lineTo(712, GROUND_Y);
    ctx.stroke();
  } else {
    // Kitchen windows glow: the house you must not end up inside.
    ctx.fillStyle = '#2e1a12';
    ctx.fillRect(620, GROUND_Y - 150, 240, 150);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(648, GROUND_Y - 118, 44, 44);
    ctx.fillRect(712, GROUND_Y - 118, 44, 44);
    ctx.fillRect(780, GROUND_Y - 118, 44, 44);
    ctx.fillStyle = '#7a2e22';
    ctx.beginPath();
    ctx.moveTo(606, GROUND_Y - 150);
    ctx.lineTo(740, GROUND_Y - 196);
    ctx.lineTo(874, GROUND_Y - 150);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGround(ctx, world) {
  const stage = stageAt(world.distance);
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
  // Dirt clods scrolling past.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 173 - world.distance * 14) % 1050 + 1050) % 1050 - 40;
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 34 + (i % 3) * 12, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass tufts.
  ctx.strokeStyle = stage.grass;
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i += 1) {
    const x = ((i * 211 - world.distance * 14) % 1000 + 1000) % 1000 - 20;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 2);
    ctx.lineTo(x - 4, GROUND_Y - 8);
    ctx.moveTo(x + 4, GROUND_Y + 2);
    ctx.lineTo(x + 8, GROUND_Y - 7);
    ctx.stroke();
  }
}

function drawDecoration(ctx, world) {
  for (const deco of world.decorations) {
    const x = deco.x;
    if (x < -120 || x > VIEW.width + 120) continue;
    if (deco.kind === 'tree') {
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(x - 5, GROUND_Y - 74 * deco.size, 10, 74 * deco.size);
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath();
      ctx.arc(x, GROUND_Y - 92 * deco.size, 34 * deco.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e08a2e';
      ctx.beginPath();
      ctx.arc(x - 18, GROUND_Y - 74 * deco.size, 20 * deco.size, 0, Math.PI * 2);
      ctx.arc(x + 20, GROUND_Y - 76 * deco.size, 18 * deco.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (deco.kind === 'fence-post') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x, GROUND_Y - 40, 8, 40);
      ctx.fillRect(x - 14, GROUND_Y - 34, 36, 5);
      ctx.fillRect(x - 14, GROUND_Y - 20, 36, 5);
    } else if (deco.kind === 'pumpkin-patch') {
      ctx.fillStyle = '#e8722a';
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y - 10 * deco.size, 22 * deco.size, 15 * deco.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85a1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - 24 * deco.size);
      ctx.lineTo(x + 4, GROUND_Y - 32 * deco.size);
      ctx.stroke();
    } else if (deco.kind === 'bush') {
      ctx.fillStyle = '#5d7d33';
      ctx.beginPath();
      ctx.arc(x, GROUND_Y - 10, 26 * deco.size, 0, Math.PI * 2);
      ctx.arc(x + 24, GROUND_Y - 6, 18 * deco.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHaystack(ctx, hay, front) {
  ctx.fillStyle = front ? '#e8c96a' : '#d9b64a';
  ctx.beginPath();
  ctx.moveTo(hay.x, hay.y + hay.h);
  ctx.quadraticCurveTo(hay.x + hay.w / 2, hay.y - 26, hay.x + hay.w, hay.y + hay.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8932e';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 4; i += 1) {
    const x = hay.x + (hay.w / 5) * i;
    ctx.beginPath();
    ctx.moveTo(x, hay.y + hay.h - 6);
    ctx.quadraticCurveTo(x + 4, hay.y + 22, x, hay.y + 2);
    ctx.stroke();
  }
}

function drawCorn(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 3;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.ellipse(x, yy, 9, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a91c';
  for (let r = -1; r <= 1; r += 1) {
    for (let c = -1; c <= 1; c += 1) {
      ctx.beginPath();
      ctx.arc(x + c * 4, yy + r * 6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#7fae4c';
  ctx.fillRect(x - 2, yy - 18, 4, 8);
}

function drawPumpkin(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 3;
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.ellipse(x, yy, 16, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85a1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, yy - 12);
  ctx.quadraticCurveTo(x - 8, yy, x - 6, yy + 12);
  ctx.moveTo(x + 6, yy - 12);
  ctx.quadraticCurveTo(x + 8, yy, x + 6, yy + 12);
  ctx.stroke();
  ctx.fillStyle = '#3f7a2a';
  ctx.fillRect(x - 2, yy - 18, 4, 7);
}

function drawFeather(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 4;
  ctx.fillStyle = '#fff2a8';
  ctx.beginPath();
  ctx.ellipse(x, yy, 7, 15, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8c96a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 3, yy + 12);
  ctx.lineTo(x + 3, yy - 14);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 242, 168, 0.3)';
  ctx.beginPath();
  ctx.arc(x, yy, 24, 0, Math.PI * 2);
  ctx.fill();
}

function drawFence(ctx, ob) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(ob.x, ob.y, 6, ob.h);
  ctx.fillRect(ob.x + ob.w - 6, ob.y, 6, ob.h);
  ctx.fillStyle = '#a9743c';
  ctx.fillRect(ob.x - 4, ob.y + 10, ob.w + 8, 7);
  ctx.fillRect(ob.x - 4, ob.y + 28, ob.w + 8, 7);
}

function drawBale(ctx, ob) {
  ctx.fillStyle = '#d9b64a';
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8932e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 4, 0, Math.PI * 2);
  ctx.stroke();
}

function drawOven(ctx, ob) {
  // The oven: a squat iron beast with a glowing mouth. Jump it, don't hug it.
  ctx.fillStyle = '#3a3a42';
  roundRect(ctx, ob.x, ob.y, ob.w, ob.h, 8);
  ctx.fill();
  ctx.fillStyle = '#55555e';
  ctx.fillRect(ob.x + 6, ob.y + 6, ob.w - 12, 10);
  const flicker = 0.7 + Math.sin(ob.flame + performance.now() / 90) * 0.3;
  ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 40, ${0.75 + 0.25 * flicker})`;
  roundRect(ctx, ob.x + 14, ob.y + 24, ob.w - 28, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.moveTo(ob.x + ob.w / 2 - 12, ob.y + 30);
  ctx.lineTo(ob.x + ob.w / 2 + 12, ob.y + 30);
  ctx.lineTo(ob.x + ob.w / 2, ob.y + 44);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a8a96';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ob.x + 8, ob.y - 8);
  ctx.lineTo(ob.x + ob.w - 8, ob.y - 8);
  ctx.stroke();
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath();
  ctx.arc(ob.x + 12, ob.y - 10, 3 + 2 * flicker, 0, Math.PI * 2);
  ctx.arc(ob.x + ob.w - 12, ob.y - 10, 3 + 2 * flicker, 0, Math.PI * 2);
  ctx.fill();
}

function drawKnifeDrop(ctx, ob) {
  if (!ob.landed) {
    // Telegraph: a dark shadow grows on the ground where it will land.
    const progress = Math.min(1, (ob.y + 90) / (GROUND_Y - ob.h + 90));
    ctx.fillStyle = `rgba(0, 0, 0, ${0.12 + 0.3 * progress})`;
    ctx.beginPath();
    ctx.ellipse(ob.x + ob.w / 2, GROUND_Y + 4, 16 + 14 * progress, 5 + 2 * progress, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(ob.x - 2, ob.y);
    ctx.lineTo(ob.x + ob.w + 2, ob.y);
    ctx.lineTo(ob.x + ob.w / 2 + 4, ob.y + ob.h - 18);
    ctx.lineTo(ob.x + ob.w / 2, ob.y + ob.h);
    ctx.lineTo(ob.x + ob.w / 2 - 4, ob.y + ob.h - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(ob.x + 2, ob.y - 16, ob.w - 4, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(ob.x + 3, ob.y + 8, 3, ob.h - 30);
  } else {
    // Stuck in the dirt, quivering: a jumpable blade.
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(ob.x - 2, GROUND_Y - ob.h + 26);
    ctx.lineTo(ob.x + ob.w + 2, GROUND_Y - ob.h + 26);
    ctx.lineTo(ob.x + ob.w / 2 + 4, GROUND_Y - 14);
    ctx.lineTo(ob.x + ob.w / 2, GROUND_Y);
    ctx.lineTo(ob.x + ob.w / 2 - 4, GROUND_Y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(ob.x + 2, GROUND_Y - ob.h, ob.w - 4, 26);
  }
}

function drawCleaver(ctx, ob) {
  const blade = cleaverBladeBox(ob);
  // The post it hangs from.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(ob.x + 8, ob.y - 6, 8, 156);
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(ob.x + 12, ob.y - 6, 10, 0, Math.PI * 2);
  ctx.fill();
  // Rope + cleaver blade sweeping at head height.
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ob.x + 12, ob.y + 2);
  ctx.lineTo(blade.x + blade.w / 2, blade.y + 2);
  ctx.stroke();
  ctx.fillStyle = '#dfe3ea';
  roundRect(ctx, blade.x, blade.y, blade.w, blade.h + 16, 3);
  ctx.fill();
  ctx.fillStyle = '#3a3a42';
  ctx.fillRect(blade.x + 4, blade.y - 8, blade.w - 8, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(blade.x + 5, blade.y + 3, blade.w - 10, 2);
}

function drawMud(ctx, ob) {
  ctx.fillStyle = '#5a3a1e';
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, ob.y + 6, ob.w / 2, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(122, 82, 48, 0.7)';
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2 - 18, ob.y + 4, 16, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(ob.x + ob.w / 2 + 20, ob.y + 7, 12, 3, 0, 0, Math.PI * 2);
  ctx.fill();
}

// The turkey herself: plump, panicked, and very much not dinner yet.
function drawTurkey(ctx, world) {
  const t = world.turkey;
  const runCycle = world.time * 14;
  const legSwing = t.grounded ? Math.sin(runCycle) * 10 : 6;
  const bob = t.grounded ? Math.abs(Math.sin(runCycle)) * -2 : 0;
  const x = t.x;
  const y = t.y + bob;
  ctx.save();
  if (t.sliding) {
    ctx.translate(x + TURKEY_W / 2, GROUND_Y - 8);
    ctx.scale(1.35, 0.62);
    ctx.translate(-(x + TURKEY_W / 2), -(GROUND_Y - 8));
  }
  // Tail feathers, fanned.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(x + 12, y + 26);
    ctx.rotate(i * 0.42 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#a9743c';
  for (let i = -1; i <= 1; i += 1) {
    ctx.save();
    ctx.translate(x + 12, y + 26);
    ctx.rotate(i * 0.5 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-14, 0, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(x + 32, y + 30, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9743c';
  ctx.beginPath();
  ctx.ellipse(x + 32, y + 36, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, mid-flap.
  ctx.fillStyle = '#6b4423';
  const flap = t.grounded ? Math.sin(runCycle) * 4 : -8;
  ctx.beginPath();
  ctx.ellipse(x + 30, y + 26 + flap, 14, 9, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Legs: planted and pumping on the ground, tucked and dangling in the air.
  ctx.strokeStyle = '#e8722a';
  ctx.lineWidth = 4;
  const footY = t.grounded ? GROUND_Y + 2 : y + 62;
  const airSwing = t.grounded ? legSwing : 4;
  ctx.beginPath();
  ctx.moveTo(x + 26, y + 50);
  ctx.lineTo(x + 26 + airSwing, footY);
  ctx.moveTo(x + 40, y + 50);
  ctx.lineTo(x + 40 - airSwing, footY);
  ctx.stroke();
  // Head, beak, wattle, eye — wide with panic.
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.arc(x + 54, y + 12, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8722a';
  ctx.beginPath();
  ctx.moveTo(x + 64, y + 8);
  ctx.lineTo(x + 78, y + 13);
  ctx.lineTo(x + 64, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d93a2e';
  ctx.beginPath();
  ctx.ellipse(x + 60, y + 20, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 57, y + 8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(x + 58, y + 8, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // A little red headband: she runs like she means it.
  ctx.fillStyle = '#d93a2e';
  ctx.fillRect(x + 42, y + 1, 24, 4);
  ctx.restore();
}

// The farmer: overalls, straw hat, lantern, and a grudge.
function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  const x = Math.max(TURKEY_X - gap, -34);
  const y = GROUND_Y - 96;
  const runCycle = world.time * 11;
  const legSwing = Math.sin(runCycle) * 9;
  const sweeping = world.sweep.active;
  // Lantern beam while sweeping.
  if (sweeping) {
    const beam = ctx.createLinearGradient(x + 66, y + 40, x + 420, y + 30);
    beam.addColorStop(0, 'rgba(255, 220, 120, 0.5)');
    beam.addColorStop(1, 'rgba(255, 220, 120, 0.02)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x + 66, y + 34);
    ctx.lineTo(x + 430, y - 6);
    ctx.lineTo(x + 430, y + 86);
    ctx.lineTo(x + 66, y + 48);
    ctx.closePath();
    ctx.fill();
  }
  // Legs, pumping.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 62);
  ctx.lineTo(x + 24 + legSwing, GROUND_Y);
  ctx.moveTo(x + 42, y + 62);
  ctx.lineTo(x + 42 - legSwing, GROUND_Y);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(x + 16, y + 34, 36, 34);
  ctx.fillStyle = '#c94f32';
  ctx.fillRect(x + 16, y + 30, 36, 14);
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(x + 20, y + 14, 6, 20);
  ctx.fillRect(x + 42, y + 14, 6, 20);
  // Arms: one reaching for the turkey, one holding the lantern.
  ctx.strokeStyle = '#c94f32';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 48, y + 22);
  ctx.lineTo(x + 68, y + 30 + Math.sin(runCycle) * 3);
  ctx.stroke();
  ctx.strokeStyle = '#e8c96a';
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 24);
  ctx.lineTo(x + 2, y + 40);
  ctx.stroke();
  // Lantern.
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, x - 6, y + 36, 14, 18, 3);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x - 8, y + 32, 18, 5);
  // Head: red-faced, moustache, straw hat.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath();
  ctx.arc(x + 34, y + 6, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.beginPath();
  ctx.ellipse(x + 40, y + 10, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 40, y + 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(x + 41, y + 2, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(x + 34, y - 4, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 22, y - 16, 24, 13);
  ctx.fillStyle = '#c94f32';
  ctx.fillRect(x + 22, y - 6, 24, 4);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#e8394f' : 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.bezierCurveTo(x - 9, y - 3, x - 4, y - 10, x, y - 4);
  ctx.bezierCurveTo(x + 4, y - 10, x + 9, y - 3, x, y + 6);
  ctx.closePath();
  ctx.fill();
}

function drawHud(ctx, world, ui) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(28, 18, 10, 0.55)';
  roundRect(ctx, 12, 10, VIEW.width - 24, 52, 12);
  ctx.fill();
  // Lives.
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 40 + i * 26, 30, i < world.lives);
  ctx.fillStyle = '#fff2cf';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${Math.floor(world.score)}`, 130, 36);
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText(`${Math.floor(world.distance)} m  •  ${stageAt(world.distance).name}`, 330, 36);
  ctx.fillText(`🌽 ${world.corn}`, 560, 36);
  // Farmer proximity: the closer the bar, the closer he is.
  const danger = 1 - world.farmerGap / 260;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  roundRect(ctx, 660, 24, 130, 14, 7);
  ctx.fill();
  ctx.fillStyle = danger > 0.66 ? '#e8394f' : danger > 0.33 ? '#ff9a2a' : '#7fae4c';
  roundRect(ctx, 660, 24, 130 * danger, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff2cf';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('FARMER', 664, 48);
  ctx.fillText(ui.muted ? 'MUTED (M)' : 'SOUND (M)', 810, 36);
  // Escape progress: a thin road to the woods at the bottom.
  const progress = Math.min(1, world.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(28, 18, 10, 0.55)';
  roundRect(ctx, 12, VIEW.height - 26, VIEW.width - 24, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7fae4c';
  roundRect(ctx, 12, VIEW.height - 26, (VIEW.width - 24) * progress, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff2cf';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('🌲 FREEDOM', VIEW.width - 20, VIEW.height - 33);
  ctx.textAlign = 'left';
  // Floating pickup messages.
  ctx.font = 'bold 16px Verdana, sans-serif';
  world.messages.forEach((m, i) => {
    ctx.globalAlpha = Math.min(1, m.life);
    ctx.fillStyle = m.color;
    ctx.fillText(m.text, 24, 96 + i * 24);
  });
  ctx.globalAlpha = 1;
  // Stage banner.
  if (stageBanner.life > 0) {
    ctx.globalAlpha = Math.min(1, stageBanner.life);
    ctx.fillStyle = 'rgba(28, 18, 10, 0.7)';
    const w = 420;
    roundRect(ctx, (VIEW.width - w) / 2, 84, w, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stageBanner.text, VIEW.width / 2, 107);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function bigButton(ctx, x, y, w, h, label) {
  ctx.fillStyle = '#e8722a';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#8a3c10';
  roundRect(ctx, x, y + h - 6, w, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#fff2cf';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2);
  ctx.textAlign = 'left';
}

export function startButtonRect() {
  return { x: 380, y: 396, w: 200, h: 56 };
}

export function restartButtonRect() {
  return { x: 380, y: 396, w: 200, h: 56 };
}

function drawTitle(ctx, world, ui) {
  ctx.fillStyle = 'rgba(28, 18, 10, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff2cf';
  ctx.font = 'bold 64px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE RUN', VIEW.width / 2, 118);
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillStyle = '#ffe27a';
  ctx.fillText('🦃  The Great Turkey Escape  🦃', VIEW.width / 2, 158);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillStyle = '#fff2cf';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW.width / 2, 198);
  ctx.fillText('Outrun him from the farmyard, through the barn, past the kitchen ovens —', VIEW.width / 2, 226);
  ctx.fillText('and into the woods. Don\'t end up on the table.', VIEW.width / 2, 252);
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillStyle = '#b8f79a';
  ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide & hide in haystacks', VIEW.width / 2, 300);
  ctx.fillText('Dodge fences, ovens & carving knives. Grab corn. Hide from the lantern!', VIEW.width / 2, 328);
  const btn = startButtonRect();
  bigButton(ctx, btn.x, btn.y, btn.w, btn.h, '▶  RUN!');
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(`Best score: ${ui.best}   •   P pause   •   M mute`, VIEW.width / 2, 478);
  ctx.textAlign = 'left';
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(28, 18, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff2cf';
  ctx.font = 'bold 44px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 250);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillText('Press P or click to keep running.', VIEW.width / 2, 292);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, ui, escaped) {
  ctx.fillStyle = escaped ? 'rgba(20, 60, 25, 0.55)' : 'rgba(40, 10, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#b8f79a';
    ctx.font = 'bold 58px Verdana, sans-serif';
    ctx.fillText('ESCAPED! 🌲', VIEW.width / 2, 130);
    ctx.fillStyle = '#fff2cf';
    ctx.font = '20px Verdana, sans-serif';
    ctx.fillText('You made it to the woods. No turkey dinner this year!', VIEW.width / 2, 172);
    ctx.fillText('The farmer is still looking. Let him look.', VIEW.width / 2, 200);
  } else {
    ctx.fillStyle = '#ff9a7a';
    ctx.font = 'bold 58px Verdana, sans-serif';
    ctx.fillText('CAUGHT! 🍗', VIEW.width / 2, 130);
    ctx.fillStyle = '#fff2cf';
    ctx.font = '20px Verdana, sans-serif';
    ctx.fillText('The farmer got you. Thanksgiving dinner is served...', VIEW.width / 2, 172);
    ctx.fillText('...unless you run again. Faster this time.', VIEW.width / 2, 200);
  }
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText(
    `Score ${Math.floor(world.score)}   •   ${Math.floor(world.distance)} m   •   🌽 ${world.corn}   •   Best ${Math.max(ui.best, Math.floor(world.score))}`,
    VIEW.width / 2, 268,
  );
  ctx.font = '17px Verdana, sans-serif';
  ctx.fillStyle = '#fff2cf';
  ctx.fillText('Jumps: ' + world.stats.jumps + '   •   Slides: ' + world.stats.slides + '   •   Corn grabbed: ' + world.stats.pickups, VIEW.width / 2, 306);
  const btn = restartButtonRect();
  bigButton(ctx, btn.x, btn.y, btn.w, btn.h, '↻  RUN AGAIN');
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('or press R / SPACE to restart', VIEW.width / 2, 478);
  ctx.textAlign = 'left';
}

// Draw one frame. `screen` picks the overlay; the world is drawn under it
// in every state, so the title shows the farm alive behind it.
export function drawScene(ctx, world, screen, ui, dt = 0) {
  if (stageBanner.life > 0) stageBanner.life -= dt;
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 10 * world.shake, (Math.random() - 0.5) * 8 * world.shake);
  }
  drawSky(ctx, world);
  drawDecoration(ctx, world);
  drawGround(ctx, world);
  for (const hay of world.haystacks) drawHaystack(ctx, hay, false);
  for (const pk of world.pickups) {
    if (pk.kind === 'corn') drawCorn(ctx, pk.x, pk.y, pk.bob);
    else if (pk.kind === 'pumpkin') drawPumpkin(ctx, pk.x, pk.y, pk.bob);
    else drawFeather(ctx, pk.x, pk.y, pk.bob);
  }
  for (const ob of world.obstacles) {
    if (ob.kind === 'fence') drawFence(ctx, ob);
    else if (ob.kind === 'bale') drawBale(ctx, ob);
    else if (ob.kind === 'oven') drawOven(ctx, ob);
    else if (ob.kind === 'mud') drawMud(ctx, ob);
    else if (ob.kind === 'knife-drop') drawKnifeDrop(ctx, ob);
    else if (ob.kind === 'cleaver') drawCleaver(ctx, ob);
  }
  // The turkey, then the haystack in front when she is hiding in it.
  const hiding = world.turkey.hidden;
  drawTurkey(ctx, world);
  if (hiding) {
    for (const hay of world.haystacks) {
      if (world.turkey.x + TURKEY_W > hay.x + 6 && world.turkey.x < hay.x + hay.w - 6) {
        drawHaystack(ctx, hay, true);
      }
    }
  }
  drawFarmer(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();

  // Escape door at the end of the kitchen: run into the woods.
  if (world.distance > ESCAPE_DISTANCE - 220 && world.phase === 'run') {
    const doorX = VIEW.width - 90 - (ESCAPE_DISTANCE - world.distance) * 2;
    ctx.fillStyle = '#2e5a2a';
    ctx.fillRect(doorX, GROUND_Y - 150, 70, 150);
    ctx.fillStyle = '#7fae4c';
    ctx.beginPath();
    ctx.arc(doorX + 35, GROUND_Y - 150, 35, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM →', doorX + 35, GROUND_Y - 168);
    ctx.textAlign = 'left';
  }

  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, world, ui);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, ui);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
  if (screen === SCREEN_CAUGHT) drawEnd(ctx, world, ui, false);
  if (screen === SCREEN_ESCAPED) drawEnd(ctx, world, ui, true);

  // Red flash on a hit.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(220, 40, 30, ${Math.min(0.35, world.flash)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
