// Tumbleworks — the game itself: boot, the animation loop, the toolbar and
// challenge cards in the page, undo, toasts and the screenshot staging.

import { CHALLENGES, GOAL_RING, TOOLS, WORLD } from './config.js';
import { makeRandom } from './random.js';
import {
  bodyCentre,
  createWorld,
  quakeWorld,
  spawnDust,
  stepWorld,
} from './physics.js';
import {
  restoreWorld,
  snapshotWorld,
  spawnBall,
  spawnBeam,
  spawnCrate,
  spawnMotorWheel,
  spawnVehicle,
  spawnWheel,
} from './parts.js';
import { checkChallenges, createChallenges, starsEarned } from './challenges.js';
import { createAudio, playChime, playPop, playThud, unlockAudio } from './audio.js';
import { bindInput, createInput } from './input.js';
import { drawToast, renderWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const toolbar = document.getElementById('toolbar');
const challengeList = document.getElementById('challenges');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const random = makeRandom(20261129);
const audio = createAudio();
const input = createInput();
const undoStack = [];
let toastText = '';
let toastUntil = 0;

/** The world: staged from a screenshot scene, or a fresh sandbox. */
let world;
let challenges;
if (shotName) {
  const staged = stageShot(shotName);
  world = staged.world;
  challenges = staged.challenges;
  if (shotName === 'build') {
    // The build shot shows a beam half-placed: the ghost preview on.
    input.tool = 'beam';
    input.dragging = true;
    input.dragStart = { x: 470, y: 606 };
    input.dragCurrent = { x: 640, y: 588 };
  }
  if (shotName === 'cover') {
    // Let the bridge star be earned for real during the staging steps.
    for (let i = 0; i < 140; i += 1) checkChallenges(world, challenges, 1 / 60);
  }
} else {
  world = createWorld();
  challenges = createChallenges();
  startFreshScene(world);
}

/** The scene a first-time player opens on: a tower, a beam, a ball, a wheel. */
function startFreshScene(world) {
  spawnCrate(world, 200, 580, 76);
  spawnCrate(world, 204, 504, 70);
  spawnBeam(world, 150, 466, 260, 462);
  spawnBall(world, 330, 480, 20);
  spawnMotorWheel(world, 880, 560, 26);
  spawnBeam(world, 430, 612, 560, 606);
}

/** Push the world onto the undo stack, keeping the last 25 states. */
function pushUndo() {
  undoStack.push(snapshotWorld(world));
  if (undoStack.length > 25) undoStack.shift();
}

/** Restore the last undo state, if there is one. */
function undo() {
  const snapshot = undoStack.pop();
  if (!snapshot) return;
  restoreWorld(world, snapshot);
  playPop(audio, 380);
}

/** Show a toast line on the canvas for a couple of seconds. */
function showToast(text) {
  toastText = text;
  toastUntil = performance.now() + 2600;
}

/** Rebuild the challenge cards from the challenge state. */
function renderChallenges() {
  challengeList.innerHTML = '';
  for (const def of CHALLENGES) {
    const state = challenges[def.id];
    const card = document.createElement('div');
    card.className = `challenge${state.done ? ' done' : ''}`;
    card.innerHTML = `<b>${state.done ? '★ ' : '☆ '}${def.title}</b><span>${def.text}</span>`;
    challengeList.appendChild(card);
  }
}

/** Build the toolbar: one button per tool, then the action buttons. */
function buildToolbar() {
  for (const tool of TOOLS) {
    const button = document.createElement('button');
    button.className = 'tool';
    button.dataset.tool = tool.id;
    button.innerHTML = `<span class="dot" style="background:${tool.color}"></span>` +
      `<span class="name">${tool.label}</span><span class="key">${tool.key}</span>`;
    button.title = tool.hint;
    button.addEventListener('click', () => selectTool(tool.id));
    toolbar.appendChild(button);
  }
  const actions = [
    ['Quake (Q)', () => doQuake()],
    ['Spawn vehicle (V)', () => spawnVehicleAtRandom()],
    ['Pause (Space)', () => togglePause()],
    ['Gravity (G)', () => toggleGravity()],
    ['Undo (Z)', () => undo()],
    ['Clear (C)', () => clearWorld()],
    ['Sound (M)', () => toggleSound()],
  ];
  const group = document.createElement('div');
  group.className = 'actions';
  for (const [label, run] of actions) {
    const button = document.createElement('button');
    button.className = 'action';
    button.textContent = label;
    button.addEventListener('click', run);
    group.appendChild(button);
  }
  toolbar.appendChild(group);
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'Drag on the canvas to build. Right-click a part to delete it.';
  toolbar.appendChild(hint);
}

/** Select a tool: highlight its button and clear the rod's first pick. */
function selectTool(id) {
  input.tool = id;
  input.rodFirst = null;
  for (const button of toolbar.querySelectorAll('.tool')) {
    button.classList.toggle('active', button.dataset.tool === id);
  }
  playPop(audio, 620);
}

/** Shake the world: the collapse button, with dust and a thud. */
function doQuake() {
  pushUndo();
  quakeWorld(world, random);
  spawnDust(world, 300, 600, 12, random);
  playThud(audio, 300);
}

/** Drop a motor vehicle at a random spot on the ground. */
function spawnVehicleAtRandom() {
  pushUndo();
  const x = 200 + Math.random() * 700;
  spawnVehicle(world, x, 540);
  playPop(audio, 440);
}

/** Pause or resume the simulation. */
function togglePause() {
  world.paused = !world.paused;
  playPop(audio, world.paused ? 300 : 520);
}

/** Turn gravity off (parts float) or back on. */
function toggleGravity() {
  world.gravityOn = !world.gravityOn;
  playPop(audio, world.gravityOn ? 520 : 300);
}

/** Empty the world, keeping one ball to play with. */
function clearWorld() {
  pushUndo();
  world.bodies = [];
  spawnBall(world, 560, 300, 20);
  playPop(audio, 340);
}

/** Mute or unmute the synthesized sounds. */
function toggleSound() {
  audio.muted = !audio.muted;
  if (!audio.muted) playPop(audio, 520);
}

/** Flip every motor wheel to drive the other way. */
function flipMotors() {
  for (const body of world.bodies) {
    if (body.kind === 'motor') body.facing *= -1;
  }
  playPop(audio, 460);
}

/** The tool for a number key, or null. */
function toolForKey(key) {
  return TOOLS.find((tool) => tool.key === key) ?? null;
}

/** Keyboard shortcuts, wired through the input binder's key hook. */
function onKey(key) {
  const tool = toolForKey(key);
  if (tool) {
    selectTool(tool.id);
    return;
  }
  if (key === ' ') togglePause();
  else if (key === 'g') toggleGravity();
  else if (key === 'z') undo();
  else if (key === 'c') clearWorld();
  else if (key === 'q') doQuake();
  else if (key === 'v') spawnVehicleAtRandom();
  else if (key === 'f') flipMotors();
  else if (key === 'm') toggleSound();
}

/** What the input binder calls when a part is placed or a rod is bolted. */
function onPlace(body, sound) {
  playPop(sound, 520);
}

/** What the input binder calls when a part is erased. */
function onErase() {
  playPop(audio, 260);
}

buildToolbar();
renderChallenges();
selectTool('beam');

bindInput(canvas, world, input, {
  audio,
  onGesture: () => unlockAudio(audio),
  onSnapshot: () => pushUndo(),
  onPlace,
  onErase,
  onKey,
});

/** Spin plain wheels from how fast their hub is rolling. */
function spinWheels() {
  for (const body of world.bodies) {
    if (body.kind !== 'wheel') continue;
    const hub = body.particles[0];
    body.angle += (hub.x - hub.px) / Math.max(body.radius, 1);
  }
}

/** Turn this frame's hard impacts into dust and thuds. */
function handleImpacts() {
  for (const impact of world.impacts) {
    spawnDust(world, impact.x, impact.y, Math.min(8, Math.floor(impact.speed / 90)), random);
    playThud(audio, impact.speed);
  }
}

let lastTime = performance.now();
let stars = starsEarned(challenges);
let lastStars = -1;

/** One animation frame: step, check goals, draw. */
function frame(now) {
  const dt = Math.min(1 / 30, (now - lastTime) / 1000);
  lastTime = now;
  stepWorld(world, dt);
  spinWheels();
  handleImpacts();
  const finished = checkChallenges(world, challenges, dt);
  for (const id of finished) {
    const def = CHALLENGES.find((c) => c.id === id);
    showToast(`★ ${def.title} — ${def.reward}!`);
    playChime(audio);
  }
  stars = starsEarned(challenges);
  if (stars !== lastStars) {
    lastStars = stars;
    renderChallenges();
  }
  const tool = TOOLS.find((t) => t.id === input.tool);
  renderWorld(ctx, world, input, tool, stars, world.time, random);
  if (toastText && now < toastUntil) {
    drawToast(ctx, toastText);
  } else {
    toastText = '';
  }
  window.requestAnimationFrame(frame);
}

if (shotName) {
  // A screenshot scene is frozen: render it once, exactly as staged.
  const tool = TOOLS.find((t) => t.id === input.tool);
  renderWorld(ctx, world, input, tool, stars, world.time, random);
  renderChallenges();
  document.title = `Tumbleworks — ${shotName}`;
} else {
  window.requestAnimationFrame(frame);
}

export { GOAL_RING, WORLD };
