// Twin Sparks — shared constants, fighter definitions and controls.
// One job only: the numbers and names every other file reads.

const CANVAS_W = 1280;
const CANVAS_H = 720;
const GROUND_Y = 600;
const GRAVITY = 0.7;
const ROUND_TIME = 60;
const ROUNDS_TO_WIN = 2;

// How long a hit freezes the action (hitstop), in frames at 60fps.
const HITSTOP = { jab: 3, kick: 5, bolt: 4 };

// Move data: startup / active / recovery frames, reach in px, damage, knockback px, hitstun frames.
const MOVES = {
  jab: { startup: 4, active: 3, recovery: 8, reach: 66, damage: 4, knockback: 2, hitstun: 12 },
  kick: { startup: 9, active: 4, recovery: 14, reach: 96, damage: 7, knockback: 5, hitstun: 18 },
  bolt: { startup: 14, active: 0, recovery: 20, reach: 0, damage: 6, knockback: 3, hitstun: 14, cooldown: 150, speed: 7 },
};

const FIGHTERS = {
  kala: {
    name: 'KALA',
    title: 'Ember Knight',
    body: '#e8641f',
    dark: '#8f2f08',
    light: '#ffb347',
    accent: '#ffd23e',
    walkSpeed: 3.2,
    jumpVel: -13.5,
    crest: 'horns',
  },
  tira: {
    name: 'TIRA',
    title: 'Tide Warden',
    body: '#1f9e8e',
    dark: '#0b5a50',
    light: '#7fe3d4',
    accent: '#aef3ff',
    walkSpeed: 3.5,
    jumpVel: -13.5,
    crest: 'wave',
  },
};

// One keyboard, two players. P1 left hand, P2 right hand + arrows.
const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', bolt: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', bolt: 'Slash' },
};

// Deterministic random: screenshots staged from a fixed seed render the same every run.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
