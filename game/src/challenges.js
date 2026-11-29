// Tumbleworks — the three goals beyond free play. Each one watches the
// world and, when its condition holds steady for two seconds, awards a star.

import { GOAL_RING, WORLD } from './config.js';

/** Fresh challenge state: none done, no progress held yet. */
export function createChallenges() {
  return {
    bridge: { done: false, held: 0 },
    tower: { done: false, held: 0 },
    goal: { done: false, held: 0 },
  };
}

/** A part that spans the whole pit, low enough to walk on. */
function bridgeHolds(world) {
  for (const body of world.bodies) {
    const particles = body.particles;
    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const a = particles[i];
        const b = particles[j];
        const crosses =
          (a.x < WORLD.pitLeft && b.x > WORLD.pitRight) ||
          (b.x < WORLD.pitLeft && a.x > WORLD.pitRight);
        const lowEnough = a.y < WORLD.groundY - 8 && b.y < WORLD.groundY - 8;
        if (crosses && lowEnough) return true;
      }
    }
  }
  return false;
}

/** Any particle stacked at least 320 px above the ground. */
function towerHolds(world) {
  const targetY = WORLD.groundY - 320;
  for (const body of world.bodies) {
    for (const particle of body.particles) {
      if (particle.y < targetY) return true;
    }
  }
  return false;
}

/** A ball or wheel whose centre is inside the golden ring. */
function goalHolds(world) {
  for (const body of world.bodies) {
    if (body.kind !== 'ball' && body.kind !== 'wheel' && body.kind !== 'motor') continue;
    const hub = body.particles[0];
    if (Math.hypot(hub.x - GOAL_RING.x, hub.y - GOAL_RING.y) < GOAL_RING.radius) return true;
  }
  return false;
}

/**
 * Check every challenge against the world. Returns the ids completed on
 * this call; `dt` is the frame time, used to measure the two-second hold.
 */
export function checkChallenges(world, state, dt) {
  const finished = [];
  const checks = {
    bridge: bridgeHolds(world),
    tower: towerHolds(world),
    goal: goalHolds(world),
  };
  for (const id of Object.keys(checks)) {
    const challenge = state[id];
    if (challenge.done) continue;
    if (checks[id]) {
      challenge.held += dt;
      if (challenge.held >= 2) {
        challenge.done = true;
        finished.push(id);
      }
    } else {
      challenge.held = 0;
    }
  }
  return finished;
}

/** How many stars the player has earned so far. */
export function starsEarned(state) {
  return Object.values(state).filter((challenge) => challenge.done).length;
}
