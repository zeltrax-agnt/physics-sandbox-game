// Tumbleworks — everything the player sees: the sky, the hills, the ground
// with its pit, the golden ring, every part with its own texture, dust and
// the ghost preview of the part being placed.

import { GOAL_RING, PALETTE, WORLD } from './config.js';
import { bodyCentre } from './physics.js';

/** Draw the sky, sun, drifting clouds and the two hill ridges. */
function drawBackdrop(ctx, time, random) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(700, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(700, 90, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.cloud;
  for (let i = 0; i < 5; i += 1) {
    const seedX = ((i * 263 + 80) % WORLD.width);
    const x = (seedX + time * (6 + i * 2)) % (WORLD.width + 160) - 80;
    const y = 60 + i * 38;
    ctx.beginPath();
    ctx.ellipse(x, y, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34, y + 6, 36, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36, y + 7, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, WORLD.groundY - 90 - Math.sin(x * 0.006 + 1.2) * 42);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, WORLD.groundY - 34 - Math.sin(x * 0.011 + 4.0) * 22);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  void random;
}

/** Draw the ground slabs, the grass tops and the dark pit between them. */
function drawGround(ctx) {
  for (const slab of [
    { x1: WORLD.wallLeft, x2: WORLD.pitLeft },
    { x1: WORLD.pitRight, x2: WORLD.wallRight },
  ]) {
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(slab.x1, WORLD.groundY, slab.x2 - slab.x1, WORLD.height - WORLD.groundY);
    ctx.fillStyle = PALETTE.dirtDark;
    for (let x = slab.x1 + 14; x < slab.x2; x += 46) {
      ctx.fillRect(x, WORLD.groundY + 22, 22, 8);
      ctx.fillRect(x + 10, WORLD.groundY + 52, 16, 7);
    }
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(slab.x1, WORLD.groundY - 6, slab.x2 - slab.x1, 10);
    ctx.fillStyle = '#4a8a42';
    for (let x = slab.x1 + 8; x < slab.x2; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, WORLD.groundY - 6);
      ctx.lineTo(x + 5, WORLD.groundY - 16);
      ctx.lineTo(x + 10, WORLD.groundY - 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  // The pit: a dark hole with warning posts at each edge.
  ctx.fillStyle = PALETTE.pit;
  ctx.fillRect(WORLD.pitLeft, WORLD.groundY, WORLD.pitRight - WORLD.pitLeft, WORLD.height - WORLD.groundY);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(WORLD.pitLeft - 8, WORLD.groundY - 34, 8, 34);
  ctx.fillRect(WORLD.pitRight, WORLD.groundY - 34, 8, 34);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(WORLD.pitLeft - 10, WORLD.groundY - 40, 12, 8);
  ctx.fillRect(WORLD.pitRight - 2, WORLD.groundY - 40, 12, 8);
}

/** The golden ring the player has to roll a ball or wheel through. */
function drawGoalRing(ctx, time) {
  const pulse = 1 + Math.sin(time * 3) * 0.05;
  ctx.save();
  ctx.translate(GOAL_RING.x, GOAL_RING.y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, GOAL_RING.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242, 194, 48, 0.35)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(0, 0, GOAL_RING.radius + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7a5b00';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', 0, -GOAL_RING.radius - 16);
  ctx.restore();
}

/** A wooden beam: a thick plank with grain lines and end caps. */
function drawBeam(ctx, body) {
  const a = body.particles[0];
  const b = body.particles[body.particles.length - 1];
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.wood;
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-length / 2, -9, length, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138, 95, 46, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-length / 2 + 8, -4);
  ctx.lineTo(length / 2 - 8, -4);
  ctx.moveTo(-length / 2 + 8, 4);
  ctx.lineTo(length / 2 - 8, 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.arc(-length / 2 + 4, 0, 3, 0, Math.PI * 2);
  ctx.arc(length / 2 - 4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A wooden crate: planks, a cross brace and nails at the corners. */
function drawCrate(ctx, body) {
  const pts = body.particles;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = PALETTE.crate;
  ctx.fill();
  ctx.strokeStyle = PALETTE.crateDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[2].x, pts[2].y);
  ctx.moveTo(pts[1].x, pts[1].y);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.strokeStyle = 'rgba(156, 106, 53, 0.85)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = PALETTE.crateDark;
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A bouncy ball: red with a highlight and a white stripe. */
function drawBall(ctx, body) {
  const hub = body.particles[0];
  ctx.save();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(hub.x, hub.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ballDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(hub.x, hub.y, body.radius - 7, Math.PI * 0.9, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(hub.x - 6, hub.y - 7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A wheel or motor wheel: tyre, hub and spokes that spin as it rolls. */
function drawWheel(ctx, body, isMotor) {
  const hub = body.particles[0];
  ctx.save();
  ctx.translate(hub.x, hub.y);
  ctx.fillStyle = isMotor ? PALETTE.motor : PALETTE.wheel;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isMotor ? '#8a6a10' : PALETTE.wheelDark;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const angle = body.angle + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * (body.radius - 6), Math.sin(angle) * (body.radius - 6));
    ctx.stroke();
  }
  ctx.fillStyle = '#f4efe4';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  if (isMotor) {
    ctx.fillStyle = '#22303f';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 0, 1);
  }
  ctx.restore();
}

/** A metal rod between two bodies, with a bolt at each end. */
function drawRods(ctx, body) {
  for (const stick of body.sticks) {
    if (!stick.isRod) continue;
    ctx.save();
    ctx.strokeStyle = PALETTE.rod;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(stick.a.x, stick.a.y);
    ctx.lineTo(stick.b.x, stick.b.y);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.rodDark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(stick.a.x, stick.a.y);
    ctx.lineTo(stick.b.x, stick.b.y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.rodDark;
    ctx.beginPath();
    ctx.arc(stick.a.x, stick.a.y, 5, 0, Math.PI * 2);
    ctx.arc(stick.b.x, stick.b.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Draw one body by its kind. */
function drawBody(ctx, body) {
  if (body.kind === 'beam') drawBeam(ctx, body);
  else if (body.kind === 'crate') drawCrate(ctx, body);
  else if (body.kind === 'ball') drawBall(ctx, body);
  else if (body.kind === 'wheel') drawWheel(ctx, body, false);
  else if (body.kind === 'motor') drawWheel(ctx, body, true);
  drawRods(ctx, body);
}

/** Dust specks kicked up by hard landings. */
function drawDust(ctx, world) {
  ctx.fillStyle = 'rgba(180, 150, 110, 0.7)';
  for (const speck of world.dust) {
    ctx.globalAlpha = Math.max(0, speck.life);
    ctx.beginPath();
    ctx.arc(speck.x, speck.y, speck.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The ghost of the part being dragged: beam line or crate outline. */
function drawGhost(ctx, input) {
  if (!input.dragging || !input.dragStart || !input.dragCurrent) return;
  const { dragStart, dragCurrent } = input;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([8, 6]);
  if (input.tool === 'beam') {
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(dragStart.x, dragStart.y);
    ctx.lineTo(dragCurrent.x, dragCurrent.y);
    ctx.stroke();
  } else if (input.tool === 'crate') {
    const size = Math.max(32, Math.hypot(dragCurrent.x - dragStart.x, dragCurrent.y - dragStart.y));
    const cx = (dragStart.x + dragCurrent.x) / 2;
    const cy = (dragStart.y + dragCurrent.y) / 2;
    ctx.strokeStyle = PALETTE.crateDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - size / 2, cy - size / 2, size, size);
  }
  ctx.setLineDash([]);
  ctx.restore();
}

/** A soft label under the mouse showing what the current tool does. */
function drawToolHint(ctx, input, tool) {
  if (!input.mouse.inside) return;
  ctx.save();
  ctx.font = '13px system-ui, sans-serif';
  const text = `${tool.label} — ${tool.hint}`;
  const width = ctx.measureText(text).width + 18;
  const x = Math.min(input.mouse.x + 14, WORLD.width - width - 8);
  const y = Math.min(input.mouse.y + 16, WORLD.height - 30);
  ctx.fillStyle = 'rgba(34, 48, 63, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 9, y + 13);
  ctx.restore();
}

/** The title ribbon and the paused / gravity badges, drawn on the canvas. */
function drawBanner(ctx, world, stars) {
  ctx.save();
  ctx.fillStyle = 'rgba(34, 48, 63, 0.82)';
  ctx.beginPath();
  ctx.roundRect(10, 10, 400, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TUMBLEWORKS', 22, 33);
  ctx.fillStyle = '#f4efe4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('a physics sandbox', 208, 34);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), 392, 33);
  ctx.restore();

  if (world.paused || !world.gravityOn) {
    ctx.save();
    ctx.fillStyle = 'rgba(34, 48, 63, 0.82)';
    const label = world.paused ? 'PAUSED — press Space' : 'ZERO GRAVITY — press G';
    ctx.font = 'bold 14px system-ui, sans-serif';
    const width = ctx.measureText(label).width + 20;
    ctx.beginPath();
    ctx.roundRect(WORLD.width / 2 - width / 2, 64, width, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, WORLD.width / 2, 79);
    ctx.restore();
  }
}

/** Draw the whole scene: backdrop, goal, parts, effects, ghost, banner. */
export function renderWorld(ctx, world, input, tool, stars, time, random) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackdrop(ctx, time, random);
  drawGoalRing(ctx, time);
  drawGround(ctx);
  for (const body of world.bodies) drawBody(ctx, body);
  drawDust(ctx, world);
  drawGhost(ctx, input);
  ctx.restore();
  drawBanner(ctx, world, stars);
  drawToolHint(ctx, input, tool);
}

/** A small centre-screen toast, used when a challenge is completed. */
export function drawToast(ctx, text) {
  ctx.save();
  ctx.font = 'bold 26px system-ui, sans-serif';
  const width = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(34, 48, 63, 0.9)';
  ctx.beginPath();
  ctx.roundRect(WORLD.width / 2 - width / 2, 120, width, 52, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, WORLD.width / 2, 147);
  ctx.restore();
}

export { bodyCentre };
