// Tumbleworks — the parts a player can build with: beams, crates, balls,
// wheels, motor wheels and the rods that bolt parts together. Each spawner
// turns a mouse drag into particles and sticks the engine can simulate.

import { PALETTE } from './config.js';
import { addBody, makeBody, makeParticle, makeStick } from './physics.js';

/** A wooden beam between two points: a chain of particles, one every ~28 px,
 *  joined by stiff sticks, so it can rest on a crate at two points and a
 *  ball can rest on it anywhere along its length. */
export function spawnBeam(world, x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 24) return null;
  const count = Math.max(3, Math.round(length / 28) + 1);
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    particles.push(makeParticle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 9));
  }
  const sticks = [];
  for (let i = 0; i < count - 1; i += 1) {
    sticks.push(makeStick(particles[i], particles[i + 1], 0.95));
  }
  // Skip-one braces: a bare chain of distance sticks folds like a rope when
  // it lands; bracing every second particle keeps the beam a beam.
  for (let i = 0; i < count - 2; i += 1) {
    sticks.push(Object.assign(makeStick(particles[i], particles[i + 2], 0.9), { solid: false }));
  }
  const body = makeBody('beam', particles, sticks, {
    color: PALETTE.wood,
    label: 'Beam',
    angle: Math.atan2(y2 - y1, x2 - x1),
  });
  return addBody(world, body);
}

/** A wooden crate: four corner particles, edges plus both diagonals. */
export function spawnCrate(world, x, y, size) {
  const half = Math.max(16, size / 2);
  // Small corner radii: the crate rests on the flat edges below it, and big
  // corner spheres would interpenetrate the crate underneath at spawn.
  const corners = [
    makeParticle(x - half, y - half, 3),
    makeParticle(x + half, y - half, 3),
    makeParticle(x + half, y + half, 3),
    makeParticle(x - half, y + half, 3),
  ];
  const sticks = [
    makeStick(corners[0], corners[1]),
    makeStick(corners[1], corners[2]),
    makeStick(corners[2], corners[3]),
    makeStick(corners[3], corners[0]),
    // Diagonals brace the crate but are inside it: not solid edges, so a
    // part resting on the crate meets the flat top, not the bracing.
    Object.assign(makeStick(corners[0], corners[2]), { solid: false }),
    Object.assign(makeStick(corners[1], corners[3]), { solid: false }),
  ];
  const body = makeBody('crate', corners, sticks, {
    color: PALETTE.crate,
    label: 'Crate',
    radius: half,
  });
  return addBody(world, body);
}

/** A bouncy ball: one particle with a big collision radius. */
export function spawnBall(world, x, y, radius = 20) {
  const hub = makeParticle(x, y, radius);
  const body = makeBody('ball', [hub], [], {
    color: PALETTE.ball,
    label: 'Ball',
    radius,
  });
  return addBody(world, body);
}

/** A rolling wheel: one hub particle, drawn with spokes that spin. */
export function spawnWheel(world, x, y, radius = 26) {
  const hub = makeParticle(x, y, radius);
  const body = makeBody('wheel', [hub], [], {
    color: PALETTE.wheel,
    label: 'Wheel',
    radius,
  });
  return addBody(world, body);
}

/** A motor wheel: a wheel that drives itself along the ground. */
export function spawnMotorWheel(world, x, y, radius = 26) {
  const hub = makeParticle(x, y, radius);
  const body = makeBody('motor', [hub], [], {
    color: PALETTE.motor,
    label: 'Motor wheel',
    radius,
    motor: 120,
    facing: 1,
  });
  return addBody(world, body);
}

/** A vehicle: a beam chassis on two motor wheels, ready to roll. */
export function spawnVehicle(world, x, y) {
  const left = spawnMotorWheel(world, x - 46, y, 24);
  const right = spawnMotorWheel(world, x + 46, y, 24);
  // A low chassis, bolted to each wheel by TWO rods: a triangle on each
  // side, so the chassis cannot swing on its mounts like a hammock.
  const chassis = spawnBeam(world, x - 52, y - 34, x + 52, y - 34);
  if (!left || !right || !chassis) return null;
  linkBodies(world, left, chassis, 0, 0);
  linkBodies(world, left, chassis, 0, 1);
  linkBodies(world, right, chassis, 0, chassis.particles.length - 2);
  linkBodies(world, right, chassis, 0, chassis.particles.length - 1);
  return chassis;
}

/**
 * Bolt two bodies together with a metal rod between two of their
 * particles: the rod is a stick the solver treats like any other.
 */
export function linkBodies(world, first, second, firstIndex = 0, secondIndex = 0) {
  const a = first.particles[firstIndex];
  const b = second.particles[secondIndex];
  if (!a || !b) return null;
  const rod = makeStick(a, b, 1);
  rod.isRod = true;
  first.sticks.push(rod);
  return rod;
}

/** A plain snapshot of the world, for undo: bodies rebuilt from numbers. */
export function snapshotWorld(world) {
  return JSON.stringify(world.bodies.map((body) => ({
    kind: body.kind,
    color: body.color,
    label: body.label,
    radius: body.radius,
    angle: body.angle,
    motor: body.motor,
    facing: body.facing,
    particles: body.particles.map((p) => [p.x, p.y, p.radius, p.pinned]),
    sticks: body.sticks.map((s) => [
      body.particles.indexOf(s.a),
      body.particles.indexOf(s.b),
      s.stiffness,
      !!s.isRod,
    ]),
  })));
}

/** Restore a snapshot taken by snapshotWorld. */
export function restoreWorld(world, snapshot) {
  const saved = JSON.parse(snapshot);
  world.bodies = [];
  for (const data of saved) {
    const particles = data.particles.map(
      ([x, y, radius, pinned]) => makeParticle(x, y, radius, pinned),
    );
    const sticks = data.sticks.map(([ai, bi, stiffness, isRod]) => {
      const stick = makeStick(particles[ai], particles[bi], stiffness);
      stick.isRod = isRod;
      return stick;
    });
    const body = makeBody(data.kind, particles, sticks, {
      color: data.color,
      label: data.label,
      radius: data.radius,
      angle: data.angle,
      motor: data.motor,
      facing: data.facing,
    });
    body.id = world.nextBodyId;
    world.nextBodyId += 1;
    world.bodies.push(body);
  }
}
