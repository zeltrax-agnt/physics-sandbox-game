// Tumbleworks — mouse and keyboard: picking a tool, dragging to place a
// part, grabbing and flinging parts, bolting rods, erasing and the hotkeys.

import { WORLD } from './config.js';
import { bodyAtPoint, removeBody } from './physics.js';
import { linkBodies, spawnBall, spawnBeam, spawnCrate, spawnMotorWheel, spawnWheel } from './parts.js';

/** Fresh input state: the beam tool is selected, nothing is being dragged. */
export function createInput() {
  return {
    tool: 'beam',
    dragging: false,
    dragStart: null,
    dragCurrent: null,
    grabbed: null,
    grabOffset: { x: 0, y: 0 },
    rodFirst: null,
    mouse: { x: 0, y: 0, inside: false },
    keys: new Set(),
  };
}

/** Convert a pointer event on the canvas to world coordinates. */
export function eventToWorld(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
    y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
  };
}

/** Place the part the drag describes, for the click-to-drop tools. */
function dropAt(world, input, point, audio, onPlace) {
  let body = null;
  if (input.tool === 'ball') body = spawnBall(world, point.x, point.y, 20);
  if (input.tool === 'wheel') body = spawnWheel(world, point.x, point.y, 26);
  if (input.tool === 'motor') body = spawnMotorWheel(world, point.x, point.y, 26);
  if (body) onPlace(body, audio);
}

/** Finish a drag: beams and crates are sized by the drag, the rest drop. */
function finishDrag(world, input, point, audio, onPlace) {
  const start = input.dragStart;
  if (!start) return;
  let body = null;
  if (input.tool === 'beam') {
    body = spawnBeam(world, start.x, start.y, point.x, point.y);
  } else if (input.tool === 'crate') {
    const size = Math.max(32, Math.hypot(point.x - start.x, point.y - start.y));
    body = spawnCrate(world, (start.x + point.x) / 2, (start.y + point.y) / 2, Math.min(size, 150));
  }
  if (body) onPlace(body, audio);
}

/** Bolt a rod between two bodies, clicked one after the other. */
function rodClick(world, input, point, audio, onPlace) {
  const body = bodyAtPoint(world, point.x, point.y);
  if (!body) return;
  if (!input.rodFirst) {
    input.rodFirst = body;
    return;
  }
  if (body === input.rodFirst) return;
  const rod = linkBodies(world, input.rodFirst, body);
  input.rodFirst = null;
  if (rod) onPlace(null, audio);
}

/** Wire the canvas pointer and the keyboard. `hooks` is what the game does. */
export function bindInput(canvas, world, input, hooks) {
  canvas.addEventListener('pointerdown', (event) => {
    hooks.onGesture();
    const point = eventToWorld(canvas, event);
    input.mouse = { ...point, inside: true };
    if (event.button === 2) {
      const body = bodyAtPoint(world, point.x, point.y);
      if (body) {
        hooks.onErase(body);
        removeBody(world, body);
      }
      return;
    }
    if (input.tool === 'grab') {
      const body = bodyAtPoint(world, point.x, point.y);
      if (body) {
        input.grabbed = body;
        const centre = body.particles[0];
        input.grabOffset = { x: centre.x - point.x, y: centre.y - point.y };
      }
      return;
    }
    if (input.tool === 'eraser') {
      const body = bodyAtPoint(world, point.x, point.y);
      if (body) {
        hooks.onErase(body);
        removeBody(world, body);
      }
      return;
    }
    if (input.tool === 'rod') {
      rodClick(world, input, point, hooks.audio, hooks.onPlace);
      return;
    }
    if (input.tool === 'ball' || input.tool === 'wheel' || input.tool === 'motor') {
      hooks.onSnapshot();
      dropAt(world, input, point, hooks.audio, hooks.onPlace);
      return;
    }
    input.dragging = true;
    input.dragStart = point;
    input.dragCurrent = point;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = eventToWorld(canvas, event);
    input.mouse = { ...point, inside: true };
    if (input.dragging) input.dragCurrent = point;
    if (input.grabbed) {
      const target = {
        x: point.x + input.grabOffset.x,
        y: point.y + input.grabOffset.y,
      };
      const hub = input.grabbed.particles[0];
      hub.px = hub.x - (target.x - hub.x) * 0.35;
      hub.py = hub.y - (target.y - hub.y) * 0.35;
      hub.x = target.x;
      hub.y = target.y;
    }
  });

  const endDrag = (event) => {
    if (input.grabbed) {
      input.grabbed = null;
      return;
    }
    if (!input.dragging) return;
    input.dragging = false;
    const point = eventToWorld(canvas, event);
    hooks.onSnapshot();
    finishDrag(world, input, point, hooks.audio, hooks.onPlace);
    input.dragStart = null;
    input.dragCurrent = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => {
    input.mouse.inside = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.key.toLowerCase());
    hooks.onKey(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
}
