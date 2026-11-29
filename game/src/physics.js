// Tumbleworks — the physics engine: verlet particles, distance sticks and
// circle collisions. No library: a part is a few particles held together by
// sticks, so beams bend a little, towers wobble and everything can collapse.

import { PHYSICS, WORLD } from './config.js';

/** One point of mass. `radius` is its collision size, `pinned` nails it down. */
export function makeParticle(x, y, radius = 6, pinned = false) {
  return { x, y, px: x, py: y, radius, pinned, grounded: false, hitSpeed: 0 };
}

/** A distance stick between two particles; stiffness 1 is rigid. */
export function makeStick(a, b, stiffness = 1) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy), stiffness, solid: true };
}

/** A body is a named group of particles and sticks, drawn as one part. */
export function makeBody(kind, particles, sticks, extra = {}) {
  return {
    kind,
    particles,
    sticks,
    id: extra.id ?? 0,
    label: extra.label ?? kind,
    color: extra.color ?? '#888888',
    radius: extra.radius ?? 0,
    angle: extra.angle ?? 0,
    motor: extra.motor ?? 0,
    facing: extra.facing ?? 1,
    bornAt: extra.bornAt ?? 0,
  };
}

/** The world: bodies, ground segments, dust effects and the quake timer. */
export function createWorld() {
  return {
    bodies: [],
    nextBodyId: 1,
    // Ground is segments so the pit is a real hole: two slabs, one gap,
    // and the pit's own floor, so a part dropped in it rests there.
    ground: [
      { x1: WORLD.wallLeft, x2: WORLD.pitLeft, y: WORLD.groundY },
      { x1: WORLD.pitRight, x2: WORLD.wallRight, y: WORLD.groundY },
      { x1: WORLD.pitLeft, x2: WORLD.pitRight, y: WORLD.groundY + 80 },
    ],
    dust: [],
    shake: 0,
    gravityOn: true,
    paused: false,
    time: 0,
    // Fired by stepWorld for the renderer and the sound synth to read.
    impacts: [],
  };
}

/** Add a body; returns it with its id set. */
export function addBody(world, body) {
  body.id = world.nextBodyId;
  world.nextBodyId += 1;
  world.bodies.push(body);
  return body;
}

/** Remove a body and every stick that belongs to it. */
export function removeBody(world, body) {
  world.bodies = world.bodies.filter((other) => other !== body);
}

/** All sticks in the world, flattened, for the solver. */
function allSticks(world) {
  const sticks = [];
  for (const body of world.bodies) {
    for (const stick of body.sticks) sticks.push(stick);
  }
  return sticks;
}

/** All particles in the world, flattened, for integration and collisions. */
function allParticles(world) {
  const particles = [];
  for (const body of world.bodies) {
    for (const particle of body.particles) particles.push(particle);
  }
  return particles;
}

/** Verlet integration: velocity is where the particle was, gravity pulls. */
function integrateParticles(world, dt) {
  const gravity = world.gravityOn ? PHYSICS.gravity : 0;
  for (const particle of allParticles(world)) {
    if (particle.pinned) continue;
    let vx = (particle.x - particle.px) * PHYSICS.airDamping;
    let vy = (particle.y - particle.py) * PHYSICS.airDamping;
    // Clamp the step so a squeezed particle never rockets across the scene.
    const move = Math.hypot(vx, vy);
    if (move > PHYSICS.maxStepMove) {
      vx = (vx / move) * PHYSICS.maxStepMove;
      vy = (vy / move) * PHYSICS.maxStepMove;
    }
    particle.px = particle.x;
    particle.py = particle.y;
    particle.x += vx;
    particle.y += vy + gravity * dt * dt;
  }
}

/** Pull every stick back toward its rest length, a few passes for rigidity. */
function solveConstraints(world) {
  const sticks = allSticks(world);
  for (let pass = 0; pass < PHYSICS.constraintIterations; pass += 1) {
    for (const stick of sticks) {
      const { a, b } = stick;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || 0.0001;
      const difference = (distance - stick.rest) / distance;
      const pull = difference * 0.5 * stick.stiffness;
      dx *= pull;
      dy *= pull;
      if (!a.pinned) {
        a.x += dx;
        a.y += dy;
      }
      if (!b.pinned) {
        b.x -= dx;
        b.y -= dy;
      }
    }
  }
}

/** A motor wheel on the ground drives itself in its facing direction. */
function driveMotors(world, dt) {
  for (const body of world.bodies) {
    if (body.kind !== 'motor' || body.motor === 0) continue;
    const hub = body.particles[0];
    if (!hub.grounded) continue;
    const speed = body.motor * body.facing;
    // Set the velocity only: moving the hub as well would count the drive
    // twice and send the vehicle twice as fast as its motor says.
    hub.px = hub.x - speed * dt;
    body.angle += (speed / Math.max(body.radius, 1)) * dt;
  }
}

