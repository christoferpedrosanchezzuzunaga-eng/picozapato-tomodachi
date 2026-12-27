/**
 * src/renderer.js
 * 16-bit 240x280 animated wetland diorama renderer for "Picozapato".
 * Features ordered 4x4 Bayer-dithered time-of-day skies, African savanna acacia horizon,
 * multi-layer clouds, wave-distorted mirrored water reflections, weathered pier & meadow island,
 * glowing marsh lantern, periodic Shoebill eye-blink, interactive algae cleanup, and rich effects.
 */

import { drawSprite, getSpriteCanvas, PALETTE } from './sprites.js';

const WIDTH = 240;
const HEIGHT = 280;
const WATERLINE_Y = 146;

// Ordered 4x4 Bayer threshold matrix (0..15) for authentic 16-bit SNES/GBA dithering
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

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

const ACCENT_MAP = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U' };

function drawPixelText(ctx, text, centerX, y, color = '#fff7d6', outline = '#231a15') {
  const upper = String(text || '').toUpperCase();
  const s = upper.length <= 16 ? 2 : 1;
  const charW = 6 * s;
  const totalW = upper.length * charW - s;
  let startX = Math.round(centerX - totalW / 2);
  const baseY = Math.round(y);

  if (startX < 6) startX = 6;
  if (startX + totalW > WIDTH - 6) startX = WIDTH - 6 - totalW;

  ctx.fillStyle = outline;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const baseCh = ACCENT_MAP[ch] || ch;
    const glyph = FONT_5X7[baseCh] || FONT_5X7[' '];
    const gx = startX + i * charW;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          ctx.fillRect(gx + c * s - 1, baseY + r * s, s + 2, s);
          ctx.fillRect(gx + c * s, baseY + r * s - 1, s, s + 2);
          ctx.fillRect(gx + c * s, baseY + r * s + s, s, 1); // crisp drop shadow
        }
      }
    }
    if (ACCENT_MAP[ch]) {
      ctx.fillRect(gx + s, baseY - 3 * s, 3 * s, 2 * s);
    }
  }

  ctx.fillStyle = color;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const baseCh = ACCENT_MAP[ch] || ch;
    const glyph = FONT_5X7[baseCh] || FONT_5X7[' '];
    const gx = startX + i * charW;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          ctx.fillRect(gx + c * s, baseY + r * s, s, s);
        }
      }
    }
    if (ACCENT_MAP[ch]) {
      ctx.fillRect(gx + 2 * s, baseY - 2 * s, 2 * s, s);
    }
  }
}

const TIME_PALETTES = {
  dawn: {
    sky: ['#5e4d73', '#966179', '#d48472', '#f0af7a', '#fce3ad'],
    water: ['#7a9496', '#5e8287', '#446873', '#2e4e59'],
    cloudFar: '#f2c9b6',
    cloudNear: '#fff2dc',
    cloudShadow: '#cf948e',
    celestial: 'sun',
    celestialX: 174,
    celestialY: 96,
    celestialColor: '#fff0b3',
    celestialHalo: 'rgba(255, 218, 148, 0.34)',
    mistColor: 'rgba(255, 224, 186, 0.24)',
    stars: 0.25,
    fireflies: 0.2,
    pollen: 0.5,
    insects: 0.6,
    lanternGlow: 0,
    farHill: '#7d6e7a',
    savanna: '#565f66',
    nearShore: '#38544b',
    shimmer: '#f7c59e',
    islandTop: '#6b9c5e',
    islandMid: '#487849',
    islandEdge: '#6e4d32',
    foam: '#edd0c4',
  },
  day: {
    sky: ['#4d96c4', '#72b4d9', '#9fd2e0', '#cde8d8', '#edf2cf'],
    water: ['#54a399', '#408b88', '#307073', '#22565c'],
    cloudFar: '#e0eee4',
    cloudNear: '#fdf8eb',
    cloudShadow: '#cad9c9',
    celestial: 'sun',
    celestialX: 186,
    celestialY: 36,
    celestialColor: '#fff3ad',
    celestialHalo: 'rgba(255, 238, 152, 0.32)',
    mistColor: 'rgba(244, 248, 224, 0.2)',
    stars: 0,
    fireflies: 0,
    pollen: 1,
    insects: 1,
    lanternGlow: 0,
    farHill: '#7ca692',
    savanna: '#5c8c74',
    nearShore: '#3c7051',
    shimmer: '#fae396',
    islandTop: '#71a85c',
    islandMid: '#487f49',
    islandEdge: '#785436',
    foam: '#ddf2e0',
  },
  dusk: {
    sky: ['#3e2e4f', '#783c59', '#b85654', '#e38a52', '#facc75'],
    water: ['#80595f', '#614d61', '#43425c', '#2c314a'],
    cloudFar: '#d98a6c',
    cloudNear: '#fedea0',
    cloudShadow: '#a85a5c',
    celestial: 'sun',
    celestialX: 58,
    celestialY: 102,
    celestialColor: '#ffe085',
    celestialHalo: 'rgba(255, 184, 98, 0.38)',
    mistColor: 'rgba(255, 198, 128, 0.22)',
    stars: 0.4,
    fireflies: 0.85,
    pollen: 0.4,
    insects: 0,
    lanternGlow: 0.65,
    farHill: '#634354',
    savanna: '#453545',
    nearShore: '#2e333b',
    shimmer: '#ffd078',
    islandTop: '#597a49',
    islandMid: '#3a5939',
    islandEdge: '#5c3d2b',
    foam: '#e3b698',
  },
  night: {
    sky: ['#1a203d', '#242d54', '#313d6b', '#415080', '#546491'],
    water: ['#33556e', '#26445c', '#1c344a', '#152738'],
    cloudFar: '#3d4c73',
    cloudNear: '#516187',
    cloudShadow: '#2c3759',
    celestial: 'moon',
    celestialX: 186,
    celestialY: 36,
    celestialColor: '#fff5d1',
    celestialHalo: 'rgba(255, 240, 196, 0.28)',
    mistColor: 'rgba(164, 192, 224, 0.14)',
    stars: 1,
    fireflies: 1,
    pollen: 0,
    insects: 0,
    lanternGlow: 1,
    farHill: '#2d3f5c',
    savanna: '#21334a',
    nearShore: '#192d3b',
    shimmer: '#ede0b9',
    islandTop: '#3c6949',
    islandMid: '#284c38',
    islandEdge: '#453124',
    foam: '#8aaabf',
  },
};

// Exact head crown anchors (in sprite-pixel units before scale=3 & flipX) for all 16-bit sprites
const HAT_ANCHORS = {
  chick_idle_1: { cx: 14.5, topY: 6.2 },
  chick_idle_2: { cx: 14.5, topY: 7.2 },
  chick_happy: { cx: 14.5, topY: 5.2 },
  chick_sleep: { cx: 15, topY: 13.8 },
  chick_wings: { cx: 17.5, topY: 5.2 },
  chick_eat: { cx: 14.5, topY: 6.2 },
  juvenile_idle_1: { cx: 16, topY: 6.2 },
  juvenile_idle_2: { cx: 16, topY: 7.2 },
  juvenile_bow: { cx: 19.5, topY: 12.2 },
  juvenile_clatter: { cx: 16, topY: 6.2 },
  juvenile_sleep: { cx: 18.5, topY: 12.2 },
  juvenile_wings: { cx: 21, topY: 5.2 },
  juvenile_preen: { cx: 16.5, topY: 8.8 },
  juvenile_eat: { cx: 16, topY: 6.2 },
  adult_idle_1: { cx: 17, topY: 6.2 },
  adult_idle_2: { cx: 17, topY: 7.2 },
  adult_bow: { cx: 22.5, topY: 13.2 },
  adult_clatter_1: { cx: 17, topY: 6.2 },
  adult_clatter_2: { cx: 18, topY: 6.2 },
  adult_happy: { cx: 17, topY: 5.2 },
  adult_sleep: { cx: 20.5, topY: 13.5 },
  adult_wings: { cx: 22, topY: 5.2 },
  adult_preen: { cx: 18, topY: 8.8 },
  adult_eat: { cx: 17, topY: 6.2 },
  sovereign_idle_1: { cx: 18, topY: 6.8 },
  sovereign_idle_2: { cx: 18, topY: 7.8 },
  sovereign_bow: { cx: 23.5, topY: 13.8 },
  sovereign_clatter_1: { cx: 18, topY: 6.8 },
  sovereign_clatter_2: { cx: 19, topY: 6.8 },
  sovereign_happy: { cx: 18, topY: 5.8 },
  sovereign_sleep: { cx: 21.5, topY: 14.0 },
  sovereign_wings: { cx: 24, topY: 5.8 },
  sovereign_preen: { cx: 19, topY: 9.0 },
  sovereign_eat: { cx: 18, topY: 6.8 },
};

