/**
 * src/renderer.js
 * Atmospheric 180x210 pixel-art swamp renderer for "Picozapato".
 * Renders time-of-day skies, shimmering water, mossy nest island, animated Shoebill,
 * interactive algae cleanup, pet tap animations, hats, and juicy particle/text effects.
 */

import { drawSprite, getSpriteCanvas, PALETTE } from './sprites.js';

const WIDTH = 180;
const HEIGHT = 210;

// Compact 5x7 crisp bitmap font (supports Spanish accents & punctuation)
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'Ñ': ['01110', '00000', '10001', '11001', '10101', '10011', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '¡': ['00100', '00000', '00100', '00100', '00100', '00100', '00100'],
  '?': ['01110', '10001', '00010', '00100', '00100', '00000', '00100'],
  '¿': ['00100', '00000', '00100', '00100', '01000', '10001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const ACCENT_MAP = {
  Á: 'A',
  É: 'E',
  Í: 'I',
  Ó: 'O',
  Ú: 'U',
  Ü: 'U',
};

function drawPixelText(ctx, text, centerX, y, color = '#fff7d6', outline = '#231a15') {
  const upper = String(text || '').toUpperCase();
  const charW = 6;
  const totalW = upper.length * charW - 1;
  let startX = Math.round(centerX - totalW / 2);
  const baseY = Math.round(y);

  // Keep inside horizontal bounds
  if (startX < 4) startX = 4;
  if (startX + totalW > WIDTH - 4) startX = WIDTH - 4 - totalW;

  // Outline pass
  ctx.fillStyle = outline;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const baseCh = ACCENT_MAP[ch] || ch;
    const glyph = FONT_5X7[baseCh] || FONT_5X7[' '];
    const gx = startX + i * charW;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          ctx.fillRect(gx + c - 1, baseY + r, 3, 1);
          ctx.fillRect(gx + c, baseY + r - 1, 1, 3);
        }
      }
    }
    if (ACCENT_MAP[ch]) {
      ctx.fillRect(gx + 1, baseY - 3, 3, 2);
    }
  }

  // Fill pass
  ctx.fillStyle = color;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const baseCh = ACCENT_MAP[ch] || ch;
    const glyph = FONT_5X7[baseCh] || FONT_5X7[' '];
    const gx = startX + i * charW;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          ctx.fillRect(gx + c, baseY + r, 1, 1);
        }
      }
    }
    if (ACCENT_MAP[ch]) {
      ctx.fillRect(gx + 2, baseY - 2, 2, 1);
    }
  }
}

const TIME_PALETTES = {
  dawn: {
    sky: ['#685478', '#b5727b', '#e89d76', '#fce0a8'],
    cloud: '#fff0d9',
    cloudShadow: '#d99c92',
    celestial: 'sun',
    celestialX: 130,
    celestialY: 72,
    celestialColor: '#ffeeb0',
    celestialHalo: 'rgba(255, 220, 148, 0.34)',
    stars: 0.25,
    fireflies: 0.2,
    pollen: 0.5,
    insects: 0.55,
    lanternGlow: 0,
    farTree: '#5c696e',
    nearTree: '#38524a',
    waterTop: '#66878a',
    waterMid: '#4a6e75',
    waterDeep: '#33535c',
    shimmer: '#f7c59e',
    islandTop: '#68995d',
    islandMid: '#467547',
    islandEdge: '#6e4d32',
    foam: '#edd0c4',
  },
  day: {
    sky: ['#5ca4cf', '#88c5de', '#bce2db', '#e8f0cc'],
    cloud: '#fdf7e8',
    cloudShadow: '#d4decb',
    celestial: 'sun',
    celestialX: 140,
    celestialY: 28,
    celestialColor: '#fff2a6',
    celestialHalo: 'rgba(255, 236, 150, 0.32)',
    stars: 0,
    fireflies: 0,
    pollen: 1,
    insects: 1,
    lanternGlow: 0,
    farTree: '#689980',
    nearTree: '#3f7354',
    waterTop: '#4d9991',
    waterMid: '#387d7c',
    waterDeep: '#285f63',
    shimmer: '#fae396',
    islandTop: '#6ea65b',
    islandMid: '#477d48',
    islandEdge: '#785436',
    foam: '#daf0de',
  },
  dusk: {
    sky: ['#493554', '#9c4c59', '#db7a52', '#f7c16f'],
    cloud: '#fcdb9c',
    cloudShadow: '#b56560',
    celestial: 'sun',
    celestialX: 44,
    celestialY: 76,
    celestialColor: '#ffd87d',
    celestialHalo: 'rgba(255, 184, 102, 0.36)',
    stars: 0.35,
    fireflies: 0.85,
    pollen: 0.4,
    insects: 0,
    lanternGlow: 0.6,
    farTree: '#523c4e',
    nearTree: '#33353e',
    waterTop: '#73555f',
    waterMid: '#4e495e',
    waterDeep: '#30354a',
    shimmer: '#ffd078',
    islandTop: '#567848',
    islandMid: '#385738',
    islandEdge: '#5c3d2b',
    foam: '#e0b396',
  },
  night: {
    sky: ['#1e2445', '#2b3461', '#3b4878', '#52618a'],
    cloud: '#4d5c82',
    cloudShadow: '#313d61',
    celestial: 'moon',
    celestialX: 142,
    celestialY: 28,
    celestialColor: '#fff4cf',
    celestialHalo: 'rgba(255, 240, 196, 0.26)',
    stars: 1,
    fireflies: 1,
    pollen: 0,
    insects: 0,
    lanternGlow: 1,
    farTree: '#283a52',
    nearTree: '#1c303d',
    waterTop: '#2d4d63',
    waterMid: '#213c52',
    waterDeep: '#182d40',
    shimmer: '#e8dcb5',
    islandTop: '#3a6647',
    islandMid: '#274a37',
    islandEdge: '#453124',
    foam: '#8aaabf',
  },
};