/** Collide one particle with the ground slabs, the walls and the ceiling. */
function collideWallsAndGround(world, particle) {
  particle.grounded = false;
  particle.hitSpeed = 0;
  const r = particle.radius;
  if (particle.x < WORLD.wallLeft + r) {
    particle.x = WORLD.wallLeft + r;
    particle.px = particle.x + (particle.x - particle.px) * PHYSICS.wallBounce;
  }
  if (particle.x > WORLD.wallRight - r) {
    particle.x = WORLD.wallRight - r;
    particle.px = particle.x + (particle.x - particle.px) * PHYSICS.wallBounce;
  }
  if (particle.y < WORLD.ceilingY + r) {
    particle.y = WORLD.ceilingY + r;
    particle.py = particle.y;
  }
  for (const slab of world.ground) {
    if (particle.x < slab.x1 - r || particle.x > slab.x2 + r) continue;
    if (particle.y + r <= slab.y) continue;
    if (particle.y - r > slab.y + 30) continue;
    const fallSpeed = particle.y - particle.py;
    if (fallSpeed > PHYSICS.impactSpeed) {
      particle.hitSpeed = fallSpeed;
      world.impacts.push({ x: particle.x, y: slab.y, speed: fallSpeed });
    }
    particle.y = slab.y - r;
    particle.grounded = true;
    // Zero the fall: setting y without touching py would turn the whole
    // penetration depth into upward velocity and launch the part.
    if (fallSpeed > 0) particle.py = particle.y;
    // Ground friction: shrink the horizontal velocity toward zero.
    const vx = particle.x - particle.px;
    particle.px = particle.x - vx * PHYSICS.groundFriction;
  }
  // Rounded pit edges: a part draped over a slab corner pivots on the
  // corner instead of snagging on it and flipping over it.
  for (const edgeX of [WORLD.pitLeft, WORLD.pitRight]) {
    const cornerX = edgeX;
    const cornerY = WORLD.groundY;
    const dx = particle.x - cornerX;
    const dy = particle.y - cornerY;
    const distance = Math.hypot(dx, dy);
    const minDistance = particle.radius + 8;
    if (distance === 0 || distance >= minDistance) continue;
    // Only outside the flat top: the top contact above handles the rest.
    const beyondLeft = particle.x < WORLD.pitLeft - particle.radius;
    const beyondRight = particle.x > WORLD.pitRight + particle.radius;
    const inPitGap = particle.x > WORLD.pitLeft && particle.x < WORLD.pitRight;
    if (!(beyondLeft || beyondRight || inPitGap)) continue;
    if (particle.y < cornerY - particle.radius) continue;
    const push = minDistance - distance;
    particle.x += (dx / distance) * push;
    particle.y += (dy / distance) * push;
    particle.px += (dx / distance) * push;
    particle.py += (dy / distance) * push;
  }
}

/**
 * Collide particles with the edges of other bodies: a particle resting on a
 * crate's top edge or a beam gets a flat contact, not a point on a corner,
 * so stacks stand instead of rolling off like a ball on ball bearings.
 * Same-body edges are skipped: a part's own corners are its edge ends.
 */
function collideParticleStick(world) {
  const edgeThickness = 5;
  for (const body of world.bodies) {
    for (const particle of body.particles) {
      if (particle.pinned) continue;
      for (const other of world.bodies) {
        if (other === body) continue;
        for (const stick of other.sticks) {
          if (stick.isRod || !stick.solid) continue;
          const ax = stick.a.x;
          const ay = stick.a.y;
          const bx = stick.b.x;
          const by = stick.b.y;
          const abx = bx - ax;
          const aby = by - ay;
          const lengthSq = abx * abx + aby * aby;
          if (lengthSq === 0) continue;
          let t = ((particle.x - ax) * abx + (particle.y - ay) * aby) / lengthSq;
          t = Math.max(0, Math.min(1, t));
          const closestX = ax + abx * t;
          const closestY = ay + aby * t;
          let dx = particle.x - closestX;
          let dy = particle.y - closestY;
          const distance = Math.hypot(dx, dy);
          const minDistance = particle.radius * 0.55 + edgeThickness;
          if (distance >= minDistance || distance === 0) continue;
          dx /= distance;
          dy /= distance;
          const push = minDistance - distance;
          particle.x += dx * push;
          particle.y += dy * push;
          // Carry the previous position with the push, as in the particle
          // collision: the correction separates without inventing velocity.
          particle.px += dx * push;
          particle.py += dy * push;
          // Rub off sliding along the edge, so a part resting on a beam
          // does not creep along it.
          const rvx = particle.x - particle.px;
          const rvy = particle.y - particle.py;
          const tx = -dy;
          const ty = dx;
          const slide = (rvx * tx + rvy * ty) * 0.3;
          particle.px += tx * slide;
          particle.py += ty * slide;
          if (dy < -0.5) particle.grounded = true;
        }
      }
    }
  }
}

