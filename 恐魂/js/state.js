import { CANVAS_WIDTH, CONTRACTS, FLOOR_Y } from "./data.js";

export const keys = new Set();
export const mouse = { x: CANVAS_WIDTH * 0.65, y: FLOOR_Y - 120 };

export const loadout = {
  weapon: "銀蝕短劍",
  lantern: "餘燼提燈",
  seal: "蝕魂印記",
  sedative: 2,
  censer: 2
};

export const player = {
  x: 200,
  y: FLOOR_Y,
  w: 34,
  h: 64,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: true,
  stamina: 100,
  maxStamina: 100,
  fear: 100,
  maxFear: 100,
  panic: false,
  soul: 100,
  maxSoul: 100,
  itemCd: 0,
  dodgeTimer: 0,
  dodgeCooldown: 0,
  iFrameTimer: 0,
  attackTimer: 0,
  attackCooldown: 0,
  attackHitIds: new Set(),
  inputBufferAttack: 0,
  inputBufferDodge: 0,
  hurtFlash: 0,
  fearGrace: 0
};

export const state = {
  screen: "hub", // hub | combat
  lightMode: 0,  // 0: 測試亮光, 1: 恐怖遮罩, 2: 全亮
  showGrid: false,
  time: 0,
  hitstop: 0,
  shake: 0,
  ledgerOpen: false,
  activeNote: "",
  doorOpenProgress: 0,
  transitioning: false,
  selectedContract: CONTRACTS[0],
  sealedIds: new Set(),
  combatPhase: "fighting", // fighting | sealing | victory | dead
  sealProgress: 0,
  boss: null,
  wave: null,
  particles: []
};

let audioCtx = null;
export function playTone(freq, duration = 0.12, type = "sine", gainVal = 0.05) {
  try {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (_) {}
}

export function spawnParticles(x, y, color, count, speed = 220) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * speed;
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 60,
      life: 0.25 + Math.random() * 0.35,
      maxLife: 0.6,
      color,
      size: 2 + Math.random() * 3.5
    });
  }
}

export function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 450 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
}

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}