// Exact eye boxes (in sprite-pixel units) for periodic cute blink on idle poses
const EYE_BLINK_BOXES = {
  chick_idle_1: { x: 15, y: 10, w: 3, h: 3, lid: PALETTE.chickLight },
  chick_idle_2: { x: 15, y: 11, w: 3, h: 3, lid: PALETTE.chickLight },
  juvenile_idle_1: { x: 16, y: 10, w: 4, h: 3, lid: PALETTE.slateMid },
  juvenile_idle_2: { x: 16, y: 11, w: 4, h: 3, lid: PALETTE.slateMid },
  adult_idle_1: { x: 17, y: 10, w: 4, h: 3, lid: PALETTE.slateMid },
  adult_idle_2: { x: 17, y: 11, w: 4, h: 3, lid: PALETTE.slateMid },
  sovereign_idle_1: { x: 18, y: 10, w: 4, h: 3, lid: PALETTE.slateMid },
  sovereign_idle_2: { x: 18, y: 11, w: 4, h: 3, lid: PALETTE.slateMid },
};

const ALGAE_SLOTS = [
  { x: 16, y: 222, phase: 0.2 },
  { x: 178, y: 226, phase: 1.9 },
  { x: 34, y: 249, phase: 3.4 },
  { x: 160, y: 251, phase: 4.8 },
];

const STARS = [
  { x: 18, y: 16, p: 0.1, big: true },
  { x: 46, y: 30, p: 1.4, big: false },
  { x: 72, y: 12, p: 2.3, big: true },
  { x: 104, y: 26, p: 0.8, big: false },
  { x: 134, y: 16, p: 3.1, big: true },
  { x: 158, y: 34, p: 2.0, big: false },
  { x: 218, y: 22, p: 4.2, big: true },
  { x: 30, y: 58, p: 2.9, big: false },
  { x: 88, y: 48, p: 1.1, big: false },
  { x: 146, y: 58, p: 3.8, big: false },
  { x: 210, y: 64, p: 0.5, big: false },
  { x: 58, y: 74, p: 4.6, big: false },
  { x: 122, y: 70, p: 2.2, big: true },
  { x: 172, y: 76, p: 1.7, big: false },
  { x: 226, y: 46, p: 3.5, big: false },
];

// Cached Bayer-dithered sky + water backdrop per time-of-day theme
const backdropCache = new Map();

function buildBayerBackdrop(themeKey) {
  if (typeof document === 'undefined') return null;
  if (backdropCache.has(themeKey)) return backdropCache.get(themeKey);

  const pal = TIME_PALETTES[themeKey] || TIME_PALETTES.day;
  const off = document.createElement('canvas');
  off.width = WIDTH;
  off.height = HEIGHT;
  const octx = off.getContext('2d');
  octx.imageSmoothingEnabled = false;

  // 1) Ordered 4x4 Bayer-dithered Sky (y: 0..WATERLINE_Y)
  const skyStops = pal.sky;
  const skySegments = skyStops.length - 1;
  for (let y = 0; y < WATERLINE_Y; y++) {
    const pos = (y / WATERLINE_Y) * skySegments;
    const idx = Math.min(skySegments - 1, Math.floor(pos));
    const frac = pos - idx;
    const cA = skyStops[idx];
    const cB = skyStops[idx + 1];
    const rowB = BAYER_4X4[y & 3];
    for (let x = 0; x < WIDTH; x++) {
      const thresh = (rowB[x & 3] + 0.5) / 16;
      octx.fillStyle = frac > thresh ? cB : cA;
      octx.fillRect(x, y, 1, 1);
    }
  }

  // 2) Ordered 4x4 Bayer-dithered Water plane (y: WATERLINE_Y..HEIGHT)
  const waterStops = pal.water;
  const waterSegments = waterStops.length - 1;
  const waterH = HEIGHT - WATERLINE_Y;
  for (let y = WATERLINE_Y; y < HEIGHT; y++) {
    const pos = ((y - WATERLINE_Y) / waterH) * waterSegments;
    const idx = Math.min(waterSegments - 1, Math.floor(pos));
    const frac = pos - idx;
    const cA = waterStops[idx];
    const cB = waterStops[idx + 1];
    const rowB = BAYER_4X4[y & 3];
    for (let x = 0; x < WIDTH; x++) {
      const thresh = (rowB[x & 3] + 0.5) / 16;
      octx.fillStyle = frac > thresh ? cB : cA;
      octx.fillRect(x, y, 1, 1);
    }
  }

  backdropCache.set(themeKey, off);
  return off;
}

function resolveTimeTheme(mode) {
  if (mode && mode !== 'auto' && TIME_PALETTES[mode]) return mode;
  const h = new Date().getHours();
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

function drawPixelEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const ry2 = ry * ry || 1;
  for (let dy = -ry; dy <= ry; dy++) {
    const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / ry2)));
    ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
  }
}