/** Push overlapping particles apart, heavier side moving less. */
function collideParticles(world) {
  const particles = allParticles(world);
  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      const minDistance = a.radius + b.radius;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq >= minDistance * minDistance || distanceSq === 0) continue;
      const distance = Math.sqrt(distanceSq);
      const overlap = (minDistance - distance) / distance;
      const pushX = dx * overlap * 0.5;
      const pushY = dy * overlap * 0.5;
      // Move the previous position with the push: the correction separates
      // the pair without inventing velocity, or the pair pumps energy and
      // launches itself.
      if (!a.pinned) {
        a.x -= pushX;
        a.y -= pushY;
        a.px -= pushX;
        a.py -= pushY;
      }
      if (!b.pinned) {
        b.x += pushX;
        b.y += pushY;
        b.px += pushX;
        b.py += pushY;
      }
      // Contact friction: rub off some of the sliding between the two, so
      // a crate stacked on another crate stays put instead of creeping off.
      const nx = dx / distance;
      const ny = dy / distance;
      const rvx = (a.x - a.px) - (b.x - b.px);
      const rvy = (a.y - a.py) - (b.y - b.py);
      const tx = -ny;
      const ty = nx;
      const slide = (rvx * tx + rvy * ty) * 0.25;
      if (!a.pinned) {
        a.px += tx * slide;
        a.py += ty * slide;
      }
      if (!b.pinned) {
        b.px -= tx * slide;
        b.py -= ty * slide;
      }
    }
  }
}

/** A sudden sideways jolt for every free particle: the collapse button. */
export function quakeWorld(world, random) {
  for (const particle of allParticles(world)) {
    if (particle.pinned) continue;
    particle.px -= random.range(-4, 4);
    particle.py -= random.range(1, 4);
  }
  world.shake = 14;
}

/** Advance the world by `dt` seconds, in fixed substeps. */
export function stepWorld(world, dt) {
  if (world.paused) return;
  world.impacts = [];
  const sub = dt / PHYSICS.substeps;
  for (let i = 0; i < PHYSICS.substeps; i += 1) {
    integrateParticles(world, sub);
    driveMotors(world, sub);
    // Solve, then collide, twice: the last word in a substep is the
    // collisions, so a constraint pass cannot push a part back into the
    // edge it was just separated from (that jitter walks stacks off).
    for (let pass = 0; pass < 2; pass += 1) {
      solveConstraints(world);
      for (const particle of allParticles(world)) collideWallsAndGround(world, particle);
      collideParticles(world);
      collideParticleStick(world);
    }
  }
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  // Dust settles: age it and drop the dead.
  for (const speck of world.dust) {
    speck.x += speck.vx * dt;
    speck.y += speck.vy * dt;
    speck.vy += 300 * dt;
    speck.life -= dt;
  }
  world.dust = world.dust.filter((speck) => speck.life > 0);
}

/** Spawn a puff of dust at a point, in the world's own palette. */
export function spawnDust(world, x, y, count, random) {
  for (let i = 0; i < count; i += 1) {
    world.dust.push({
      x: x + random.range(-8, 8),
      y: y - random.range(0, 6),
      vx: random.range(-40, 40),
      vy: random.range(-70, -10),
      life: random.range(0.4, 0.9),
      size: random.range(2, 5),
    });
  }
}

/** The centre of a body: the mean of its particles. */
export function bodyCentre(body) {
  let x = 0;
  let y = 0;
  for (const particle of body.particles) {
    x += particle.x;
    y += particle.y;
  }
  return { x: x / body.particles.length, y: y / body.particles.length };
}

/** The body whose shape contains the point, nearest centre wins. */
export function bodyAtPoint(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const body of world.bodies) {
    const centre = bodyCentre(body);
    const distance = Math.hypot(centre.x - x, centre.y - y);
    const reach = body.kind === 'ball' || body.kind === 'wheel' || body.kind === 'motor'
      ? body.radius + 6
      : 70;
    if (distance < reach && distance < bestDistance) {
      best = body;
      bestDistance = distance;
    }
  }
  return best;
}