// Head anchor points (in sprite-pixel units before scale & flipX) for crisp hat placement
const HAT_ANCHORS = {
  chick_idle_1: { cx: 8, topY: 3 },
  chick_idle_2: { cx: 8, topY: 4 },
  chick_happy: { cx: 8, topY: 3 },
  chick_sleep: { cx: 9, topY: 6 },
  juvenile_idle_1: { cx: 9, topY: 3 },
  juvenile_idle_2: { cx: 9, topY: 4 },
  juvenile_bow: { cx: 10, topY: 7 },
  juvenile_clatter: { cx: 8, topY: 3 },
  juvenile_sleep: { cx: 10, topY: 8 },
  adult_idle_1: { cx: 10, topY: 3 },
  adult_idle_2: { cx: 10, topY: 4 },
  adult_bow: { cx: 11, topY: 8 },
  adult_clatter_1: { cx: 9, topY: 3 },
  adult_clatter_2: { cx: 11, topY: 3 },
  adult_happy: { cx: 10, topY: 3 },
  adult_sleep: { cx: 11, topY: 9 },
};

const ALGAE_SLOTS = [
  { x: 18, y: 168, phase: 0.2 },
  { x: 132, y: 170, phase: 1.9 },
  { x: 30, y: 189, phase: 3.4 },
  { x: 118, y: 190, phase: 4.8 },
];

const STARS = [
  { x: 16, y: 14, p: 0.1 },
  { x: 38, y: 24, p: 1.4 },
  { x: 58, y: 10, p: 2.3 },
  { x: 82, y: 20, p: 0.8 },
  { x: 102, y: 12, p: 3.1 },
  { x: 120, y: 26, p: 2.0 },
  { x: 164, y: 18, p: 4.2 },
  { x: 26, y: 44, p: 2.9 },
  { x: 70, y: 38, p: 1.1 },
  { x: 112, y: 46, p: 3.8 },
  { x: 158, y: 48, p: 0.5 },
  { x: 46, y: 56, p: 4.6 },
  { x: 94, y: 54, p: 2.2 },
];

function resolveTimeTheme(mode) {
  if (mode && mode !== 'auto' && TIME_PALETTES[mode]) return mode;
  const h = new Date().getHours();
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

function drawDitherBand(ctx, yStart, height, colorTop, colorBottom) {
  ctx.fillStyle = colorTop;
  ctx.fillRect(0, yStart, WIDTH, height);
  // 4px Bayer-style checkerboard transition at bottom edge of band
  ctx.fillStyle = colorBottom;
  const ditherY = yStart + height - 4;
  for (let dy = 0; dy < 4; dy++) {
    const y = ditherY + dy;
    if (y < 0 || y >= HEIGHT) continue;
    for (let x = 0; x < WIDTH; x++) {
      const pattern = dy < 2 ? (x + y) % 4 === 0 : (x + y) % 2 === 0;
      if (pattern) ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawPixelEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const rx2 = rx * rx;
  const ry2 = ry * ry;
  for (let dy = -ry; dy <= ry; dy++) {
    const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ry2)));
    ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
  }
}

