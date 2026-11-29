// Tumbleworks — world constants, tool definitions and the palette.
// One clear job: every number the rest of the game agrees on lives here.

export const WORLD = {
  width: 1120,
  height: 720,
  groundY: 620,
  // The pit the bridge challenge has to span.
  pitLeft: 470,
  pitRight: 630,
  wallLeft: 0,
  wallRight: 1120,
  ceilingY: 0,
};

export const PHYSICS = {
  gravity: 1500,
  // Fixed step, substeps per animation frame.
  stepSeconds: 1 / 60,
  substeps: 3,
  constraintIterations: 8,
  airDamping: 0.999,
  groundFriction: 0.82,
  wallBounce: 0.35,
  // A hit harder than this spawns dust and a thud.
  impactSpeed: 260,
  // The fastest a particle may move in one substep: stops popped joints
  // from launching parts across the scene.
  maxStepMove: 10,
  maxBodies: 120,
};

export const GOAL_RING = { x: 1015, y: 540, radius: 46 };

export const TOOLS = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'Drag to lay a wooden beam', color: '#b07a3f' },
  { id: 'crate', key: '2', label: 'Crate', hint: 'Drag to size a wooden crate', color: '#c98a4b' },
  { id: 'ball', key: '3', label: 'Ball', hint: 'Click to drop a bouncy ball', color: '#e05252' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'Click to drop a rolling wheel', color: '#3f5a78' },
  { id: 'motor', key: '5', label: 'Motor wheel', hint: 'Click to drop a wheel that drives itself', color: '#e0a92e' },
  { id: 'rod', key: '6', label: 'Rod', hint: 'Click two parts to bolt them together', color: '#8a94a6' },
  { id: 'grab', key: '7', label: 'Grab', hint: 'Drag parts around, fling them', color: '#7ba05b' },
  { id: 'eraser', key: '8', label: 'Eraser', hint: 'Click a part to remove it', color: '#a06a8a' },
];

export const PALETTE = {
  skyTop: '#7ec3ee',
  skyBottom: '#dcefff',
  sun: '#ffd94d',
  cloud: 'rgba(255,255,255,0.92)',
  hillFar: '#8fc48a',
  hillNear: '#6aa864',
  grass: '#58a34e',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  pit: '#241708',
  wood: '#b07a3f',
  woodDark: '#8a5f2e',
  woodLight: '#d09a5c',
  crate: '#c98a4b',
  crateDark: '#9c6a35',
  ball: '#e05252',
  ballDark: '#a83232',
  wheel: '#3f5a78',
  wheelDark: '#2b3f57',
  motor: '#e0a92e',
  rod: '#9aa5b5',
  rodDark: '#6e7889',
  gold: '#f2c230',
  ink: '#22303f',
  panel: '#f4efe4',
};

export const CHALLENGES = [
  {
    id: 'bridge',
    title: 'Span the Gap',
    text: 'Bridge the pit with beams or crates and hold it 2 seconds.',
    reward: 'Bridge builder',
  },
  {
    id: 'tower',
    title: 'Tower High',
    text: 'Stack parts 320 px above the ground and hold it 2 seconds.',
    reward: 'Sky stacker',
  },
  {
    id: 'goal',
    title: 'Roll into the Ring',
    text: 'Get a ball or wheel through the golden ring.',
    reward: 'Ring roller',
  },
];