function drawAcaciaTree(ctx, x, baseY, scale, color) {
  ctx.fillStyle = color;
  const s = scale;
  // Slightly curved slender trunk + forked upper branches
  ctx.fillRect(x, baseY - Math.round(14 * s), Math.max(2, Math.round(2 * s)), Math.round(14 * s));
  ctx.fillRect(x - Math.round(5 * s), baseY - Math.round(15 * s), Math.round(6 * s), Math.max(1, Math.round(2 * s)));
  ctx.fillRect(x + Math.round(1 * s), baseY - Math.round(15 * s), Math.round(6 * s), Math.max(1, Math.round(2 * s)));
  // Iconic flat-topped African acacia umbrella canopy
  ctx.fillRect(x - Math.round(13 * s), baseY - Math.round(19 * s), Math.round(28 * s), Math.round(4 * s));
  ctx.fillRect(x - Math.round(9 * s), baseY - Math.round(21 * s), Math.round(20 * s), Math.round(3 * s));
  ctx.fillRect(x - Math.round(15 * s), baseY - Math.round(17 * s), Math.round(11 * s), Math.round(2 * s));
  ctx.fillRect(x + Math.round(6 * s), baseY - Math.round(17 * s), Math.round(11 * s), Math.round(2 * s));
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

  // 2-layer parallax clouds (far slower, near puffier)
  const farClouds = [
    { x: 16, y: 42, w: 38, speed: 1.1 },
    { x: 122, y: 50, w: 46, speed: 0.9 },
    { x: 204, y: 38, w: 34, speed: 1.3 },
  ];
  const nearClouds = [
    { x: 34, y: 22, w: 44, speed: 2.3 },
    { x: 146, y: 32, w: 36, speed: 1.9 },
  ];

  // Ambient fireflies, golden pollen motes, daytime insects & distant splash ring
  const fireflies = Array.from({ length: 13 }, (_, i) => ({
    x: 16 + ((i * 27) % 208),
    y: 96 + ((i * 23) % 122),
    phase: i * 0.8,
    speedX: (i % 2 === 0 ? 1 : -1) * (4.5 + (i % 3) * 2.2),
    ampY: 6 + (i % 4) * 2.5,
  }));

  const pollenMotes = Array.from({ length: 16 }, (_, i) => ({
    x: (i * 23 + 9) % WIDTH,
    y: 44 + ((i * 29) % 180),
    speedX: 3.8 + (i % 4) * 1.5,
    speedY: -2.4 - (i % 3) * 1.1,
    phase: i * 0.65,
    big: i % 3 === 0,
  }));

  const insects = [
    { kind: 'dragonfly', cx: 68, cy: 96, rx: 42, ry: 14, speed: 0.65, phase: 0.4 },
    { kind: 'butterfly', cx: 182, cy: 108, rx: 30, ry: 15, speed: 0.52, phase: 2.6 },
  ];

  let waterSplash = null; // { x, y, t, duration }
  let nextSplashAt = 3.2;

  // Interactive & living autonomous pet state machine
  let facingLeft = false;
  let petOffsetX = 0; // Strolls smoothly across [-18, +18] on mossy island (Stages 1-4)
  let autoBehavior = null; // { kind: 'walk'|'wings'|'preen'|'look'|'spontaneous_bow'|'drowsy', t, duration, targetX, droppedFeather }
  let nextBehaviorAt = 4.2;
  let nextEggSparkleAt = 2.0;
  let nextZzzAt = 0;
  let nextBlinkAt = 3.8;
  let blinkUntil = 0;
  let tapToggle = false;
  let lastEffectStamp = {};

  let actionAnim = null;
  const particles = [];
  const rings = [];
  const windStreaks = [];
  const floatingTexts = [];
  let tossedFish = null;
  let cleanWave = null;
  let lightBeam = null;
  let warmAura = null;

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

  function spawnPixelParticle(color, x, y, vx, vy, life, size = 2, gravity = 80) {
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

  function spawnFloatingText(text, x, y, color = '#fff5cc', duration = 1.4) {
    // Prevent rapid-tap floating labels from ever colliding:
    // keep at most 1 prior banner on screen and guarantee >= 22px vertical separation (2x font is ~17px tall)
    while (floatingTexts.length >= 2) {
      floatingTexts.shift();
    }
    if (floatingTexts.length === 1) {
      const prev = floatingTexts[0];
      if (Math.abs(prev.y - y) < 22) {
        prev.y = Math.min(prev.y, y - 22);
      }
      if (prev.y < 18) {
        floatingTexts.shift();
      }
    }
    floatingTexts.push({
      text,
      x,
      y,
      vy: -20,
      life: duration,
      maxLife: duration,
      color,
    });
  }

  function getPetCenter(stage) {
    const cx = Math.round(120 + (stage >= 1 ? petOffsetX : 0));
    if (stage === 0) return { x: 120, y: 184 };
    if (stage === 1) return { x: cx, y: 176 };
    if (stage === 2) return { x: cx, y: 168 };
    if (stage === 3) return { x: cx, y: 164 };
    return { x: cx, y: 160 };
  }

  function spawnDriftingFeathers(cx, cy, count = 2) {
    for (let i = 0; i < count; i++) {
      particles.push({
        kind: 'feather',
        spriteKey: 'feather',
        x: cx + (Math.random() - 0.5) * 38,
        y: cy + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 14,
        vy: 8 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        life: 1.55 + Math.random() * 0.5,
        maxLife: 2.0,
        scale: 1,
        gravity: 0,
      });
    }
  }

  function triggerEffect(type, payload = {}) {
    const now = performance.now();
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
        warmAura = { t: 0, duration: 1.35 };
        actionAnim = { type: 'wobble', t: 0, duration: 0.8 };
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * Math.PI * 2;
          spawnSpriteParticle(
            'sparkle',
            center.x + Math.cos(angle) * 26 - 5,
            center.y + Math.sin(angle) * 18,
            Math.cos(angle) * 10,
            -22 - Math.random() * 20,
            0.9 + Math.random() * 0.45,
            1,
            -5
          );
        }
        for (let i = 0; i < 8; i++) {
          spawnPixelParticle(
            i % 2 === 0 ? '#ffe882' : '#ffab52',
            center.x + (Math.random() - 0.5) * 34,
            center.y + 12,
            (Math.random() - 0.5) * 14,
            -28 - Math.random() * 20,
            0.85,
            2,
            -6
          );
        }
        spawnFloatingText(payload.text || '¡CALORCITO!', 120, 118, '#ffe07a');
        break;
      }

      case 'feed': {
        facingLeft = false;
        autoBehavior = null;
        const fishKey = payload.golden ? 'fish_golden' : 'fish_lung';
        tossedFish = {
          spriteKey: fishKey,
          t: 0,
          duration: 0.48,
          startX: 24,
          startY: 254,
          targetX: center.x + (stage === 1 ? 22 : stage === 2 ? 30 : stage === 3 ? 38 : 42),
          targetY: stage === 1 ? 166 : stage === 2 ? 152 : stage === 3 ? 144 : 140,
        };
        actionAnim = { type: 'feed', t: 0, duration: 1.25 };
        break;
      }

      case 'bow': {
        facingLeft = false;
        autoBehavior = null;
        actionAnim = { type: stage === 0 ? 'wobble' : 'bow', t: 0, duration: 1.2 };
        for (let i = 0; i < 5; i++) {
          spawnSpriteParticle(
            'heart',
            center.x - 28 + i * 14,
            center.y - 36 - (i % 2) * 10,
            (Math.random() - 0.5) * 14,
            -26 - i * 5,
            1.05 + i * 0.12,
            1,
            0
          );
        }
        for (let i = 0; i < 4; i++) {
          spawnSpriteParticle(
            'sparkle',
            center.x - 24 + i * 16,
            center.y - 24,
            (Math.random() - 0.5) * 20,
            -18 - i * 4,
            0.85,
            1,
            0
          );
        }
        spawnFloatingText(
          payload.text || (stage === 0 ? '¡HOLA HUEVO!' : '¡REVERENCIA!'),
          120,
          84,
          '#ffb8c8'
        );
        break;
      }

      case 'clatter': {
        facingLeft = false;
        autoBehavior = null;
        actionAnim = { type: 'clatter', t: 0, duration: 1.0 };
        const beakX = center.x + (stage === 1 ? 32 : stage === 2 ? 44 : stage === 3 ? 56 : 62);
        const beakY = stage === 1 ? 164 : stage === 2 ? 148 : stage === 3 ? 144 : 140;
        for (let i = 0; i < 4; i++) {
          rings.push({
            x: beakX,
            y: beakY,
            r: 5,
            maxR: 38 + i * 11,
            delay: i * 0.13,
            t: 0,
            duration: 0.56,
            color: i % 2 === 0 ? '#ffe882' : '#fffaf0',
          });
        }
        for (let i = 0; i < 4; i++) {
          spawnSpriteParticle(
            'note',
            beakX - 6,
            beakY - 10,
            16 + i * 10,
            -24 - i * 7,
            0.95,
            1,
            0
          );
        }
        for (let i = 0; i < 8; i++) {
          spawnPixelParticle(
            i % 2 === 0 ? '#ffe882' : '#fffaf0',
            beakX,
            beakY,
            18 + Math.random() * 44,
            (Math.random() - 0.5) * 52,
            0.45,
            2,
            30
          );
        }
        spawnFloatingText(payload.text || '¡CLAC-CLAC!', 122, 80, '#ffe882');
        break;
      }

      case 'wings': {
        autoBehavior = null;
        actionAnim = { type: stage === 0 ? 'wobble' : 'wings', t: 0, duration: 1.25 };
        // Expanding wind gusts around outstretched wingspan
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 === 0 ? -1 : 1;
          windStreaks.push({
            x: center.x + dir * (24 + Math.random() * 14),
            y: center.y - 16 + (i * 8),
            vx: dir * (38 + Math.random() * 24),
            len: 10 + (i % 3) * 5,
            t: 0,
            duration: 0.65,
            color: stage >= 4 ? '#eef5fa' : '#d8f0ee',
          });
        }
        spawnDriftingFeathers(center.x, center.y - 12, stage >= 4 ? 4 : 3);
        for (let i = 0; i < 5; i++) {
          spawnSpriteParticle(
            'sparkle',
            center.x - 36 + i * 18,
            center.y - 32 - (i % 2) * 8,
            (Math.random() - 0.5) * 18,
            -18 - Math.random() * 14,
            0.85,
            1,
            0
          );
        }
        spawnFloatingText(
          payload.text || (stage >= 4 ? '¡ENVERGADURA!' : '¡ALAS AL VIENTO!'),
          120,
          78,
          stage >= 4 ? '#ffe882' : '#d6f2f0'
        );
        break;
      }

      case 'preen': {
        autoBehavior = null;
        actionAnim = { type: stage === 0 ? 'wobble' : 'preen', t: 0, duration: 1.25 };
        spawnDriftingFeathers(center.x - 8, center.y - 10, 3);
        for (let i = 0; i < 5; i++) {
          spawnSpriteParticle(
            'sparkle',
            center.x - 22 + i * 11,
            center.y - 24 + (i % 2) * 10,
            (Math.random() - 0.5) * 14,
            -16 - Math.random() * 12,
            0.9,
            1,
            0
          );
        }
        spawnFloatingText(payload.text || '¡ACICALADO!', 120, 84, '#e3ecf0');
        break;
      }

      case 'clean': {
        cleanWave = { t: 0, duration: 0.9 };
        for (let i = 0; i < 18; i++) {
          spawnSpriteParticle(
            'sparkle',
            20 + Math.random() * 200,
            186 + Math.random() * 72,
            (Math.random() - 0.5) * 22,
            -22 - Math.random() * 24,
            0.75 + Math.random() * 0.45,
            1,
            0
          );
        }
        for (let i = 0; i < 10; i++) {
          spawnPixelParticle(
            i % 2 === 0 ? PALETTE.waterBright : PALETTE.white,
            24 + Math.random() * 192,
            210 + Math.random() * 48,
            (Math.random() - 0.5) * 24,
            -28 - Math.random() * 22,
            0.65,
            2,
            40
          );
        }
        spawnFloatingText(payload.text || '¡LIMPIO!', 120, 94, '#a8e6e8');
        break;
      }

      case 'hatch': {
        actionAnim = { type: 'hatch', t: 0, duration: 1.5 };
        lightBeam = { t: 0, duration: 1.5, color: '#ffe882' };
        rings.push({
          x: 120,
          y: 184,
          r: 8,
          maxR: 84,
          delay: 0.22,
          t: 0,
          duration: 0.8,
          color: '#ffe882',
        });
        const shardColors = [PALETTE.eggLight, PALETTE.eggBase, PALETTE.eggShadow, PALETTE.white];
        for (let i = 0; i < 24; i++) {
          const ang = -Math.PI + Math.random() * Math.PI * 2;
          const spd = 34 + Math.random() * 68;
          spawnPixelParticle(
            shardColors[i % shardColors.length],
            120 + (Math.random() - 0.5) * 20,
            182 + (Math.random() - 0.5) * 18,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 45,
            0.9 + Math.random() * 0.55,
            i % 3 === 0 ? 4 : 3,
            135
          );
        }
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          spawnSpriteParticle(
            'sparkle',
            120 - 5,
            180 - 5,
            Math.cos(ang) * 54,
            Math.sin(ang) * 44 - 16,
            1.15,
            1,
            12
          );
        }
        spawnFloatingText('¡ECLOSIÓN!', 120, 74, '#ffe882', 1.85);
        break;
      }

      case 'evolve': {
        actionAnim = { type: 'happy', t: 0, duration: 1.6 };
        lightBeam = { t: 0, duration: 1.6, color: '#a8f0ff' };
        for (let i = 0; i < 3; i++) {
          rings.push({
            x: 120,
            y: 168,
            r: 10,
            maxR: 84 + i * 16,
            delay: i * 0.18,
            t: 0,
            duration: 0.85,
            color: i % 2 === 0 ? '#ffe882' : '#a8e6e8',
          });
        }
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          spawnSpriteParticle(
            'sparkle',
            120 - 5,
            164 - 5,
            Math.cos(ang) * 60,
            Math.sin(ang) * 48 - 14,
            1.25,
            1,
            6
          );
        }
        const confetti = ['#ffe882', '#f79ead', '#a8e6e8', '#9cd173', '#fffaf0'];
        for (let i = 0; i < 16; i++) {
          spawnPixelParticle(
            confetti[i % confetti.length],
            120 + (Math.random() - 0.5) * 40,
            120 + Math.random() * 40,
            (Math.random() - 0.5) * 70,
            -45 - Math.random() * 40,
            1.2,
            3,
            90
          );
        }
        spawnFloatingText(payload.text || '¡EVOLUCIÓN!', 120, 70, '#ffe882', 1.85);
        break;
      }

      case 'floating_text': {
        spawnFloatingText(
          payload.text || '',
          payload.x ?? 120,
          payload.y ?? 92,
          payload.color || '#fff5cc',
          payload.duration || 1.4
        );
        break;
      }

      default:
        break;
    }
  }

  const unsubEvents = [];
  if (store && typeof store.on === 'function') {
    const u1 = store.on('hatch', () => triggerEffect('hatch'));
    const u2 = store.on('evolve', () => triggerEffect('evolve'));
    if (typeof u1 === 'function') unsubEvents.push(u1);
    if (typeof u2 === 'function') unsubEvents.push(u2);
  }

  function clientToCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: -1, y: -1 };
    return {
      x: ((ev.clientX - rect.left) / rect.width) * WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * HEIGHT,
    };
  }

  function handlePointerDown(ev) {
    if (destroyed) return;
    const pt = clientToCanvas(ev);
    const state = readState();

    // 1) Interactive algae cleanup spots (22x13 drawn at scale 2 => 44x26 + touch padding)
    const algaeCount = getAlgaeCount(state);
    for (let i = 0; i < algaeCount; i++) {
      const slot = ALGAE_SLOTS[i];
      const bobY = Math.round(Math.sin(elapsed * 2 + slot.phase) * 2);
      const ax = slot.x;
      const ay = slot.y + bobY;
      if (pt.x >= ax - 8 && pt.x <= ax + 52 && pt.y >= ay - 8 && pt.y <= ay + 34) {
        for (let k = 0; k < 8; k++) {
          spawnSpriteParticle(
            'sparkle',
            ax + 18 + (Math.random() - 0.5) * 22,
            ay + 8 + (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 32,
            -22 - Math.random() * 22,
            0.75,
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

    // 2) Generous thumb-friendly pet / egg tap region
    if (pt.x >= 52 && pt.x <= 188 && pt.y >= 92 && pt.y <= 242) {
      const stage = state.stage ?? 0;
      const beforeStamp = { ...lastEffectStamp };

      if (callbacks && typeof callbacks.onTapPet === 'function') {
        callbacks.onTapPet();
      } else if (audio && typeof audio.playTap === 'function') {
        audio.playTap();
      }

      const triggeredByCallback =
        lastEffectStamp.warm !== beforeStamp.warm ||
        lastEffectStamp.bow !== beforeStamp.bow ||
        lastEffectStamp.clatter !== beforeStamp.clatter ||
        lastEffectStamp.wings !== beforeStamp.wings ||
        lastEffectStamp.preen !== beforeStamp.preen ||
        lastEffectStamp.hatch !== beforeStamp.hatch;

      if (!triggeredByCallback) {
        if (stage === 0) {
          actionAnim = { type: 'wobble', t: 0, duration: 0.7 };
          spawnSpriteParticle('heart', 114, 138, 0, -24, 0.95, 1, 0);
          spawnSpriteParticle('sparkle', 96, 152, -14, -20, 0.8, 1, 0);
          spawnSpriteParticle('sparkle', 136, 152, 14, -20, 0.8, 1, 0);
        } else if (state.sleeping) {
          actionAnim = { type: 'wobble', t: 0, duration: 0.5 };
          spawnSpriteParticle('heart', 114, 136, 0, -20, 0.95, 1, 0);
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

    // Parallax clouds
    for (let i = 0; i < farClouds.length; i++) {
      const c = farClouds[i];
      c.x += c.speed * dt;
      if (c.x > WIDTH + 16) c.x = -c.w - 10;
    }
    for (let i = 0; i < nearClouds.length; i++) {
      const c = nearClouds[i];
      c.x += c.speed * dt;
      if (c.x > WIDTH + 18) c.x = -c.w - 12;
    }

    // Fireflies
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      f.x += f.speedX * dt;
      if (f.x < 8) {
        f.x = 8;
        f.speedX = Math.abs(f.speedX);
      } else if (f.x > WIDTH - 14) {
        f.x = WIDTH - 14;
        f.speedX = -Math.abs(f.speedX);
      }
    }

    // Golden pollen motes
    for (let i = 0; i < pollenMotes.length; i++) {
      const m = pollenMotes[i];
      m.x += m.speedX * dt;
      m.y += m.speedY * dt;
      if (m.x > WIDTH + 6) m.x = -4;
      if (m.y < 30) {
        m.y = 228;
        m.x = (m.x + 49) % WIDTH;
      }
    }

    // Occasional distant water splash ring
    if (waterSplash) {
      waterSplash.t += dt;
      if (waterSplash.t >= waterSplash.duration) waterSplash = null;
    } else if (elapsed >= nextSplashAt) {
      nextSplashAt = elapsed + 3.8 + Math.random() * 3.2;
      const leftSide = Math.random() < 0.5;
      waterSplash = {
        x: leftSide ? 24 + Math.random() * 44 : 176 + Math.random() * 40,
        y: 162 + Math.random() * 24,
        t: 0,
        duration: 1.05,
      };
    }

    // Progressive Egg Life (Stage 0): gentle golden crack sparkles as progress nears hatch
    if (state.stage === 0) {
      petOffsetX = 0;
      autoBehavior = null;
      const prog = state.stageProgress ?? 0;
      if (prog >= 35 && elapsed >= nextEggSparkleAt) {
        nextEggSparkleAt = elapsed + (prog >= 70 ? 1.15 : 2.2);
        spawnSpriteParticle(
          'sparkle',
          115 + (Math.random() - 0.5) * 28,
          176 + (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 14,
          -16 - Math.random() * 14,
          0.75,
          1,
          0
        );
      }
    }

    // Autonomous Living Pet State Machine (Stages 1-4 when awake & no manual actionAnim)
    if (state.stage >= 1 && !state.sleeping && !actionAnim) {
      if (elapsed >= nextBlinkAt) {
        blinkUntil = elapsed + 0.14;
        nextBlinkAt = elapsed + 3.4 + Math.random() * 2.6;
      }

      if (autoBehavior) {
        autoBehavior.t += dt;
        if (autoBehavior.kind === 'walk') {
          const diff = autoBehavior.targetX - petOffsetX;
          const step = 12 * dt;
          if (Math.abs(diff) <= step) {
            petOffsetX = autoBehavior.targetX;
            autoBehavior = null;
            nextBehaviorAt = elapsed + 4.0 + Math.random() * 3.0;
          } else {
            petOffsetX += Math.sign(diff) * step;
            facingLeft = diff < 0;
          }
        } else {
          if (autoBehavior.kind === 'preen' && !autoBehavior.droppedFeather && autoBehavior.t > 0.45) {
            autoBehavior.droppedFeather = true;
            const c = getPetCenter(state.stage);
            spawnDriftingFeathers(c.x, c.y - 10, 2);
          }
          if (autoBehavior.kind === 'spontaneous_bow' && !autoBehavior.droppedHeart && autoBehavior.t > 0.25) {
            autoBehavior.droppedHeart = true;
            const c = getPetCenter(state.stage);
            spawnSpriteParticle('heart', c.x - 4, c.y - 38, (Math.random() - 0.5) * 10, -22, 0.95, 1, 0);
          }
          if (autoBehavior.t >= autoBehavior.duration) {
            if (autoBehavior.kind === 'look') facingLeft = !facingLeft;
            autoBehavior = null;
            nextBehaviorAt = elapsed + 4.0 + Math.random() * 3.0;
          }
        }
      } else if (elapsed >= nextBehaviorAt) {
        const energy = state.stats?.energy ?? 80;
        const roll = Math.random();
        if (energy < 35 && roll < 0.48) {
          autoBehavior = { kind: 'drowsy', t: 0, duration: 1.5 };
        } else if (roll < 0.34) {
          // Gentle stroll across the mossy island (Stage 1 stays closer to nest center)
          const maxRange = state.stage === 1 ? 8 : 18;
          let targetX = Math.round((Math.random() * 2 - 1) * maxRange);
          if (Math.abs(targetX - petOffsetX) < 6) {
            targetX = petOffsetX > 0 ? -maxRange + 2 : maxRange - 2;
          }
          autoBehavior = { kind: 'walk', t: 0, duration: 3.0, targetX };
        } else if (roll < 0.54) {
          autoBehavior = { kind: 'wings', t: 0, duration: 1.15 };
        } else if (roll < 0.74) {
          autoBehavior = { kind: 'preen', t: 0, duration: 1.35, droppedFeather: false };
        } else if (roll < 0.88) {
          facingLeft = !facingLeft;
          autoBehavior = { kind: 'look', t: 0, duration: 1.2 };
        } else {
          autoBehavior = { kind: 'spontaneous_bow', t: 0, duration: 1.05, droppedHeart: false };
        }
      }
    } else if (state.sleeping) {
      autoBehavior = null;
      // Drift smoothly toward island center while resting
      if (Math.abs(petOffsetX) > 0.5) {
        petOffsetX *= Math.max(0, 1 - dt * 2.5);
      }
    }

    // Sleeping Zzz spawner
    if (state.sleeping && state.stage >= 1 && elapsed >= nextZzzAt) {
      nextZzzAt = elapsed + 1.15;
      spawnSpriteParticle(
        'zzz',
        134 + (Math.random() - 0.5) * 14,
        state.stage === 1 ? 144 : 124,
        8 + Math.random() * 5,
        -20,
        1.75,
        1,
        0
      );
    }

    if (actionAnim) {
      actionAnim.t += dt;
      if (actionAnim.t >= actionAnim.duration) actionAnim = null;
    }

    // Tossed lungfish parabolic arc
    if (tossedFish) {
      tossedFish.t += dt;
      if (tossedFish.t >= tossedFish.duration) {
        const tx = tossedFish.targetX;
        const ty = tossedFish.targetY;
        const isGolden = tossedFish.spriteKey === 'fish_golden';
        tossedFish = null;
        const crumbColors = isGolden
          ? [PALETTE.amberBright, PALETTE.amber, PALETTE.white]
          : [PALETTE.waterBase, PALETTE.marshLight, PALETTE.beakLight];
        for (let i = 0; i < 14; i++) {
          spawnPixelParticle(
            crumbColors[i % crumbColors.length],
            tx,
            ty,
            (Math.random() - 0.5) * 62,
            -32 - Math.random() * 36,
            0.6 + Math.random() * 0.25,
            3,
            145
          );
        }
        for (let i = 0; i < 4; i++) {
          spawnSpriteParticle(
            'heart',
            100 + i * 14,
            118 - i * 5,
            (Math.random() - 0.5) * 14,
            -26 - i * 4,
            1.0,
            1,
            0
          );
        }
        spawnFloatingText(isGolden ? '¡DELICIOSO!' : '¡ÑAM!', 120, 88, '#ffe882');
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

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      if (r.delay > 0) {
        r.delay -= dt;
        continue;
      }
      r.t += dt;
      if (r.t >= r.duration) rings.splice(i, 1);
    }

    for (let i = windStreaks.length - 1; i >= 0; i--) {
      const ws = windStreaks[i];
      ws.t += dt;
      ws.x += ws.vx * dt;
      if (ws.t >= ws.duration) windStreaks.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'feather') {
        // Gentle swaying leaf/feather drift down through marsh breeze
        p.x += (p.vx + Math.sin(elapsed * 4.5 + p.phase) * 16) * dt;
        p.y += p.vy * dt;
      } else {
        p.vy += (p.gravity || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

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

  function drawSkyAndSavannaHorizon(themeKey, pal) {
    const backdrop = buildBayerBackdrop(themeKey);
    if (backdrop) {
      ctx.drawImage(backdrop, 0, 0);
    } else {
      ctx.fillStyle = pal.sky[1];
      ctx.fillRect(0, 0, WIDTH, WATERLINE_Y);
      ctx.fillStyle = pal.water[1];
      ctx.fillRect(0, WATERLINE_Y, WIDTH, HEIGHT - WATERLINE_Y);
    }

    // 2-size twinkling pixel stars at night / twilight
    if (pal.stars > 0) {
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        const twinkle = 0.4 + 0.6 * Math.sin(elapsed * 2.5 + s.p);
        if (twinkle * pal.stars < 0.24) continue;
        ctx.fillStyle = twinkle > 0.85 ? '#fffaf0' : '#d6e7ff';
        ctx.fillRect(s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1);
        if (s.big && twinkle > 0.88 && pal.stars > 0.5) {
          ctx.fillStyle = '#fff5d1';
          ctx.fillRect(s.x - 1, s.y, 4, 1);
          ctx.fillRect(s.x, s.y - 1, 1, 4);
        }
      }
    }

    // Celestial body (Sun or Glowing Creamy Crescent Moon)
    const cx = pal.celestialX;
    const cy = pal.celestialY;
    drawPixelEllipse(ctx, cx, cy, 24, 24, pal.celestialHalo);
    drawPixelEllipse(ctx, cx, cy, 16, 16, pal.celestialHalo);

    if (pal.celestial === 'sun') {
      drawPixelEllipse(ctx, cx, cy, 13, 13, pal.celestialColor);
      drawPixelEllipse(ctx, cx - 2, cy - 2, 7, 7, '#fffaf0');
    } else {
      // True pixel crescent moon (lets halo & sky glow cleanly through the hollow side!)
      ctx.fillStyle = pal.celestialColor;
      for (let dy = -12; dy <= 12; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          if (dx * dx + dy * dy <= 144) {
            const sx = dx - 5;
            const sy = dy + 3;
            if (sx * sx + sy * sy > 94) {
              ctx.fillRect(cx + dx, cy + dy, 1, 1);
            }
          }
        }
      }
      // Subtle warm lunar crater pixels
      ctx.fillStyle = '#e5d4a6';
      ctx.fillRect(cx - 7, cy + 1, 2, 2);
      ctx.fillRect(cx - 3, cy + 6, 2, 1);
    }

    // Far parallax cloud layer
    for (let i = 0; i < farClouds.length; i++) {
      const c = farClouds[i];
      const rx = Math.round(c.x);
      const ry = Math.round(c.y);
      ctx.fillStyle = pal.cloudFar;
      ctx.fillRect(rx + 4, ry, c.w - 8, 4);
      ctx.fillRect(rx, ry + 3, c.w, 4);
      ctx.fillRect(rx + 10, ry - 2, Math.max(10, c.w - 20), 3);
    }

    // Near cumulus cloud layer (with warm sunlit rim & shaded belly)
    for (let i = 0; i < nearClouds.length; i++) {
      const c = nearClouds[i];
      const rx = Math.round(c.x);
      const ry = Math.round(c.y);
      ctx.fillStyle = pal.cloudShadow;
      ctx.fillRect(rx + 2, ry + 6, c.w - 4, 4);
      ctx.fillStyle = pal.cloudNear;
      ctx.fillRect(rx, ry + 3, c.w, 5);
      ctx.fillRect(rx + 5, ry, c.w - 12, 5);
      ctx.fillRect(rx + 11, ry - 3, Math.max(12, c.w - 24), 4);
    }

    // Distant rolling African savanna hills
    ctx.fillStyle = pal.farHill;
    for (let x = 0; x < WIDTH; x += 6) {
      const h = 11 + Math.round(Math.sin(x * 0.042) * 6 + Math.cos(x * 0.11) * 3);
      ctx.fillRect(x, WATERLINE_Y - h, 7, h);
    }

    // Savanna treeline + iconic flat-topped African Acacia tree silhouettes!
    ctx.fillStyle = pal.savanna;
    for (let x = 0; x < WIDTH; x += 5) {
      const h = 7 + Math.round(Math.sin(x * 0.08 + 1.4) * 3);
      ctx.fillRect(x, WATERLINE_Y - h, 6, h);
    }
    drawAcaciaTree(ctx, 32, WATERLINE_Y - 5, 1.15, pal.savanna);
    drawAcaciaTree(ctx, 198, WATERLINE_Y - 4, 1.0, pal.savanna);
    drawAcaciaTree(ctx, 84, WATERLINE_Y - 6, 0.72, pal.farHill);

    // Warm horizon mist veil drifting slowly over the far wetland
    const mistShift = Math.round(Math.sin(elapsed * 0.45) * 14);
    ctx.fillStyle = pal.mistColor;
    ctx.fillRect(0, WATERLINE_Y - 12, WIDTH, 12);
    ctx.fillRect((mistShift + WIDTH) % WIDTH - 40, WATERLINE_Y - 17, 130, 6);
    ctx.fillRect((mistShift + 110) % WIDTH - 30, WATERLINE_Y - 15, 110, 5);

    // Closer marsh shoreline + midground swaying papyrus silhouettes
    ctx.fillStyle = pal.nearShore;
    for (let x = 0; x < WIDTH; x += 4) {
      const h = 5 + Math.round(Math.sin(x * 0.13 + 0.8) * 3 + (x % 16 === 0 ? 4 : 0));
      ctx.fillRect(x, WATERLINE_Y - h + 1, 5, h);
      if (x % 20 === 0) {
        const sway = Math.round(Math.sin(elapsed * 1.4 + x * 0.1) * 1);
        ctx.fillRect(x + 1 + sway, WATERLINE_Y - h - 7, 1, 8);
        ctx.fillRect(x - 1 + sway, WATERLINE_Y - h - 8, 5, 2);
      }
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
      if (prog >= 70) return 'egg_crack_2';
      if (prog >= 35) return 'egg_crack_1';
      return breathFrame === 0 ? 'egg_idle_1' : 'egg_idle_2';
    }

    if (stage === 1) {
      if (actionAnim) {
        if (actionAnim.type === 'wings') return 'chick_wings';
        if (actionAnim.type === 'preen') return 'chick_happy';
        if (actionAnim.type === 'bow' || actionAnim.type === 'happy' || actionAnim.type === 'clatter') {
          return 'chick_happy';
        }
        if (actionAnim.type === 'feed') {
          if (actionAnim.t > 0.24 && actionAnim.t < 0.56) return 'chick_eat';
          if (actionAnim.t >= 0.56) return 'chick_happy';
        }
      }
      if (sleeping) return 'chick_sleep';
      if (autoBehavior) {
        if (autoBehavior.kind === 'wings') return 'chick_wings';
        if (autoBehavior.kind === 'spontaneous_bow' || autoBehavior.kind === 'preen') return 'chick_happy';
        if (autoBehavior.kind === 'drowsy') return 'chick_sleep';
      }
      return breathFrame === 0 ? 'chick_idle_1' : 'chick_idle_2';
    }

    if (stage === 2) {
      if (actionAnim) {
        if (actionAnim.type === 'wings') return 'juvenile_wings';
        if (actionAnim.type === 'preen') return 'juvenile_preen';
        if (actionAnim.type === 'bow' || actionAnim.type === 'happy') return 'juvenile_bow';
        if (actionAnim.type === 'clatter') {
          return Math.floor(actionAnim.t * 16) % 2 === 0 ? 'juvenile_clatter' : 'juvenile_idle_1';
        }
        if (actionAnim.type === 'feed') {
          if (actionAnim.t > 0.24 && actionAnim.t < 0.56) return 'juvenile_eat';
          if (actionAnim.t >= 0.56) return 'juvenile_bow';
        }
      }
      if (sleeping) return 'juvenile_sleep';
      if (autoBehavior) {
        if (autoBehavior.kind === 'wings') return 'juvenile_wings';
        if (autoBehavior.kind === 'preen') return 'juvenile_preen';
        if (autoBehavior.kind === 'spontaneous_bow') return 'juvenile_bow';
        if (autoBehavior.kind === 'drowsy') return 'juvenile_sleep';
      }
      return breathFrame === 0 ? 'juvenile_idle_1' : 'juvenile_idle_2';
    }

    const prefix = stage >= 4 ? 'sovereign' : 'adult';
    if (actionAnim) {
      if (actionAnim.type === 'wings') return `${prefix}_wings`;
      if (actionAnim.type === 'preen') return `${prefix}_preen`;
      if (actionAnim.type === 'bow') return `${prefix}_bow`;
      if (actionAnim.type === 'clatter') {
        return Math.floor(actionAnim.t * 16) % 2 === 0
          ? `${prefix}_clatter_1`
          : `${prefix}_clatter_2`;
      }
      if (actionAnim.type === 'feed') {
        if (actionAnim.t > 0.24 && actionAnim.t < 0.56) return `${prefix}_eat`;
        if (actionAnim.t >= 0.56) return `${prefix}_happy`;
      }
      if (actionAnim.type === 'happy') return `${prefix}_happy`;
    }
    if (sleeping) return `${prefix}_sleep`;
    if (autoBehavior) {
      if (autoBehavior.kind === 'wings') return `${prefix}_wings`;
      if (autoBehavior.kind === 'preen') return `${prefix}_preen`;
      if (autoBehavior.kind === 'spontaneous_bow') return `${prefix}_bow`;
      if (autoBehavior.kind === 'drowsy') return `${prefix}_sleep`;
    }
    return breathFrame === 0 ? `${prefix}_idle_1` : `${prefix}_idle_2`;
  }

  function drawWaterReflectionsAndIsland(pal, state, poseKey) {
    // 1) Sun/Moon wave-distorted reflection column
    ctx.fillStyle = pal.shimmer;
    for (let row = 0; row < 20; row++) {
      const wy = WATERLINE_Y + 4 + row * 6;
      const sway = Math.round(Math.sin(elapsed * 2.3 + row * 0.85) * (3.5 + row * 0.35));
      const w = Math.max(5, 28 - Math.floor(row * 1.1));
      ctx.globalAlpha = Math.max(0.14, 0.56 - row * 0.024);
      ctx.fillRect(Math.round(pal.celestialX - w / 2 + sway), wy, w, 2);
    }
    ctx.globalAlpha = 1;

    // 2) Ambient horizontal water shimmer ripples
    const isGoldenHour = pal.lanternGlow > 0 && pal.lanternGlow < 1;
    ctx.fillStyle = isGoldenHour ? pal.shimmer : pal.foam;
    for (let i = 0; i < 11; i++) {
      const ry = WATERLINE_Y + 8 + i * 11;
      const rx = Math.round(((i * 47 + elapsed * (5.5 + (i % 3) * 2.2)) % (WIDTH + 34)) - 22);
      const rw = (isGoldenHour ? 18 : 11) + (i % 3) * 7;
      ctx.globalAlpha = isGoldenHour ? 0.36 : 0.26;
      ctx.fillRect(rx, ry, rw, 1);
    }
    ctx.globalAlpha = 1;

    // 3) Occasional distant marsh splash ring
    if (waterSplash) {
      const p = waterSplash.t / waterSplash.duration;
      ctx.save();
      ctx.strokeStyle = pal.foam;
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.65);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(waterSplash.x, waterSplash.y, 3 + p * 14, 1.5 + p * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (p < 0.35) {
        const dropLift = Math.round(Math.sin((p / 0.35) * Math.PI) * 5);
        ctx.fillStyle = PALETTE.white;
        ctx.fillRect(Math.round(waterSplash.x - 1), Math.round(waterSplash.y - dropLift), 2, 2);
      }
      ctx.restore();
    }

    // 4) Wave-distorted mirrored reflection of the island & Shoebill silhouette (synced with petOffsetX, flipX & wingspan!)
    const petSprite = getSpriteCanvas(poseKey);
    if (petSprite) {
      const stage = state.stage ?? 0;
      const refScale = 3;
      const rw = petSprite.width * refScale;
      const rh = Math.round(petSprite.height * refScale * 0.42);
      const rxBase = Math.round(120 + (stage >= 1 ? petOffsetX : 0) - rw / 2);
      const ryBase = 232;
      const flip = stage >= 1 ? facingLeft : false;

      ctx.save();
      ctx.globalAlpha = 0.2;
      // Soft island underside mirror shadow
      drawPixelEllipse(ctx, 120, 236, 70, 12, pal.water[3]);
      // Scanline wave-rippled inverted Shoebill reflection
      const slices = 14;
      const srcSliceH = petSprite.height / slices;
      const dstSliceH = Math.max(2, Math.ceil(rh / slices));
      for (let i = 0; i < slices; i++) {
        const waveShift = Math.round(Math.sin(elapsed * 3.2 + i * 0.75) * (1.5 + i * 0.14));
        const sy = Math.max(0, petSprite.height - (i + 1) * srcSliceH);
        const dy = ryBase + i * dstSliceH;
        if (dy > HEIGHT) break;
        ctx.save();
        if (flip) {
          ctx.translate(rxBase + rw + waveShift, dy);
          ctx.scale(-1, -1);
          ctx.drawImage(petSprite, 0, sy, petSprite.width, srcSliceH, 0, -dstSliceH, rw, dstSliceH);
        } else {
          ctx.translate(rxBase + waveShift, dy);
          ctx.scale(1, -1);
          ctx.drawImage(petSprite, 0, sy, petSprite.width, srcSliceH, 0, -dstSliceH, rw, dstSliceH);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // 5) Floating lotus lily pads
    const padBob1 = Math.round(Math.sin(elapsed * 1.6) * 1.5);
    const padBob2 = Math.round(Math.sin(elapsed * 1.4 + 2.1) * 1.5);
    drawSprite(ctx, 'lilypad', 16, 172 + padBob1, 1, false);
    drawSprite(ctx, 'lilypad', 194, 178 + padBob2, 1, true);
    drawSprite(ctx, 'lilypad', 14, 244 + padBob2, 1, false);

    // 6) Animated concentric shoreline ripples around the island/nest
    const rPhase1 = (elapsed * 0.42) % 1;
    const rPhase2 = (elapsed * 0.42 + 0.5) % 1;
    ctx.save();
    ctx.strokeStyle = pal.foam;
    ctx.lineWidth = 1;
    for (const rp of [rPhase1, rPhase2]) {
      ctx.globalAlpha = Math.sin(rp * Math.PI) * 0.36;
      ctx.beginPath();
      ctx.ellipse(120, 224, 78 + rp * 14, 21 + rp * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 7) Weathered mini-wooden pier planks on the lower-left bank
    ctx.fillStyle = PALETTE.reedDark;
    ctx.fillRect(36, 225, 3, 14);
    ctx.fillRect(52, 228, 3, 13);
    ctx.fillRect(28, 219, 36, 10);
    ctx.fillStyle = PALETTE.reedBase;
    for (let i = 0; i < 4; i++) {
      const py = 219 + i * 3;
      ctx.fillRect(29, py, 34, 2);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.reedLight : PALETTE.reedSun;
      ctx.fillRect(30, py, 30, 1);
      ctx.fillStyle = PALETTE.reedBase;
    }
    // Pier posts caps
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(35, 216, 5, 5);
    ctx.fillStyle = PALETTE.reedLight;
    ctx.fillRect(36, 217, 3, 3);

    // 8) Mossy Wetland Island centered at (120, 218)
    const rippleExpand = Math.round(Math.sin(elapsed * 2.1) * 1.5);
    ctx.globalAlpha = 0.3;
    drawPixelEllipse(ctx, 120, 224, 82 + rippleExpand, 23, pal.foam);
    ctx.globalAlpha = 1;

    drawPixelEllipse(ctx, 120, 222, 76, 21, pal.islandEdge);
    drawPixelEllipse(ctx, 120, 218, 72, 18, pal.islandMid);
    drawPixelEllipse(ctx, 120, 215, 62, 14, pal.islandTop);

    // Tiny shaded shoreline pebbles
    const pebbles = [
      [56, 226],
      [63, 229],
      [172, 228],
      [182, 223],
      [92, 234],
      [148, 233],
    ];
    for (let i = 0; i < pebbles.length; i++) {
      const [px, py] = pebbles[i];
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(px - 1, py, 5, 3);
      ctx.fillStyle = PALETTE.chickShadow;
      ctx.fillRect(px, py, 3, 2);
      ctx.fillStyle = PALETTE.chickLight;
      ctx.fillRect(px, py, 2, 1);
    }

    // Lush swaying moss tufts
    const breeze = Math.round(Math.sin(elapsed * 2.2) * 1);
    ctx.fillStyle = PALETTE.marshBright;
    const tufts = [
      [58, 214],
      [74, 224],
      [96, 229],
      [142, 229],
      [164, 223],
      [178, 214],
      [66, 206],
      [170, 206],
    ];
    for (let i = 0; i < tufts.length; i++) {
      const [tx, ty] = tufts[i];
      ctx.fillRect(tx, ty + 1, 1, 2);
      ctx.fillRect(tx + breeze, ty - 1, 1, 2);
      ctx.fillRect(tx + 2, ty, 1, 3);
    }

    // Swaying meadow wildflowers (cream daisies, lotus pink, golden buttercups)
    const flowers = [
      [68, 218, PALETTE.lotusLight],
      [84, 227, PALETTE.white],
      [154, 226, PALETTE.amberBright],
      [168, 216, PALETTE.lotusLight],
      [56, 220, PALETTE.amberBright],
      [144, 231, PALETTE.white],
      [104, 232, PALETTE.lotusBright],
    ];
    for (let i = 0; i < flowers.length; i++) {
      const [fx, fy, col] = flowers[i];
      const sw = i % 2 === 0 ? breeze : -breeze;
      ctx.fillStyle = PALETTE.marshDark;
      ctx.fillRect(fx, fy + 2, 1, 2);
      ctx.fillStyle = col;
      ctx.fillRect(fx + sw, fy, 2, 2);
    }

    // 9) Cozy Marsh Lantern on curved wooden post (dusk & night volumetric amber glow!)
    if (pal.lanternGlow > 0) {
      const lx = 172;
      const ly = 174;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 4.2);
      const g = pal.lanternGlow * pulse;
      const gx = lx + 22; // center of glowing bulb at scale=2
      const gy = ly + 20;
      ctx.save();
      // 4 concentric warm amber pixel rings
      ctx.globalAlpha = 0.12 * g;
      drawPixelEllipse(ctx, gx, gy, 44, 34, '#ff9436');
      ctx.globalAlpha = 0.18 * g;
      drawPixelEllipse(ctx, gx, gy, 30, 23, '#ffbc52');
      ctx.globalAlpha = 0.25 * g;
      drawPixelEllipse(ctx, gx, gy, 18, 14, '#ffe285');
      ctx.globalAlpha = 0.34 * g;
      drawPixelEllipse(ctx, gx, gy, 9, 8, '#fff7cc');
      // Soft golden lantern reflection dancing on the water below
      ctx.globalAlpha = 0.28 * g;
      ctx.fillStyle = '#ffcf6e';
      const sw = Math.round(Math.sin(elapsed * 3.1) * 2);
      ctx.fillRect(gx - 8 + sw, 234, 16, 2);
      ctx.fillRect(gx - 5 - sw, 239, 10, 2);
      ctx.fillRect(gx - 3 + sw, 244, 6, 1);
      ctx.restore();
      drawSprite(ctx, 'lantern', lx, ly, 2, false);
    }

    // 10) Dirty algae spots when habitat < 70
    const algaeCount = getAlgaeCount(state);
    for (let i = 0; i < algaeCount; i++) {
      const slot = ALGAE_SLOTS[i];
      const bobY = Math.round(Math.sin(elapsed * 2 + slot.phase) * 2);
      drawSprite(ctx, 'algae', slot.x, slot.y + bobY, 2, i % 2 === 1);
      const bPhase = (elapsed * 1.2 + slot.phase) % 1;
      ctx.fillStyle = PALETTE.marshBright;
      ctx.fillRect(
        Math.round(slot.x + 18 + Math.sin(elapsed * 4 + i) * 4),
        Math.round(slot.y + bobY - bPhase * 11),
        2,
        2
      );
    }
  }

  function drawPetAndNest(state, poseKey) {
    const stage = state.stage ?? 0;
    const sprite = getSpriteCanvas(poseKey);
    if (!sprite) return;

    const petScale = 3;
    const sw = sprite.width * petScale;

    // Warm golden aura behind egg/pet when warming
    if (warmAura) {
      const p = warmAura.t / warmAura.duration;
      const alpha = Math.sin(p * Math.PI) * 0.48;
      ctx.save();
      ctx.globalAlpha = alpha;
      drawPixelEllipse(ctx, 120, 188, 46 + Math.round(p * 12), 34 + Math.round(p * 8), '#ffd24c');
      drawPixelEllipse(ctx, 120, 188, 32 + Math.round(p * 8), 24 + Math.round(p * 6), '#fff3b0');
      ctx.restore();
    }

    // Evolution / Hatch radiant light pillar behind pet
    if (lightBeam) {
      const p = lightBeam.t / lightBeam.duration;
      const alpha = Math.sin(p * Math.PI) * 0.4;
      const bw = Math.round(36 + Math.sin(p * Math.PI) * 42);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = lightBeam.color;
      ctx.fillRect(Math.round(120 - bw / 2), 0, bw, 228);
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(Math.round(120 - bw / 4), 0, Math.round(bw / 2), 228);
      ctx.restore();
    }

    // Woven 16-bit papyrus nest for Stage 0 (Egg) and Stage 1 (Chick)
    if (stage <= 1) {
      drawSprite(ctx, 'nest', 60, 182, 3, false);
    }

    const baseCenterX = Math.round(120 + (stage >= 1 ? petOffsetX : 0));
    let petX = Math.round(baseCenterX - sw / 2);
    let petY =
      stage === 0 ? 142 : stage === 1 ? 126 : stage === 2 ? 112 : stage === 3 ? 102 : 96;

    let offsetX = 0;
    let offsetY = 0;

    // Stage 0 progressive egg life: warm crack glow + livelier wobble as progress passes 35% & 70%
    if (stage === 0) {
      const prog = state.stageProgress ?? 0;
      if (prog >= 35) {
        const glowPulse = 0.2 + 0.16 * Math.sin(elapsed * (prog >= 70 ? 6 : 3.2));
        ctx.save();
        ctx.globalAlpha = glowPulse;
        drawPixelEllipse(ctx, 120, 182, prog >= 70 ? 34 : 26, prog >= 70 ? 28 : 22, '#ffe27a');
        ctx.restore();
      }
      if (!actionAnim) {
        if (prog >= 70) {
          const burst = Math.sin(elapsed * 2.4);
          if (burst > 0.55) offsetX += Math.round(Math.sin(elapsed * 32) * 2);
        } else if (prog >= 35) {
          const burst = Math.sin(elapsed * 1.4);
          if (burst > 0.72) offsetX += Math.round(Math.sin(elapsed * 22) * 1.5);
        } else if ((state.eggWarmth ?? 50) < 40) {
          offsetX += Math.round(Math.sin(elapsed * 28) * 1.5);
        }
      }
    }

    // Autonomous walking footstep bob & drowsy head-nod
    if (autoBehavior && !actionAnim && !state.sleeping) {
      if (autoBehavior.kind === 'walk') {
        offsetY -= Math.round(Math.abs(Math.sin(elapsed * 9.5)) * 2);
      } else if (autoBehavior.kind === 'drowsy') {
        offsetY += Math.round(Math.sin(autoBehavior.t * 4.2) * 1.5);
      }
    }

    if (actionAnim) {
      const t = actionAnim.t;
      if (actionAnim.type === 'wobble') {
        offsetX += Math.round(Math.sin(t * 28) * 3.5 * (1 - t / actionAnim.duration));
      } else if (actionAnim.type === 'hatch') {
        const intensity = t < 0.6 ? 4.5 : 2;
        offsetX += Math.round(Math.sin(t * 48) * intensity);
        offsetY -= Math.round(Math.abs(Math.sin(t * 16)) * 4);
      } else if (actionAnim.type === 'clatter') {
        offsetX += Math.round(Math.sin(t * 50) * 2);
      } else if (actionAnim.type === 'happy' || (actionAnim.type === 'feed' && t >= 0.56)) {
        offsetY -= Math.round(Math.abs(Math.sin(t * 9)) * 7);
      } else if (actionAnim.type === 'wings') {
        offsetY -= Math.round(Math.sin((t / actionAnim.duration) * Math.PI) * 5);
      } else if (actionAnim.type === 'bow') {
        offsetY += Math.round(Math.sin((t / actionAnim.duration) * Math.PI) * 3);
      }
    }

    petX += offsetX;
    petY += offsetY;

    // Stage 4 Sovereign subtle orbiting golden aura motes (back half) when mood >= 60
    const showRoyalAura = stage >= 4 && (state.stats?.mood ?? 80) >= 60;
    if (showRoyalAura) {
      for (let i = 0; i < 4; i++) {
        const ang = elapsed * 1.15 + (i * Math.PI) / 2;
        if (Math.sin(ang) >= 0) continue; // back arc behind Sovereign
        const mx = Math.round(baseCenterX + Math.cos(ang) * 44);
        const my = Math.round(156 + Math.sin(ang) * 16 + Math.sin(elapsed * 3 + i) * 3);
        ctx.save();
        ctx.globalAlpha = 0.55;
        drawPixelEllipse(ctx, mx, my, 3, 3, '#ffd966');
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(mx, my, 1, 1);
        ctx.restore();
      }
    }

    const flip = stage >= 1 ? facingLeft : false;
    drawSprite(ctx, poseKey, petX, petY, petScale, flip);

    // Periodic cute pixel-perfect eye-blink overlay during idle poses!
    if (elapsed < blinkUntil && EYE_BLINK_BOXES[poseKey] && !state.sleeping && !actionAnim) {
      const eb = EYE_BLINK_BOXES[poseKey];
      const ex = flip ? sprite.width - eb.x - eb.w : eb.x;
      ctx.fillStyle = eb.lid;
      ctx.fillRect(petX + ex * petScale, petY + eb.y * petScale, eb.w * petScale, eb.h * petScale);
      ctx.fillStyle = PALETTE.inkDark;
      ctx.fillRect(
        petX + ex * petScale,
        petY + (eb.y + 1) * petScale,
        eb.w * petScale,
        petScale
      );
    }

    // Foreground woven nest rim overlapping bottom edge of egg so it sits INSIDE the nest
    if (stage === 0) {
      ctx.fillStyle = PALETTE.reedBase;
      ctx.fillRect(88, 212, 64, 5);
      ctx.fillStyle = PALETTE.reedLight;
      ctx.fillRect(94, 213, 18, 2);
      ctx.fillRect(122, 212, 20, 2);
      ctx.fillStyle = PALETTE.reedSun;
      ctx.fillRect(108, 214, 12, 2);
      ctx.fillStyle = PALETTE.reedDark;
      ctx.fillRect(92, 217, 56, 3);
    }

    // Active 16-bit Hat cleanly anchored on head for Stages 1-4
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
        const hatY = Math.round(petY + anchor.topY * petScale - hh + 5);
        drawSprite(ctx, hatKey, hatX, hatY, hatScale, flip);
      }
    }

    // Stage 4 Sovereign subtle orbiting golden aura motes (front half) when mood >= 60
    if (showRoyalAura) {
      for (let i = 0; i < 4; i++) {
        const ang = elapsed * 1.15 + (i * Math.PI) / 2;
        if (Math.sin(ang) < 0) continue; // front arc in front of Sovereign
        const mx = Math.round(baseCenterX + Math.cos(ang) * 44);
        const my = Math.round(156 + Math.sin(ang) * 16 + Math.sin(elapsed * 3 + i) * 3);
        ctx.save();
        ctx.globalAlpha = 0.35;
        drawPixelEllipse(ctx, mx, my, 4, 4, '#ffd966');
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#fff5be';
        ctx.fillRect(mx - 1, my, 3, 1);
        ctx.fillRect(mx, my - 1, 1, 3);
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(mx, my, 1, 1);
        ctx.restore();
      }
    }

    // Unobtrusive pixel thought bubble above bird when a stat is low (Stages 1-4, awake)
    if (stage >= 1 && !state.sleeping && !actionAnim) {
      const hunger = state.stats?.hunger ?? 100;
      const habitat = state.stats?.habitat ?? 100;
      const energy = state.stats?.energy ?? 100;
      let thoughtKey = null;
      if (hunger < 40) thoughtKey = 'thought_fish';
      else if (habitat < 40) thoughtKey = 'thought_clean';
      else if (energy < 30) thoughtKey = 'thought_zzz';

      if (thoughtKey) {
        const bob = Math.round(Math.sin(elapsed * 3.0) * 2);
        const bx = Math.round(Math.min(WIDTH - 30, Math.max(6, baseCenterX + (flip ? -36 : 14))));
        const by = Math.round(petY - 12 + bob);
        drawSprite(ctx, thoughtKey, bx, by, 1, false);
      }
    }
  }

  function drawForegroundAndEffects(pal) {
    // Soft foreground framing reeds swaying gently
    const swayL = Math.round(Math.sin(elapsed * 1.45) * 1.8);
    const swayR = Math.round(Math.sin(elapsed * 1.45 + 1.5) * 1.8);
    drawSprite(ctx, 'reed_left', -6 + swayL, 174, 2, false);
    drawSprite(ctx, 'reed_left', 8 + swayL, 204, 2, false);
    drawSprite(ctx, 'reed_right', 214 + swayR, 174, 2, false);
    drawSprite(ctx, 'reed_right', 200 + swayR, 204, 2, false);

    // Floating golden pollen motes by day/dawn/dusk
    if (pal.pollen > 0) {
      ctx.save();
      for (let i = 0; i < pollenMotes.length; i++) {
        const m = pollenMotes[i];
        const shimmer = 0.45 + 0.55 * Math.sin(elapsed * 2.6 + m.phase);
        ctx.globalAlpha = shimmer * pal.pollen * 0.74;
        ctx.fillStyle = m.big ? '#fff5be' : '#ffda78';
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.big ? 2 : 1, m.big ? 2 : 1);
      }
      ctx.restore();
    }

    // Peaceful animated 16-bit dragonfly & butterfly by day/dawn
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
        ctx.globalAlpha = Math.min(0.42, pulse * pal.fireflies * 0.36);
        drawPixelEllipse(ctx, fx + 4, fy + 4, 7, 7, '#ffd466');
        ctx.globalAlpha = Math.min(1, pulse * pal.fireflies);
        drawSprite(ctx, 'firefly', fx, fy, 1, false);
        ctx.restore();
      }
    }

    // Sparkling double water wash wave (clean effect)
    if (cleanWave) {
      const p = cleanWave.t / cleanWave.duration;
      const wx = Math.round(-36 + p * (WIDTH + 72));
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
      ctx.fillStyle = PALETTE.waterBright;
      ctx.fillRect(wx, WATERLINE_Y + 4, 16, HEIGHT - WATERLINE_Y);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(wx + 5, WATERLINE_Y + 4, 5, HEIGHT - WATERLINE_Y);
      ctx.restore();
    }

    // Tossed 16-bit lungfish parabolic arc
    if (tossedFish) {
      const p = tossedFish.t / tossedFish.duration;
      const fx = tossedFish.startX + (tossedFish.targetX - tossedFish.startX) * p;
      const linearY = tossedFish.startY + (tossedFish.targetY - tossedFish.startY) * p;
      const arcLift = Math.sin(p * Math.PI) * 88;
      drawSprite(ctx, tossedFish.spriteKey, fx - 18, linearY - arcLift - 12, 2, false);
    }

    // Comic shockwave & celebration rings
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

    // Wind gust streaks (wings effect)
    for (let i = 0; i < windStreaks.length; i++) {
      const ws = windStreaks[i];
      const alpha = Math.max(0, 1 - ws.t / ws.duration) * 0.78;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ws.color;
      ctx.fillRect(Math.round(ws.x), Math.round(ws.y), ws.len, 2);
      ctx.fillRect(Math.round(ws.x + 2), Math.round(ws.y - 2), Math.max(3, ws.len - 4), 1);
      ctx.restore();
    }

    // Rich sprite, feather & pixel particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = Math.min(1, p.life / Math.min(0.35, p.maxLife));
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      if (p.kind === 'sprite' || p.kind === 'feather') {
        const flipF = p.kind === 'feather' && Math.sin(elapsed * 4.5 + p.phase) < 0;
        drawSprite(ctx, p.spriteKey, p.x, p.y, p.scale, flipF);
      } else {
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, p.size + 2, p.size + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.restore();
    }

    // Bold crisp pixel floating texts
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
    const poseKey = resolvePetPose(state);

    ctx.imageSmoothingEnabled = false;
    drawSkyAndSavannaHorizon(themeKey, pal);
    drawWaterReflectionsAndIsland(pal, state, poseKey);
    drawPetAndNest(state, poseKey);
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