export function createSwampRenderer(canvas, store, audio, callbacks = {}) {
  if (!canvas) {
    throw new Error('createSwampRenderer requires a valid canvas element');
  }

  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.style.imageRendering = 'pixelated';

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let running = false;
  let destroyed = false;
  let rafId = null;
  let lastFrameMs = 0;
  let elapsed = 0;

  // Ambient entities
  const clouds = [
    { x: 18, y: 20, w: 32, speed: 2.2 },
    { x: 96, y: 34, w: 26, speed: 1.6 },
    { x: 152, y: 16, w: 22, speed: 2.8 },
  ];

  const fireflies = Array.from({ length: 11 }, (_, i) => ({
    x: 14 + ((i * 21) % 152),
    y: 78 + ((i * 17) % 92),
    phase: i * 0.85,
    speedX: (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 2),
    ampY: 5 + (i % 4) * 2,
  }));

  const pollenMotes = Array.from({ length: 12 }, (_, i) => ({
    x: (i * 19 + 7) % WIDTH,
    y: 36 + ((i * 23) % 132),
    speedX: 3.5 + (i % 4) * 1.4,
    speedY: -2.2 - (i % 3) * 1.1,
    phase: i * 0.7,
    big: i % 3 === 0,
  }));

  const insects = [
    { kind: 'dragonfly', cx: 52, cy: 76, rx: 32, ry: 11, speed: 0.65, phase: 0.4 },
    { kind: 'butterfly', cx: 136, cy: 86, rx: 24, ry: 12, speed: 0.52, phase: 2.6 },
  ];

  // Interactive & animation state
  let facingLeft = false;
  let nextTurnAt = 5.5;
  let nextZzzAt = 0;
  let tapToggle = false;
  let lastEffectStamp = {};

  // Active character action override
  let actionAnim = null; // { type, t, duration, extra }
  // Particles, shockwaves, feed arc, wave sweep, floating texts
  const particles = [];
  const rings = [];
  const floatingTexts = [];
  let tossedFish = null; // { spriteKey, t, duration, startX, startY, targetX, targetY }
  let cleanWave = null; // { t, duration }
  let lightBeam = null; // { t, duration, color }
  let warmAura = null; // { t, duration }

  // Helper: read state safely
  function readState() {
    if (store && typeof store.getState === 'function') {
      return store.getState();
    }
    return {
      stage: 0,
      stageProgress: 0,
      eggWarmth: 50,
      stats: { hunger: 80, mood: 80, habitat: 85, energy: 90 },
      sleeping: false,
      activeHat: null,
      timeTheme: 'auto',
    };
  }

  function getAlgaeCount(state) {
    const habitat = state?.stats?.habitat ?? 100;
    if (habitat >= 70) return 0;
    if (habitat >= 55) return 1;
    if (habitat >= 40) return 2;
    if (habitat >= 25) return 3;
    return 4;
  }

  function spawnSpriteParticle(spriteKey, x, y, vx, vy, life, scale = 1, gravity = 0) {
    particles.push({
      kind: 'sprite',
      spriteKey,
      x,
      y,
      vx,
      vy,
      life,
      maxLife: life,
      scale,
      gravity,
    });
  }

  function spawnPixelParticle(color, x, y, vx, vy, life, size = 2, gravity = 65) {
    particles.push({
      kind: 'pixel',
      color,
      x,
      y,
      vx,
      vy,
      life,
      maxLife: life,
      size,
      gravity,
    });
  }

  function spawnFloatingText(text, x, y, color = '#fff5cc', duration = 1.35) {
    floatingTexts.push({
      text,
      x,
      y,
      vy: -16,
      life: duration,
      maxLife: duration,
      color,
    });
  }

  function getPetCenter(stage) {
    if (stage === 0) return { x: 90, y: 140 };
    if (stage === 1) return { x: 90, y: 136 };
    if (stage === 2) return { x: 90, y: 128 };
    return { x: 90, y: 124 };
  }

  function triggerEffect(type, payload = {}) {
    const now = performance.now();
    // Deduplicate identical non-text effects triggered twice within 180ms (e.g. store event + UI call)
    if (type !== 'floating_text') {
      const prev = lastEffectStamp[type] || 0;
      if (now - prev < 180) return;
      lastEffectStamp[type] = now;
    }

    const state = readState();
    const stage = state.stage ?? 0;
    const center = getPetCenter(stage);

    switch (type) {
      case 'warm': {
        warmAura = { t: 0, duration: 1.2 };
        actionAnim = { type: 'wobble', t: 0, duration: 0.75 };
        for (let i = 0; i < 10; i++) {
          const angle = (i / 10) * Math.PI * 2;
          spawnSpriteParticle(
            'sparkle',
            center.x + Math.cos(angle) * 20 - 4,
            center.y + Math.sin(angle) * 14,
            Math.cos(angle) * 8,
            -18 - Math.random() * 16,
            0.85 + Math.random() * 0.4,
            1,
            -4
          );
        }
        spawnFloatingText(payload.text || '¡CALORCITO!', 90, 96, '#ffe07a');
        break;
      }

      case 'feed': {
        facingLeft = false;
        const fishKey = payload.golden ? 'fish_golden' : 'fish_lung';
        tossedFish = {
          spriteKey: fishKey,
          t: 0,
          duration: 0.46,
          startX: 20,
          startY: 192,
          targetX: stage === 1 ? 104 : stage === 2 ? 110 : 116,
          targetY: stage === 1 ? 128 : stage === 2 ? 116 : 110,
        };
        actionAnim = { type: 'feed', t: 0, duration: 1.15 };
        break;
      }

      case 'bow': {
        facingLeft = false;
        actionAnim = { type: stage === 0 ? 'wobble' : 'bow', t: 0, duration: 1.15 };
        for (let i = 0; i < 4; i++) {
          spawnSpriteParticle(
            'heart',
            center.x - 16 + i * 11,
            center.y - 26 - (i % 2) * 8,
            (Math.random() - 0.5) * 12,
            -22 - i * 4,
            1.0 + i * 0.12,
            1,
            0
          );
        }
        spawnFloatingText(
          payload.text || (stage === 0 ? '¡HOLA HUEVO!' : '¡REVERENCIA!'),
          90,
          72,
          '#ffb3c6'
        );
        break;
      }

      case 'clatter': {
        facingLeft = false;
        actionAnim = { type: 'clatter', t: 0, duration: 0.95 };
        const beakX = stage === 1 ? 114 : stage === 2 ? 122 : 132;
        const beakY = stage === 1 ? 128 : stage === 2 ? 114 : 110;
        for (let i = 0; i < 3; i++) {
          rings.push({
            x: beakX,
            y: beakY,
            r: 4,
            maxR: 30 + i * 9,
            delay: i * 0.14,
            t: 0,
            duration: 0.55,
            color: i % 2 === 0 ? '#ffe875' : '#ffffff',
          });
        }
        for (let i = 0; i < 3; i++) {
          spawnSpriteParticle(
            'note',
            beakX - 4,
            beakY - 8,
            14 + i * 9,
            -20 - i * 6,
            0.9,
            1,
            0
          );
        }
        spawnFloatingText(payload.text || '¡CLAC-CLAC!', 92, 68, '#ffe875');
        break;
      }

      case 'clean': {
        cleanWave = { t: 0, duration: 0.85 };
        for (let i = 0; i < 14; i++) {
          spawnSpriteParticle(
            'sparkle',
            18 + Math.random() * 144,
            148 + Math.random() * 48,
            (Math.random() - 0.5) * 18,
            -18 - Math.random() * 20,
            0.7 + Math.random() * 0.45,
            1,
            0
          );
        }
        spawnFloatingText(payload.text || '¡LIMPIO!', 90, 80, '#9ce0f0');
        break;
      }

      case 'hatch': {
        actionAnim = { type: 'hatch', t: 0, duration: 1.45 };
        lightBeam = { t: 0, duration: 1.45, color: '#ffe875' };
        rings.push({
          x: 90,
          y: 138,
          r: 6,
          maxR: 62,
          delay: 0.25,
          t: 0,
          duration: 0.75,
          color: '#ffe875',
        });
        // Flying cream eggshell shards
        const shardColors = [PALETTE.eggLight, PALETTE.eggBase, PALETTE.eggShadow, PALETTE.white];
        for (let i = 0; i < 18; i++) {
          const ang = -Math.PI + Math.random() * Math.PI * 2;
          const spd = 28 + Math.random() * 52;
          spawnPixelParticle(
            shardColors[i % shardColors.length],
            90 + (Math.random() - 0.5) * 16,
            138 + (Math.random() - 0.5) * 14,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 35,
            0.85 + Math.random() * 0.5,
            i % 3 === 0 ? 3 : 2,
            110
          );
        }
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          spawnSpriteParticle(
            'sparkle',
            90 - 4,
            136 - 4,
            Math.cos(ang) * 42,
            Math.sin(ang) * 34 - 12,
            1.1,
            1,
            10
          );
        }
        spawnFloatingText('¡ECLOSIÓN!', 90, 62, '#ffe875', 1.8);
        break;
      }

      case 'evolve': {
        actionAnim = { type: 'happy', t: 0, duration: 1.5 };
        lightBeam = { t: 0, duration: 1.5, color: '#a8f0ff' };
        for (let i = 0; i < 2; i++) {
          rings.push({
            x: 90,
            y: 126,
            r: 8,
            maxR: 64 + i * 14,
            delay: i * 0.2,
            t: 0,
            duration: 0.8,
            color: i === 0 ? '#ffe875' : '#9ce0f0',
          });
        }
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          spawnSpriteParticle(
            'sparkle',
            90 - 4,
            124 - 4,
            Math.cos(ang) * 46,
            Math.sin(ang) * 36 - 10,
            1.15,
            1,
            4
          );
        }
        spawnFloatingText(payload.text || '¡EVOLUCIÓN!', 90, 58, '#ffe875', 1.8);
        break;
      }

      case 'floating_text': {
        spawnFloatingText(
          payload.text || '',
          payload.x ?? 90,
          payload.y ?? 76,
          payload.color || '#fff5cc',
          payload.duration || 1.35
        );
        break;
      }

      default:
        break;
    }
  }

  // Subscribe to hatch/evolve events automatically (deduplicated with triggerEffect)
  const unsubEvents = [];
  if (store && typeof store.on === 'function') {
    const u1 = store.on('hatch', () => triggerEffect('hatch'));
    const u2 = store.on('evolve', () => triggerEffect('evolve'));
    if (typeof u1 === 'function') unsubEvents.push(u1);
    if (typeof u2 === 'function') unsubEvents.push(u2);
  }

  // Convert pointer coordinates to 180x210 canvas pixels
  function clientToCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -1, y: -1 };
    const x = ((ev.clientX - rect.left) / rect.width) * WIDTH;
    const y = ((ev.clientY - rect.top) / rect.height) * HEIGHT;
    return { x, y };
  }

  function handlePointerDown(ev) {
    if (destroyed) return;
    const pt = clientToCanvas(ev);
    const state = readState();

    // 1) Check interactive algae spots first
    const algaeCount = getAlgaeCount(state);
    for (let i = 0; i < algaeCount; i++) {
      const slot = ALGAE_SLOTS[i];
      const bobY = Math.round(Math.sin(elapsed * 2 + slot.phase) * 1.5);
      const ax = slot.x;
      const ay = slot.y + bobY;
      // Algae sprite is 16x10 drawn at scale 2 => 32x20, add touch padding
      if (pt.x >= ax - 6 && pt.x <= ax + 38 && pt.y >= ay - 6 && pt.y <= ay + 26) {
        for (let k = 0; k < 6; k++) {
          spawnSpriteParticle(
            'sparkle',
            ax + 12 + (Math.random() - 0.5) * 16,
            ay + 6 + (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 24,
            -18 - Math.random() * 18,
            0.7,
            1,
            0
          );
        }
        if (audio && typeof audio.playClean === 'function') audio.playClean();
        if (callbacks && typeof callbacks.onTapAlgae === 'function') {
          callbacks.onTapAlgae();
        } else if (store && typeof store.careClean === 'function') {
          store.careClean();
          triggerEffect('clean');
        }
        return;
      }
    }

    // 2) Check pet / egg tap box (generous thumb-friendly region)
    if (pt.x >= 40 && pt.x <= 140 && pt.y >= 74 && pt.y <= 184) {
      const stage = state.stage ?? 0;
      const beforeStamp = { ...lastEffectStamp };

      if (callbacks && typeof callbacks.onTapPet === 'function') {
        callbacks.onTapPet();
      } else if (audio && typeof audio.playTap === 'function') {
        audio.playTap();
      }

      // If onTapPet didn't already trigger a specific effect, play an immediate joyful reaction!
      const triggeredByCallback =
        lastEffectStamp.warm !== beforeStamp.warm ||
        lastEffectStamp.bow !== beforeStamp.bow ||
        lastEffectStamp.clatter !== beforeStamp.clatter ||
        lastEffectStamp.hatch !== beforeStamp.hatch;

      if (!triggeredByCallback) {
        if (stage === 0) {
          actionAnim = { type: 'wobble', t: 0, duration: 0.65 };
          spawnSpriteParticle('heart', 85, 108, 0, -20, 0.9, 1, 0);
          spawnSpriteParticle('sparkle', 72, 118, -10, -16, 0.75, 1, 0);
          spawnSpriteParticle('sparkle', 102, 118, 10, -16, 0.75, 1, 0);
        } else if (state.sleeping) {
          actionAnim = { type: 'wobble', t: 0, duration: 0.45 };
          spawnSpriteParticle('heart', 86, 104, 0, -16, 0.9, 1, 0);
        } else {
          tapToggle = !tapToggle;
          if (tapToggle) {
            triggerEffect('bow');
          } else {
            triggerEffect('clatter');
          }
        }
      }
    }
  }

  canvas.addEventListener('pointerdown', handlePointerDown);

  function update(dt) {
    elapsed += dt;
    const state = readState();

    // Drift clouds
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.x += c.speed * dt;
      if (c.x > WIDTH + 12) c.x = -c.w - 8;
    }

    // Drift fireflies
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      f.x += f.speedX * dt;
      if (f.x < 6) {
        f.x = 6;
        f.speedX = Math.abs(f.speedX);
      } else if (f.x > WIDTH - 10) {
        f.x = WIDTH - 10;
        f.speedX = -Math.abs(f.speedX);
      }
    }

    // Drift golden pollen motes
    for (let i = 0; i < pollenMotes.length; i++) {
      const m = pollenMotes[i];
      m.x += m.speedX * dt;
      m.y += m.speedY * dt;
      if (m.x > WIDTH + 4) m.x = -4;
      if (m.y < 24) {
        m.y = 172;
        m.x = (m.x + 37) % WIDTH;
      }
    }

    // Occasional idle turn when awake and not acting
    if (state.stage >= 1 && !state.sleeping && !actionAnim && elapsed >= nextTurnAt) {
      facingLeft = Math.random() < 0.35;
      nextTurnAt = elapsed + 4.5 + Math.random() * 5.0;
    }

    // Sleeping Zzz spawner
    if (state.sleeping && state.stage >= 1 && elapsed >= nextZzzAt) {
      nextZzzAt = elapsed + 1.15;
      spawnSpriteParticle(
        'zzz',
        98 + (Math.random() - 0.5) * 10,
        state.stage === 1 ? 112 : 96,
        6 + Math.random() * 4,
        -16,
        1.7,
        1,
        0
      );
    }

    // Active action animation timer
    if (actionAnim) {
      actionAnim.t += dt;
      if (actionAnim.t >= actionAnim.duration) {
        actionAnim = null;
      }
    }

    // Tossed lungfish parabolic arc
    if (tossedFish) {
      tossedFish.t += dt;
      if (tossedFish.t >= tossedFish.duration) {
        const tx = tossedFish.targetX;
        const ty = tossedFish.targetY;
        const isGolden = tossedFish.spriteKey === 'fish_golden';
        tossedFish = null;
        // Crunch crumbs + hearts!
        const crumbColors = isGolden
          ? [PALETTE.amberBright, PALETTE.amber, PALETTE.white]
          : [PALETTE.waterBase, PALETTE.marshLight, PALETTE.beakLight];
        for (let i = 0; i < 10; i++) {
          spawnPixelParticle(
            crumbColors[i % crumbColors.length],
            tx,
            ty,
            (Math.random() - 0.5) * 48,
            -26 - Math.random() * 28,
            0.55 + Math.random() * 0.25,
            2,
            115
          );
        }
        for (let i = 0; i < 3; i++) {
          spawnSpriteParticle(
            'heart',
            80 + i * 10,
            92 - i * 4,
            (Math.random() - 0.5) * 10,
            -22 - i * 3,
            0.95,
            1,
            0
          );
        }
        spawnFloatingText(isGolden ? '¡DELICIOSO!' : '¡ÑAM!', 90, 72, '#ffe875');
      }
    }

    if (cleanWave) {
      cleanWave.t += dt;
      if (cleanWave.t >= cleanWave.duration) cleanWave = null;
    }

    if (lightBeam) {
      lightBeam.t += dt;
      if (lightBeam.t >= lightBeam.duration) lightBeam = null;
    }

    if (warmAura) {
      warmAura.t += dt;
      if (warmAura.t >= warmAura.duration) warmAura = null;
    }

    // Update rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      if (r.delay > 0) {
        r.delay -= dt;
        continue;
      }
      r.t += dt;
      if (r.t >= r.duration) {
        rings.splice(i, 1);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Update floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  function drawSkyAndHorizon(pal) {
    // 4-band dithered sky (y: 0..108)
    const bandHeights = [26, 26, 26, 30];
    let y = 0;
    for (let i = 0; i < 4; i++) {
      const nextColor = pal.sky[Math.min(i + 1, 3)];
      drawDitherBand(ctx, y, bandHeights[i], pal.sky[i], i < 3 ? nextColor : pal.sky[3]);
      y += bandHeights[i];
    }

    // Twinkling pixel stars
    if (pal.stars > 0) {
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 2.4 + s.p);
        if (twinkle * pal.stars < 0.25) continue;
        ctx.fillStyle = twinkle > 0.85 ? '#ffffff' : '#d6e7ff';
        ctx.fillRect(s.x, s.y, 1, 1);
        if (twinkle > 0.92 && pal.stars > 0.6) {
          ctx.fillRect(s.x - 1, s.y, 3, 1);
          ctx.fillRect(s.x, s.y - 1, 1, 3);
        }
      }
    }

    // Sun or Crescent Moon
    const cx = pal.celestialX;
    const cy = pal.celestialY;
    ctx.fillStyle = pal.celestialHalo;
    drawPixelEllipse(ctx, cx, cy, 16, 16, pal.celestialHalo);

    if (pal.celestial === 'sun') {
      drawPixelEllipse(ctx, cx, cy, 10, 10, pal.celestialColor);
      drawPixelEllipse(ctx, cx - 2, cy - 2, 5, 5, '#ffffff');
    } else {
      // Crescent moon
      drawPixelEllipse(ctx, cx, cy, 9, 9, pal.celestialColor);
      drawPixelEllipse(ctx, cx + 4, cy - 2, 7, 7, pal.sky[1]);
    }

    // Soft pixel clouds
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const rx = Math.round(c.x);
      const ry = Math.round(c.y);
      ctx.fillStyle = pal.cloudShadow;
      ctx.fillRect(rx + 2, ry + 4, c.w - 4, 4);
      ctx.fillStyle = pal.cloud;
      ctx.fillRect(rx + 4, ry, c.w - 10, 5);
      ctx.fillRect(rx, ry + 3, c.w, 4);
      ctx.fillRect(rx + 8, ry - 2, Math.max(8, c.w - 18), 3);
    }

    // Distant misty treeline (y: 86..112)
    ctx.fillStyle = pal.farTree;
    for (let x = 0; x < WIDTH; x += 6) {
      const h = 10 + Math.round(Math.sin(x * 0.085) * 5 + Math.cos(x * 0.21) * 3);
      ctx.fillRect(x, 110 - h, 7, h + 2);
    }

    // Closer papyrus marsh bank silhouette
    ctx.fillStyle = pal.nearTree;
    for (let x = 0; x < WIDTH; x += 4) {
      const h = 6 + Math.round(Math.sin(x * 0.14 + 1.1) * 4 + (x % 12 === 0 ? 5 : 0));
      ctx.fillRect(x, 112 - h, 5, h + 2);
      // Tiny distant papyrus crown tufts
      if (x % 16 === 0) {
        ctx.fillRect(x + 1, 106 - h, 1, 5);
        ctx.fillRect(x - 1, 105 - h, 5, 2);
      }
    }
  }

  function drawWaterAndIsland(pal, state) {
    // Layered swamp water (y: 112..210)
    ctx.fillStyle = pal.waterTop;
    ctx.fillRect(0, 112, WIDTH, 26);
    drawDitherBand(ctx, 134, 30, pal.waterTop, pal.waterMid);
    drawDitherBand(ctx, 160, 50, pal.waterMid, pal.waterDeep);

    // Shimmering reflection column under sun/moon
    ctx.fillStyle = pal.shimmer;
    for (let row = 0; row < 14; row++) {
      const wy = 115 + row * 5;
      const sway = Math.round(Math.sin(elapsed * 2.2 + row * 0.9) * (3 + row * 0.4));
      const w = Math.max(4, 22 - row);
      ctx.globalAlpha = Math.max(0.18, 0.55 - row * 0.03);
      ctx.fillRect(Math.round(pal.celestialX - w / 2 + sway), wy, w, 1);
    }
    ctx.globalAlpha = 1;

    // Ambient horizontal water ripples (longer & brighter during golden-hour dusk/dawn)
    const isGoldenHour = pal.lanternGlow > 0 && pal.lanternGlow < 1;
    ctx.fillStyle = isGoldenHour ? pal.shimmer : pal.foam;
    for (let i = 0; i < 9; i++) {
      const ry = 119 + i * 10;
      const rx = Math.round(((i * 37 + elapsed * (5 + (i % 3) * 2)) % (WIDTH + 28)) - 18);
      const rw = (isGoldenHour ? 14 : 9) + (i % 3) * 6;
      ctx.globalAlpha = isGoldenHour ? 0.36 : 0.28;
      ctx.fillRect(rx, ry, rw, 1);
    }
    ctx.globalAlpha = 1;

    // Floating background lily pads (with delicate pink/cream lotus blossoms)
    const padBob1 = Math.round(Math.sin(elapsed * 1.6) * 1);
    const padBob2 = Math.round(Math.sin(elapsed * 1.4 + 2.1) * 1);
    drawSprite(ctx, 'lilypad', 14, 130 + padBob1, 1, false);
    drawSprite(ctx, 'lilypad', 144, 136 + padBob2, 1, true);
    drawSprite(ctx, 'lilypad', 12, 182 + padBob2, 1, false);

    // Mossy Wetland Island centered at (90, 166)
    // Soft animated concentric shoreline water ripples around the island/nest
    const rPhase1 = (elapsed * 0.45) % 1;
    const rPhase2 = (elapsed * 0.45 + 0.5) % 1;
    ctx.save();
    ctx.strokeStyle = pal.foam;
    ctx.lineWidth = 1;
    for (const rp of [rPhase1, rPhase2]) {
      ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.34;
      ctx.beginPath();
      ctx.ellipse(90, 170, 56 + rp * 11, 16 + rp * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    const rippleExpand = Math.round(Math.sin(elapsed * 2.1) * 1);
    ctx.globalAlpha = 0.32;
    drawPixelEllipse(ctx, 90, 169, 60 + rippleExpand, 18, pal.foam);
    ctx.globalAlpha = 1;

    // Warm mud bank & layered sunlit moss turf
    drawPixelEllipse(ctx, 90, 168, 56, 16, pal.islandEdge);
    drawPixelEllipse(ctx, 90, 165, 53, 14, pal.islandMid);
    drawPixelEllipse(ctx, 90, 163, 46, 11, pal.islandTop);

    // Cozy moss tufts around the island edge
    ctx.fillStyle = PALETTE.marshBright;
    const tufts = [
      [44, 162],
      [58, 170],
      [74, 174],
      [104, 173],
      [120, 168],
      [132, 161],
      [48, 156],
      [126, 155],
    ];
    for (let i = 0; i < tufts.length; i++) {
      const [tx, ty] = tufts[i];
      ctx.fillRect(tx, ty, 1, 2);
      ctx.fillRect(tx + 2, ty - 1, 1, 3);
    }
    // Tiny meadow flowers (cream daisies, peach-pink blossoms, golden buttercups)
    const flowers = [
      [52, 165, PALETTE.lotusLight],
      [64, 172, PALETTE.white],
      [115, 171, PALETTE.amberBright],
      [125, 163, PALETTE.lotusLight],
      [42, 166, PALETTE.amberBright],
      [108, 175, PALETTE.white],
    ];
    for (let i = 0; i < flowers.length; i++) {
      const [fx, fy, col] = flowers[i];
      ctx.fillStyle = PALETTE.marshDark;
      ctx.fillRect(fx, fy + 2, 1, 1);
      ctx.fillStyle = col;
      ctx.fillRect(fx, fy, 2, 2);
    }

    // Cozy marsh lantern nestled beside the island/nest (warm glowing rings at dusk & night)
    if (pal.lanternGlow > 0) {
      const lx = 132;
      const ly = 148;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 4.2);
      const g = pal.lanternGlow * pulse;
      const gx = lx + 6;
      const gy = ly + 6;
      ctx.save();
      // Concentric warm amber pixel glow rings
      ctx.globalAlpha = 0.14 * g;
      drawPixelEllipse(ctx, gx, gy, 28, 22, '#ff9d3b');
      ctx.globalAlpha = 0.2 * g;
      drawPixelEllipse(ctx, gx, gy, 19, 15, '#ffc459');
      ctx.globalAlpha = 0.28 * g;
      drawPixelEllipse(ctx, gx, gy, 11, 9, '#ffeb99');
      // Soft amber reflection shimmering in the water below the lantern
      ctx.globalAlpha = 0.26 * g;
      ctx.fillStyle = '#ffc966';
      const sway = Math.round(Math.sin(elapsed * 3.1) * 1.5);
      ctx.fillRect(gx - 5 + sway, 178, 10, 1);
      ctx.fillRect(gx - 3 - sway, 181, 6, 1);
      ctx.restore();
      drawSprite(ctx, 'lantern', lx, ly, 1, false);
    }

    // Dirty algae spots when habitat < 70
    const algaeCount = getAlgaeCount(state);
    for (let i = 0; i < algaeCount; i++) {
      const slot = ALGAE_SLOTS[i];
      const bobY = Math.round(Math.sin(elapsed * 2 + slot.phase) * 1.5);
      drawSprite(ctx, 'algae', slot.x, slot.y + bobY, 2, i % 2 === 1);
      // Tiny rising marsh bubble
      const bPhase = (elapsed * 1.2 + slot.phase) % 1;
      ctx.fillStyle = PALETTE.marshBright;
      ctx.fillRect(
        Math.round(slot.x + 12 + Math.sin(elapsed * 4 + i) * 3),
        Math.round(slot.y + bobY - bPhase * 8),
        2,
        2
      );
    }
  }

  function resolvePetPose(state) {
    const stage = state.stage ?? 0;
    const sleeping = Boolean(state.sleeping);
    const breathFrame = Math.floor(elapsed / 0.72) % 2;

    if (stage === 0) {
      if (actionAnim && actionAnim.type === 'hatch') {
        return actionAnim.t < 0.55 ? 'egg_crack_1' : 'egg_crack_2';
      }
      const prog = state.stageProgress ?? 0;
      if (prog >= 75) return 'egg_crack_2';
      if (prog >= 45) return 'egg_crack_1';
      return breathFrame === 0 ? 'egg_idle_1' : 'egg_idle_2';
    }

    if (stage === 1) {
      if (actionAnim) {
        if (actionAnim.type === 'bow' || actionAnim.type === 'happy' || actionAnim.type === 'clatter') {
          return 'chick_happy';
        }
        if (actionAnim.type === 'feed' && actionAnim.t > 0.42) {
          return 'chick_happy';
        }
      }
      if (sleeping) return 'chick_sleep';
      return breathFrame === 0 ? 'chick_idle_1' : 'chick_idle_2';
    }

    if (stage === 2) {
      if (actionAnim) {
        if (actionAnim.type === 'bow') return 'juvenile_bow';
        if (actionAnim.type === 'clatter') {
          return Math.floor(actionAnim.t * 16) % 2 === 0 ? 'juvenile_clatter' : 'juvenile_idle_1';
        }
        if (actionAnim.type === 'feed') {
          if (actionAnim.t > 0.34 && actionAnim.t < 0.58) return 'juvenile_clatter';
          if (actionAnim.t >= 0.58) return 'juvenile_bow';
        }
        if (actionAnim.type === 'happy') return 'juvenile_bow';
      }
      if (sleeping) return 'juvenile_sleep';
      return breathFrame === 0 ? 'juvenile_idle_1' : 'juvenile_idle_2';
    }

    // Stage 3: Adult Balaeniceps rex
    if (actionAnim) {
      if (actionAnim.type === 'bow') return 'adult_bow';
      if (actionAnim.type === 'clatter') {
        return Math.floor(actionAnim.t * 16) % 2 === 0 ? 'adult_clatter_1' : 'adult_clatter_2';
      }
      if (actionAnim.type === 'feed') {
        if (actionAnim.t > 0.34 && actionAnim.t < 0.56) return 'adult_clatter_1';
        if (actionAnim.t >= 0.56) return 'adult_happy';
      }
      if (actionAnim.type === 'happy') return 'adult_happy';
    }
    if (sleeping) return 'adult_sleep';
    return breathFrame === 0 ? 'adult_idle_1' : 'adult_idle_2';
  }

  function drawPetAndNest(state) {
    const stage = state.stage ?? 0;
    const poseKey = resolvePetPose(state);
    const sprite = getSpriteCanvas(poseKey);
    if (!sprite) return;

    const petScale = 3;
    const sw = sprite.width * petScale;
    const sh = sprite.height * petScale;

    // Warm golden aura behind egg/pet when warming
    if (warmAura) {
      const p = warmAura.t / warmAura.duration;
      const alpha = Math.sin(p * Math.PI) * 0.45;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawPixelEllipse(ctx, 90, 144, 34 + Math.round(p * 8), 26 + Math.round(p * 6), '#ffd24c');
      drawPixelEllipse(ctx, 90, 144, 24 + Math.round(p * 5), 18 + Math.round(p * 4), '#fff3b0');
      ctx.restore();
    }

    // Evolution / Hatch radiant light pillar behind pet
    if (lightBeam) {
      const p = lightBeam.t / lightBeam.duration;
      const alpha = Math.sin(p * Math.PI) * 0.38;
      const bw = Math.round(28 + Math.sin(p * Math.PI) * 30);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = lightBeam.color;
      ctx.fillRect(Math.round(90 - bw / 2), 0, bw, 174);
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(90 - bw / 4), 0, Math.round(bw / 2), 174);
      ctx.restore();
    }

    // Woven papyrus nest for Stage 0 (Egg) and Stage 1 (Chick)
    if (stage <= 1) {
      drawSprite(ctx, 'nest', 48, 142, 3, false);
    }

    // Character base position
    let petX = Math.round(90 - sw / 2);
    let petY =
      stage === 0 ? 114 : stage === 1 ? 108 : stage === 2 ? 92 : 86;

    // Pixel-snapped motion offsets for wobble, shiver, clatter, happy hop
    let offsetX = 0;
    let offsetY = 0;

    if (stage === 0) {
      // Gentle cold shiver if eggWarmth is low
      if ((state.eggWarmth ?? 50) < 40 && !actionAnim) {
        offsetX += Math.round(Math.sin(elapsed * 28) * 1);
      }
    }

    if (actionAnim) {
      const t = actionAnim.t;
      if (actionAnim.type === 'wobble') {
        offsetX += Math.round(Math.sin(t * 28) * 2.5 * (1 - t / actionAnim.duration));
      } else if (actionAnim.type === 'hatch') {
        const intensity = t < 0.6 ? 3.5 : 1.5;
        offsetX += Math.round(Math.sin(t * 48) * intensity);
        offsetY -= Math.round(Math.abs(Math.sin(t * 16)) * 3);
      } else if (actionAnim.type === 'clatter') {
        offsetX += Math.round(Math.sin(t * 50) * 1.5);
      } else if (actionAnim.type === 'happy') {
        offsetY -= Math.round(Math.abs(Math.sin(t * 9)) * 5);
      } else if (actionAnim.type === 'bow') {
        offsetY += Math.round(Math.sin((t / actionAnim.duration) * Math.PI) * 2);
      }
    }

    petX += offsetX;
    petY += offsetY;

    const flip = stage >= 1 ? facingLeft : false;
    drawSprite(ctx, poseKey, petX, petY, petScale, flip);

    // Subtle foreground nest straw overlapping bottom edge of egg so it sits INSIDE the nest
    if (stage === 0) {
      ctx.fillStyle = PALETTE.reedBase;
      ctx.fillRect(66, 163, 48, 3);
      ctx.fillStyle = PALETTE.reedLight;
      ctx.fillRect(72, 164, 12, 2);
      ctx.fillRect(92, 163, 14, 2);
      ctx.fillStyle = PALETTE.reedDark;
      ctx.fillRect(70, 166, 40, 2);
    }

    // Active Hat for Stages 1-3
    const hatId = state.activeHat;
    if (stage >= 1 && hatId && hatId !== 'none') {
      const hatKey = `hat_${hatId}`;
      const hatCanvas = getSpriteCanvas(hatKey);
      const anchor = HAT_ANCHORS[poseKey];
      if (hatCanvas && anchor) {
        const hatScale = 2;
        const hw = hatCanvas.width * hatScale;
        const hh = hatCanvas.height * hatScale;
        const headCol = flip ? sprite.width - anchor.cx : anchor.cx;
        const hatX = Math.round(petX + headCol * petScale - hw / 2);
        const hatY = Math.round(petY + anchor.topY * petScale - hh + 4);
        drawSprite(ctx, hatKey, hatX, hatY, hatScale, flip);
      }
    }
  }

  function drawForegroundAndEffects(pal) {
    // Swaying foreground papyrus reeds framing left & right edges
    const swayL = Math.round(Math.sin(elapsed * 1.5) * 1.4);
    const swayR = Math.round(Math.sin(elapsed * 1.5 + 1.4) * 1.4);
    drawSprite(ctx, 'reed_left', -4 + swayL, 126, 2, false);
    drawSprite(ctx, 'reed_left', 6 + swayL, 148, 2, false);
    drawSprite(ctx, 'reed_right', 160 + swayR, 126, 2, false);
    drawSprite(ctx, 'reed_right', 150 + swayR, 148, 2, false);

    // Floating golden pollen motes during day/dawn/dusk
    if (pal.pollen > 0) {
      ctx.save();
      for (let i = 0; i < pollenMotes.length; i++) {
        const m = pollenMotes[i];
        const shimmer = 0.45 + 0.55 * Math.sin(elapsed * 2.6 + m.phase);
        ctx.globalAlpha = shimmer * pal.pollen * 0.72;
        ctx.fillStyle = m.big ? '#fff4b8' : '#ffd878';
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.big ? 2 : 1, m.big ? 2 : 1);
      }
      ctx.restore();
    }

    // Peaceful drifting dragonflies & butterflies during day/dawn
    if (pal.insects > 0) {
      for (let i = 0; i < insects.length; i++) {
        const ins = insects[i];
        const ang = elapsed * ins.speed + ins.phase;
        const ix = ins.cx + Math.cos(ang) * ins.rx;
        const iy = ins.cy + Math.sin(ang * 2) * ins.ry;
        const flip = Math.sin(ang) > 0;
        const wingRate = ins.kind === 'dragonfly' ? 11 : 5;
        const frame = Math.floor(elapsed * wingRate + i) % 2 === 0 ? '1' : '2';
        drawSprite(ctx, `${ins.kind}_${frame}`, ix, iy, 1, flip);
      }
    }

    // Brighter warm amber fireflies at dusk & night
    if (pal.fireflies > 0) {
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        const pulse = 0.45 + 0.55 * Math.sin(elapsed * 3.2 + f.phase);
        if (pulse * pal.fireflies < 0.22) continue;
        const fy = Math.round(f.y + Math.sin(elapsed * 1.6 + f.phase) * f.ampY);
        const fx = Math.round(f.x);
        ctx.save();
        // Soft warm amber halo around each firefly
        ctx.globalAlpha = Math.min(0.4, pulse * pal.fireflies * 0.36);
        drawPixelEllipse(ctx, fx + 3, fy + 3, 5, 5, '#ffd466');
        ctx.globalAlpha = Math.min(1, pulse * pal.fireflies);
        drawSprite(ctx, 'firefly', fx, fy, 1, false);
        ctx.restore();
      }
    }

    // Sparkling water wash wave (clean effect)
    if (cleanWave) {
      const p = cleanWave.t / cleanWave.duration;
      const wx = Math.round(-26 + p * (WIDTH + 52));
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
      ctx.fillStyle = PALETTE.waterBright;
      ctx.fillRect(wx, 114, 12, 96);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(wx + 4, 114, 4, 96);
      ctx.restore();
    }

    // Tossed lungfish parabolic arc
    if (tossedFish) {
      const p = tossedFish.t / tossedFish.duration;
      const fx = tossedFish.startX + (tossedFish.targetX - tossedFish.startX) * p;
      const linearY = tossedFish.startY + (tossedFish.targetY - tossedFish.startY) * p;
      const arcLift = Math.sin(p * Math.PI) * 66;
      drawSprite(ctx, tossedFish.spriteKey, fx - 12, linearY - arcLift - 8, 2, false);
    }

    // Comic shockwave / celebration rings
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (r.delay > 0) continue;
      const p = r.t / r.duration;
      const radius = Math.round(r.r + (r.maxR - r.r) * p);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(r.x), Math.round(r.y), radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.min(1, p.life / Math.min(0.35, p.maxLife));
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      if (p.kind === 'sprite') {
        drawSprite(ctx, p.spriteKey, p.x, p.y, p.scale, false);
      } else {
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, p.size + 2, p.size + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.restore();
    }

    // Crisp pixel floating texts
    for (let i = 0; i < floatingTexts.length; i++) {
      const ft = floatingTexts[i];
      const alpha = Math.min(1, ft.life / Math.min(0.4, ft.maxLife));
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      drawPixelText(ctx, ft.text, ft.x, ft.y, ft.color);
      ctx.restore();
    }
  }

  function render() {
    const state = readState();
    const themeKey = resolveTimeTheme(state.timeTheme);
    const pal = TIME_PALETTES[themeKey] || TIME_PALETTES.day;

    ctx.imageSmoothingEnabled = false;
    drawSkyAndHorizon(pal);
    drawWaterAndIsland(pal, state);
    drawPetAndNest(state);
    drawForegroundAndEffects(pal);
  }

  function loop(nowMs) {
    if (!running || destroyed) return;
    if (typeof document !== 'undefined' && document.hidden) {
      rafId = null;
      return;
    }

    const dt = lastFrameMs ? Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) / 1000)) : 1 / 60;
    lastFrameMs = nowMs;

    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function handleVisibilityChange() {
    if (destroyed || !running) return;
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (rafId === null) {
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  function start() {
    if (destroyed || running) return;
    running = true;
    lastFrameMs = performance.now();
    render();
    if (typeof document === 'undefined' || !document.hidden) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function stop() {
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function destroy() {
    stop();
    destroyed = true;
    canvas.removeEventListener('pointerdown', handlePointerDown);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    for (let i = 0; i < unsubEvents.length; i++) {
      unsubEvents[i]();
    }
    unsubEvents.length = 0;
  }

  return {
    start,
    stop,
    triggerEffect,
    destroy,
  };
}
