// Tumbleworks — the four screenshot scenes. Each one builds a real scene
// from the same spawners the player uses, steps the physics forward a fixed
// number of steps with a fixed seed, and freezes it: the frame is what a
// short game really looks like, and the same seed always gives it.

import { WORLD } from './config.js';
import { makeRandom } from './random.js';
import { createWorld, quakeWorld, spawnDust, stepWorld } from './physics.js';
import {
  spawnBall,
  spawnBeam,
  spawnCrate,
  spawnMotorWheel,
  spawnVehicle,
  spawnWheel,
} from './parts.js';
import { createChallenges } from './challenges.js';

const STEP = 1 / 60;

/** Step the world forward `seconds` of fixed steps. */
function runFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(world, STEP);
}

/** Turn the last step's hard landings into dust, like the live game does. */
function dustFromImpacts(world, random) {
  for (const impact of world.impacts) {
    spawnDust(world, impact.x, impact.y, Math.min(8, Math.floor(impact.speed / 90)), random);
  }
}

/** Give every particle of a body a starting velocity, in px per second. */
function flingBody(body, vx, vy) {
  if (!body) return;
  for (const particle of body.particles) {
    particle.px = particle.x - vx * STEP;
    particle.py = particle.y - vy * STEP;
  }
}

/** A fresh world with a starter tower, a bridge and a vehicle on the road. */
function buildBusyScene(world) {
  // A crate tower on the left, three high, slightly off-centre.
  spawnCrate(world, 180, 580, 74);
  spawnCrate(world, 184, 506, 70);
  spawnCrate(world, 178, 438, 64);
  spawnBeam(world, 130, 400, 240, 396);
  spawnBall(world, 185, 350, 18);
  // A half-built bridge: a beam from the left slab reaching over the pit.
  spawnBeam(world, 430, 611, 560, 606);
  // A motor vehicle on the right, a wheel, and a ball on a crate in the
  // golden ring: a visible result of the player's construction.
  spawnVehicle(world, 740, 560);
  spawnWheel(world, 990, 480, 26);
  spawnCrate(world, 1015, 582, 60);
  spawnBall(world, 1015, 518, 18);
}

/**
 * Stage the named scene in a fresh world and return it with its challenge
 * state: cover (a busy sandbox in motion), collapse (a tower coming down),
 * vehicle (a motor vehicle mid-flight by the ring) or build (a fresh site
 * with a beam half-placed). Any other name stages the cover.
 */
export function stageShot(name) {
  const world = createWorld();
  const challenges = createChallenges();
  const random = makeRandom(20261129);

  if (name === 'collapse') {
    // A tall, slightly leaning tower, then a quake halfway through.
    spawnCrate(world, 300, 580, 80);
    spawnCrate(world, 306, 500, 76);
    spawnCrate(world, 298, 424, 72);
    spawnCrate(world, 310, 352, 68);
    spawnBeam(world, 250, 316, 360, 310);
    spawnCrate(world, 300, 268, 60);
    spawnBall(world, 420, 500, 20);
    spawnBeam(world, 470, 612, 600, 604);
    spawnBeam(world, 590, 602, 700, 612);
    runFor(world, 1.1);
    quakeWorld(world, random);
    runFor(world, 0.55);
    dustFromImpacts(world, random);
    spawnDust(world, 300, 600, 10, random);
    return { world, challenges };
  }

  if (name === 'vehicle') {
    // A ramp on a crate pillar, a flat beam on two pillars, and a motor
    // vehicle launched off the ramp's top, caught mid-flight by the ring.
    spawnCrate(world, 825, 582, 72);
    spawnCrate(world, 1000, 582, 72);
    spawnBeam(world, 700, 612, 830, 540);
    spawnBeam(world, 830, 540, 1010, 540);
    const vehicle = spawnVehicle(world, 800, 440);
    flingBody(vehicle, 170, 0);
    for (const body of world.bodies) {
      if (body.kind === "motor") flingBody(body, 170, 0);
    }
    spawnBall(world, 975, 505, 18);
    spawnWheel(world, 1020, 560, 24);
    spawnCrate(world, 220, 580, 76);
    spawnCrate(world, 224, 504, 70);
    spawnBeam(world, 430, 612, 560, 606);
    runFor(world, 0.38);
    dustFromImpacts(world, random);
    return { world, challenges };
  }

  if (name === 'build') {
    // A fresh site: one crate, one beam, a half-built bridge and a ball.
    spawnCrate(world, 200, 580, 76);
    spawnBeam(world, 430, 612, 560, 606);
    spawnBall(world, 330, 480, 20);
    spawnWheel(world, 880, 560, 26);
    runFor(world, 0.8);
    return { world, challenges };
  }

  buildBusyScene(world);
  runFor(world, 1.6);
  dustFromImpacts(world, random);
  return { world, challenges };
}

/** The query names in shots.json, in the order the screenshots are taken. */
export const SHOT_NAMES = ['cover', 'collapse', 'vehicle', 'build'];
