import { drawSprite, getSpriteCanvas } from './sprites.js';

export const MINIGAMES = [
  {
    id: 'fishing',
    title: 'Cazador Estatua',
    subtitle: 'Espera inmóvil y atrapa peces pulmonados en el momento exacto',
    icon: '🐟',
    badge: 'Reflejos',
  },
  {
    id: 'rhythm',
    title: 'Ritmo Clac-Clac',
    subtitle: 'Sigue el compás con el pico-ametralladora del picozapato',
    icon: '🥁',
    badge: 'Ritmo',
  },
  {
    id: 'glider',
    title: 'Vuelo Térmico',
    subtitle: 'Planea en corrientes cálidas recogiendo peces y evitando tormentas',
    icon: '🦅',
    badge: 'Vuelo',
  },
];

const ROUND_DURATION_SEC = 25;
const STYLE_ELEMENT_ID = 'picozapato-minigames-styles';
const CANVAS_W = 240;
const CANVAS_H = 270;

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function createBayerGradientCanvas(width, height, colorStops) {
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  octx.imageSmoothingEnabled = false;

  const img = octx.createImageData(width, height);
  const data = img.data;
  const parsed = colorStops.map(([pos, hex]) => [pos, hexToRgb(hex)]);

  for (let y = 0; y < height; y++) {
    const t = height > 1 ? y / (height - 1) : 0;
    let segIdx = 0;
    for (let i = 0; i < parsed.length - 1; i++) {
      if (t >= parsed[i][0]) segIdx = i;
    }
    const [p0, c0] = parsed[segIdx];
    const [p1, c1] = parsed[Math.min(parsed.length - 1, segIdx + 1)];
    const localT = p1 > p0 ? Math.max(0, Math.min(1, (t - p0) / (p1 - p0))) : 0;

    const bayerRow = BAYER_4X4[y & 3];
    for (let x = 0; x < width; x++) {
      const threshold = (bayerRow[x & 3] + 0.5) / 16;
      const col = localT > threshold ? c1 : c0;
      const idx = (y * width + x) * 4;
      data[idx] = col[0];
      data[idx + 1] = col[1];
      data[idx + 2] = col[2];
      data[idx + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);
  return off;
}

function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ELEMENT_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .mg-root {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
      max-width: 100%;
      box-sizing: border-box;
      color: #f7edd2;
      font-family: ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, monospace;
      user-select: none;
      -webkit-user-select: none;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
    }

    .mg-hud {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: linear-gradient(180deg, #463123 0%, #302118 100%);
      border: 2px solid #c9934b;
      box-shadow: inset 0 2px 0 #624632, inset 0 -2px 0 #1f140e, 0 2px 0 #1a110c;
      padding: 6px 8px;
      border-radius: 6px;
      min-height: 38px;
      box-sizing: border-box;
    }

    .mg-hud-group {
      display: flex;
      align-items: center;
      gap: 5px;
      min-width: 0;
    }

    .mg-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: #241811;
      border: 2px solid #7c583b;
      border-radius: 4px;
      padding: 3px 6px;
      font-size: 11.5px;
      font-weight: 800;
      line-height: 1.15;
      white-space: nowrap;
      color: #f7edd2;
    }

    .mg-pill--gold {
      background: #3b2814;
      border-color: #e8be78;
      color: #ffe39b;
    }

    .mg-pill--combo {
      background: #2b1e15;
      border-color: #7c583b;
      color: #cbb595;
      transition: transform 0.1s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .mg-pill--combo.is-warm {
      background: #4f3314;
      border-color: #f0be59;
      color: #ffebaa;
      box-shadow: 0 0 8px rgba(240, 190, 89, 0.28);
    }

    .mg-pill--combo.is-hot {
      background: #662d1b;
      border-color: #ff9a6b;
      color: #fff2c2;
      box-shadow: 0 0 10px rgba(240, 122, 78, 0.42);
    }

    .mg-pill--combo.is-pop {
      transform: scale(1.12);
    }

    .mg-pill--danger {
      background: #4e211b;
      border-color: #e07155;
      color: #ffbeb0;
    }

    .mg-timer-track {
      width: 100%;
      height: 8px;
      background: #231710;
      border: 2px solid #8a623f;
      border-radius: 4px;
      overflow: hidden;
      box-sizing: border-box;
    }

    .mg-timer-fill {
      height: 100%;
      width: 100%;
      background: #6ea86b;
      transition: width 0.1s linear, background-color 0.2s ease;
    }

    .mg-timer-fill.is-warn {
      background: #e8b354;
    }

    .mg-timer-fill.is-low {
      background: #d96c4f;
    }

    .mg-stage-wrap {
      position: relative;
      width: 100%;
      display: flex;
      justify-content: center;
      align-items: center;
      background: #2b1d15;
      border: 3px solid #c9934b;
      border-radius: 8px;
      padding: 4px;
      box-sizing: border-box;
      box-shadow: inset 0 0 0 2px #573b28, 0 3px 0 #1b120c;
      overflow: hidden;
    }

    .mg-canvas {
      display: block;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      border-radius: 4px;
      background: #224a4c;
      cursor: pointer;
      touch-action: none;
    }

    .mg-canvas--fishing,
    .mg-canvas--glider {
      width: min(100%, 312px, calc(46dvh * 240 / 270));
      height: auto;
      aspect-ratio: 240 / 270;
    }

    .mg-canvas--rhythm {
      width: min(100%, 312px, calc(45dvh * 240 / 270));
      height: auto;
      aspect-ratio: 240 / 270;
    }

    .mg-controls {
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: 100%;
    }

    .mg-strike-btn {
      appearance: none;
      width: 100%;
      min-height: 54px;
      border: 3px solid #f7edd2;
      border-radius: 8px;
      background: linear-gradient(180deg, #e07b53 0%, #bd5636 100%);
      color: #fffaf0;
      font-family: inherit;
      font-size: 18px;
      font-weight: 900;
      letter-spacing: 1px;
      text-shadow: 0 2px 0 #5b2514;
      box-shadow: 0 4px 0 #592313, inset 0 2px 0 rgba(255, 244, 214, 0.34);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      touch-action: manipulation;
      transition: transform 0.06s ease, box-shadow 0.06s ease, filter 0.1s ease;
    }

    .mg-strike-btn--glide {
      background: linear-gradient(180deg, #e6aa48 0%, #b87b22 100%);
      text-shadow: 0 2px 0 #593809;
      box-shadow: 0 4px 0 #593809, inset 0 2px 0 rgba(255, 248, 224, 0.36);
    }

    .mg-strike-btn:active,
    .mg-strike-btn.is-pressed {
      transform: translateY(3px);
      box-shadow: 0 1px 0 #592313;
      filter: brightness(1.08);
    }

    .mg-strike-btn.is-catch {
      background: linear-gradient(180deg, #f0c05a 0%, #c98c2b 100%);
      border-color: #fff4c4;
      text-shadow: 0 2px 0 #5e3b09;
    }

    .mg-strike-btn.is-penalty {
      background: linear-gradient(180deg, #b84a3d 0%, #7d2c24 100%);
      border-color: #f7b7a8;
    }

    .mg-hint {
      text-align: center;
      font-size: 11px;
      color: #d8c3a3;
      line-height: 1.25;
      margin: 0;
    }

    .mg-pads {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      width: 100%;
    }

    .mg-pad {
      appearance: none;
      min-height: 60px;
      border-radius: 8px;
      border: 3px solid #f2dfc0;
      font-family: inherit;
      color: #fffaf0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      cursor: pointer;
      padding: 6px 4px;
      touch-action: manipulation;
      transition: transform 0.05s ease, box-shadow 0.05s ease, filter 0.08s ease;
    }

    .mg-pad--0 {
      background: linear-gradient(180deg, #6da36e 0%, #48754b 100%);
      border-color: #cde6c1;
      box-shadow: 0 4px 0 #254028, inset 0 2px 0 rgba(255, 250, 232, 0.25);
    }

    .mg-pad--1 {
      background: linear-gradient(180deg, #e5ae49 0%, #b87e22 100%);
      border-color: #fce5a8;
      box-shadow: 0 4px 0 #5c3b0a, inset 0 2px 0 rgba(255, 250, 232, 0.3);
    }

    .mg-pad--2 {
      background: linear-gradient(180deg, #df7857 0%, #b55237 100%);
      border-color: #ffd1be;
      box-shadow: 0 4px 0 #592416, inset 0 2px 0 rgba(255, 250, 232, 0.25);
    }

    .mg-pad:active,
    .mg-pad.is-pressed {
      transform: translateY(3px);
      box-shadow: 0 1px 0 #1f140e;
      filter: brightness(1.16);
    }

    .mg-pad-label {
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.5px;
      text-shadow: 0 2px 0 rgba(42, 24, 14, 0.55);
    }

    .mg-pad-key {
      font-size: 10px;
      opacity: 0.92;
      background: rgba(38, 22, 14, 0.34);
      padding: 1px 5px;
      border-radius: 3px;
    }

    .mg-summary {
      position: absolute;
      inset: 0;
      background: rgba(31, 20, 14, 0.91);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      z-index: 10;
      box-sizing: border-box;
      animation: mg-fade-in 0.18s ease-out;
    }

    @keyframes mg-fade-in {
      from { opacity: 0; transform: scale(0.96); }
      to { opacity: 1; transform: scale(1); }
    }

    .mg-summary-card {
      width: 100%;
      max-width: 310px;
      background: #f6ecd4;
      color: #33251a;
      border: 3px solid #b87e34;
      border-radius: 8px;
      box-shadow: 0 5px 0 #1b120c, inset 0 0 0 2px #dfcea6;
      padding: 14px 12px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 10px;
      text-align: center;
    }

    .mg-summary-title {
      margin: 0;
      font-size: 16px;
      font-weight: 900;
      color: #4b2f1c;
      letter-spacing: 0.3px;
    }

    .mg-record-badge {
      display: inline-block;
      margin: 0 auto;
      background: #eeb952;
      color: #33251a;
      border: 2px solid #8f5c16;
      border-radius: 4px;
      padding: 2px 8px;
      font-size: 11px;
      font-weight: 900;
    }

    .mg-summary-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
    }

    .mg-stat-box {
      background: #ebe0c2;
      border: 2px solid #c6ae82;
      border-radius: 6px;
      padding: 6px 4px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .mg-stat-label {
      font-size: 10px;
      font-weight: 700;
      color: #6d563c;
      text-transform: uppercase;
    }

    .mg-stat-value {
      font-size: 15px;
      font-weight: 900;
      color: #2f4f38;
    }

    .mg-summary-actions {
      display: flex;
      flex-direction: column;
      gap: 7px;
      margin-top: 2px;
    }

    .mg-btn-primary,
    .mg-btn-secondary {
      appearance: none;
      width: 100%;
      min-height: 46px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 900;
      cursor: pointer;
      touch-action: manipulation;
      box-sizing: border-box;
    }

    .mg-btn-primary {
      background: linear-gradient(180deg, #d96c4f 0%, #b55035 100%);
      color: #fffaf0;
      border: 2px solid #6b2e1b;
      box-shadow: 0 3px 0 #592414;
    }

    .mg-btn-primary:active {
      transform: translateY(2px);
      box-shadow: 0 1px 0 #592414;
    }

    .mg-btn-secondary {
      background: #e2d2ab;
      color: #33251a;
      border: 2px solid #9e7e4f;
      box-shadow: 0 3px 0 #6e5534;
    }

    .mg-btn-secondary:active {
      transform: translateY(2px);
      box-shadow: 0 1px 0 #6e5534;
    }
  `;
  document.head.appendChild(style);
}

function safeAudio(audio, method, ...args) {
  try {
    if (audio && typeof audio[method] === 'function') {
      audio[method](...args);
    }
  } catch {
    // Ignore audio errors if AudioContext is locked or unavailable
  }
}

function getHatSpriteKey(store) {
  try {
    const hat = store?.getState?.()?.activeHat;
    if (!hat || hat === 'none') return null;
    if (hat === 'lily' || hat === 'explorer' || hat === 'crown') {
      return `hat_${hat}`;
    }
    return null;
  } catch {
    return null;
  }
}

function getBirdStagePrefix(store) {
  try {
    const stage = store?.getState?.()?.stage ?? 3;
    if (stage >= 4) return 'sovereign';
    if (stage === 2) return 'juvenile';
    if (stage === 1) return 'chick';
    return 'adult'; // Stage 3 or Stage 0 egg fallback
  } catch {
    return 'adult';
  }
}

function hasSpriteKey(key) {
  try {
    if (typeof getSpriteCanvas !== 'function') return false;
    const c = getSpriteCanvas(key);
    return Boolean(c && c.width > 0 && c.height > 0);
  } catch {
    return false;
  }
}

function resolveBirdPoseKey(prefix, pose) {
  const candidates = [];
  if (pose === 'idle') {
    candidates.push(`${prefix}_idle_1`, 'adult_idle_1');
  } else if (pose === 'bow') {
    candidates.push(`${prefix}_bow`, `${prefix}_happy`, `${prefix}_idle_1`, 'adult_bow', 'adult_idle_1');
  } else if (pose === 'clatter1') {
    candidates.push(
      `${prefix}_clatter_1`,
      `${prefix}_clatter`,
      `${prefix}_eat`,
      `${prefix}_happy`,
      'adult_clatter_1'
    );
  } else if (pose === 'clatter2') {
    candidates.push(
      `${prefix}_clatter_2`,
      `${prefix}_clatter`,
      `${prefix}_happy`,
      `${prefix}_idle_2`,
      'adult_clatter_2'
    );
  } else if (pose === 'wings') {
    candidates.push(`${prefix}_wings`, 'adult_wings', 'sovereign_wings', `${prefix}_happy`, `${prefix}_idle_1`, 'adult_idle_1');
  } else if (pose === 'eat') {
    candidates.push(`${prefix}_eat`, `${prefix}_bow`, `${prefix}_clatter_1`, 'adult_bow', 'adult_idle_1');
  } else {
    candidates.push(`${prefix}_idle_1`, 'adult_idle_1');
  }

  for (const key of candidates) {
    if (hasSpriteKey(key)) return key;
  }
  return candidates[0];
}

function getSpriteScaleForTarget(key, targetMaxPx, fallbackScale = 2) {
  try {
    const cached = typeof getSpriteCanvas === 'function' ? getSpriteCanvas(key) : null;
    if (cached && cached.height > 0 && cached.width > 0) {
      const largest = Math.max(cached.width, cached.height);
      const ratio = Math.floor(targetMaxPx / largest);
      return Math.max(1, Math.min(3, ratio || 1));
    }
  } catch {
    // Ignore and use fallbackScale
  }
  return fallbackScale;
}

function drawFallbackSprite(ctx, key, cx, cy, scale = 1, flipX = false) {
  const s = Math.max(1, Math.round(scale));
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (flipX) ctx.scale(-1, 1);

  if (
    key.startsWith('adult_') ||
    key.startsWith('sovereign_') ||
    key.startsWith('juvenile_') ||
    key.startsWith('chick_')
  ) {
    const isSovereign = key.startsWith('sovereign_');
    const isWings = key.endsWith('_wings');
    const isBow = key.endsWith('_bow');
    const isClatter = key.includes('clatter');
    const clatterOpen = key.endsWith('_2');

    if (isWings) {
      // Grand outstretched 2.6m wingspan fallback
      ctx.fillStyle = '#2c211b';
      ctx.fillRect(-19 * s, -6 * s, 38 * s, 9 * s);
      ctx.fillStyle = isSovereign ? '#8ea8bd' : '#688296';
      ctx.fillRect(-18 * s, -5 * s, 36 * s, 7 * s);
      ctx.fillStyle = isSovereign ? '#c9dae6' : '#96b2c7';
      ctx.fillRect(-16 * s, -4 * s, 32 * s, 3 * s);
    }

    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-7 * s, -6 * s, 14 * s, 16 * s);
    ctx.fillStyle = isSovereign ? '#7c96ad' : '#688296';
    ctx.fillRect(-6 * s, -5 * s, 12 * s, 14 * s);
    ctx.fillStyle = isSovereign ? '#bfd3e3' : '#8fa9bc';
    ctx.fillRect(-4 * s, -3 * s, 8 * s, 10 * s);

    const headY = isBow ? -2 * s : -12 * s;
    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-6 * s, headY - 1 * s, 12 * s, 9 * s);
    ctx.fillStyle = isSovereign ? '#9ab4c9' : '#7b96aa';
    ctx.fillRect(-5 * s, headY, 10 * s, 7 * s);
    ctx.fillStyle = isSovereign ? '#e8c468' : '#536c7e';
    ctx.fillRect(-3 * s, headY - 4 * s, 2 * s, 3 * s);
    ctx.fillRect(0, headY - 5 * s, 2 * s, 4 * s);
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(-3 * s, headY + 2 * s, 2 * s, 2 * s);
    ctx.fillRect(2 * s, headY + 2 * s, 2 * s, 2 * s);
    ctx.fillStyle = '#2a201b';
    ctx.fillRect(-2 * s, headY + 2 * s, 1 * s, 2 * s);
    ctx.fillRect(3 * s, headY + 2 * s, 1 * s, 2 * s);
    ctx.fillStyle = '#e8c9a1';
    ctx.fillRect(-4 * s, headY + 5 * s, 9 * s, (clatterOpen ? 6 : 5) * s);
    ctx.fillStyle = '#b48759';
    ctx.fillRect(-3 * s, headY + 8 * s, 7 * s, 2 * s);
    if (isClatter && clatterOpen) {
      ctx.fillStyle = '#69342d';
      ctx.fillRect(-2 * s, headY + 7 * s, 5 * s, 2 * s);
    }
    ctx.fillStyle = '#473c36';
    ctx.fillRect(-4 * s, 10 * s, 2 * s, 5 * s);
    ctx.fillRect(2 * s, 10 * s, 2 * s, 5 * s);
  } else if (key === 'fish_lung' || key === 'fish_golden') {
    const golden = key === 'fish_golden';
    ctx.fillStyle = golden ? '#7a4b12' : '#2a221c';
    ctx.fillRect(-9 * s, -4 * s, 17 * s, 8 * s);
    ctx.fillStyle = golden ? '#f7c548' : '#588d82';
    ctx.fillRect(-8 * s, -3 * s, 15 * s, 6 * s);
    ctx.fillStyle = golden ? '#fff1b3' : '#96c9ba';
    ctx.fillRect(-5 * s, -2 * s, 10 * s, 2 * s);
    ctx.fillStyle = golden ? '#d98f24' : '#3e6e65';
    ctx.fillRect(-11 * s, -4 * s, 3 * s, 8 * s);
    ctx.fillStyle = '#2a201b';
    ctx.fillRect(4 * s, -2 * s, 2 * s, 2 * s);
  } else if (key === 'frog_hop') {
    ctx.fillStyle = '#223821';
    ctx.fillRect(-7 * s, -4 * s, 14 * s, 8 * s);
    ctx.fillStyle = '#5da858';
    ctx.fillRect(-6 * s, -3 * s, 12 * s, 6 * s);
    ctx.fillStyle = '#97db7b';
    ctx.fillRect(-4 * s, -2 * s, 8 * s, 3 * s);
    ctx.fillStyle = '#ffe680';
    ctx.fillRect(2 * s, -5 * s, 3 * s, 3 * s);
    ctx.fillStyle = '#231a15';
    ctx.fillRect(3 * s, -4 * s, 1 * s, 2 * s);
    ctx.fillStyle = '#468244';
    ctx.fillRect(-8 * s, 2 * s, 4 * s, 3 * s);
    ctx.fillRect(4 * s, 2 * s, 4 * s, 3 * s);
  } else if (key === 'cloud_storm') {
    ctx.fillStyle = '#231a2b';
    ctx.fillRect(-11 * s, -5 * s, 22 * s, 10 * s);
    ctx.fillRect(-7 * s, -8 * s, 14 * s, 4 * s);
    ctx.fillStyle = '#4a3d63';
    ctx.fillRect(-10 * s, -4 * s, 20 * s, 8 * s);
    ctx.fillRect(-6 * s, -7 * s, 12 * s, 4 * s);
    ctx.fillStyle = '#6b5b8c';
    ctx.fillRect(-5 * s, -6 * s, 8 * s, 3 * s);
    // Tiny pixel lightning bolt
    ctx.fillStyle = '#ffe56b';
    ctx.fillRect(0, 4 * s, 3 * s, 3 * s);
    ctx.fillRect(-2 * s, 6 * s, 3 * s, 3 * s);
    ctx.fillRect(0, 8 * s, 2 * s, 3 * s);
  } else if (key === 'feather') {
    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-3 * s, -2 * s, 7 * s, 4 * s);
    ctx.fillStyle = '#9bb5c9';
    ctx.fillRect(-2 * s, -1 * s, 5 * s, 2 * s);
    ctx.fillStyle = '#e8f0f5';
    ctx.fillRect(-4 * s, 0, 2 * s, 1 * s);
  } else if (key === 'twig') {
    ctx.fillStyle = '#3b2517';
    ctx.fillRect(-10 * s, -2 * s, 20 * s, 4 * s);
    ctx.fillStyle = '#8f603a';
    ctx.fillRect(-9 * s, -1 * s, 18 * s, 2 * s);
    ctx.fillRect(2 * s, -4 * s, 4 * s, 2 * s);
    ctx.fillStyle = '#6ea86b';
    ctx.fillRect(5 * s, -5 * s, 3 * s, 3 * s);
  } else if (key === 'lilypad') {
    ctx.fillStyle = '#2f593a';
    ctx.fillRect(-8 * s, -4 * s, 16 * s, 8 * s);
    ctx.fillStyle = '#5a8a62';
    ctx.fillRect(-7 * s, -3 * s, 14 * s, 6 * s);
    ctx.fillStyle = '#215155';
    ctx.fillRect(3 * s, -1 * s, 5 * s, 2 * s);
  } else if (key === 'firefly') {
    ctx.fillStyle = 'rgba(255, 214, 112, 0.38)';
    ctx.fillRect(-5 * s, -5 * s, 10 * s, 10 * s);
    ctx.fillStyle = '#ffec9e';
    ctx.fillRect(-3 * s, -3 * s, 6 * s, 6 * s);
    ctx.fillStyle = '#fffdf0';
    ctx.fillRect(-1 * s, -1 * s, 2 * s, 2 * s);
  } else if (key === 'note') {
    ctx.fillStyle = '#33251a';
    ctx.fillRect(-4 * s, -6 * s, 9 * s, 12 * s);
    ctx.fillStyle = '#ffd56b';
    ctx.fillRect(-3 * s, 1 * s, 5 * s, 4 * s);
    ctx.fillRect(1 * s, -5 * s, 2 * s, 8 * s);
    ctx.fillRect(1 * s, -5 * s, 4 * s, 2 * s);
  } else if (key === 'heart') {
    ctx.fillStyle = '#e46d5b';
    ctx.fillRect(-3 * s, -2 * s, 6 * s, 4 * s);
    ctx.fillRect(-2 * s, -3 * s, 2 * s, 1 * s);
    ctx.fillRect(1 * s, -3 * s, 2 * s, 1 * s);
    ctx.fillRect(-2 * s, 2 * s, 4 * s, 1 * s);
    ctx.fillRect(-1 * s, 3 * s, 2 * s, 1 * s);
  } else if (key === 'sparkle') {
    ctx.fillStyle = '#ffe994';
    ctx.fillRect(-1 * s, -4 * s, 2 * s, 8 * s);
    ctx.fillRect(-4 * s, -1 * s, 8 * s, 2 * s);
  } else if (key === 'reed_left' || key === 'reed_right') {
    ctx.fillStyle = '#475c3a';
    ctx.fillRect(-2 * s, -14 * s, 3 * s, 28 * s);
    ctx.fillStyle = '#6f8c54';
    ctx.fillRect(-5 * s, -12 * s, 9 * s, 4 * s);
    ctx.fillRect(-4 * s, -15 * s, 7 * s, 3 * s);
  } else if (key === 'lantern') {
    ctx.fillStyle = '#4a3222';
    ctx.fillRect(-2 * s, -8 * s, 2 * s, 18 * s);
    ctx.fillRect(-2 * s, -8 * s, 6 * s, 2 * s);
    ctx.fillStyle = '#c9934b';
    ctx.fillRect(2 * s, -5 * s, 5 * s, 7 * s);
    ctx.fillStyle = '#ffec9e';
    ctx.fillRect(3 * s, -4 * s, 3 * s, 5 * s);
  } else if (key === 'hat_crown') {
    ctx.fillStyle = '#f7c948';
    ctx.fillRect(-5 * s, -2 * s, 10 * s, 4 * s);
    ctx.fillRect(-5 * s, -5 * s, 2 * s, 3 * s);
    ctx.fillRect(-1 * s, -6 * s, 2 * s, 4 * s);
    ctx.fillRect(3 * s, -5 * s, 2 * s, 3 * s);
  } else if (key === 'hat_lily') {
    ctx.fillStyle = '#3e8c58';
    ctx.fillRect(-6 * s, -2 * s, 12 * s, 4 * s);
    ctx.fillStyle = '#f598b5';
    ctx.fillRect(-2 * s, -5 * s, 4 * s, 3 * s);
  } else if (key === 'hat_explorer') {
    ctx.fillStyle = '#c8a974';
    ctx.fillRect(-7 * s, -1 * s, 14 * s, 3 * s);
    ctx.fillRect(-5 * s, -5 * s, 10 * s, 4 * s);
    ctx.fillStyle = '#6d4d2c';
    ctx.fillRect(-5 * s, -2 * s, 10 * s, 1 * s);
  }

  ctx.restore();
}

function renderSpriteCentered(ctx, key, cx, cy, scale = 1, flipX = false) {
  try {
    const cached = typeof getSpriteCanvas === 'function' ? getSpriteCanvas(key) : null;
    if (cached && cached.width > 0 && cached.height > 0 && typeof drawSprite === 'function') {
      const w = Math.round(cached.width * scale);
      const h = Math.round(cached.height * scale);
      drawSprite(ctx, key, Math.round(cx - w / 2), Math.round(cy - h / 2), scale, flipX);
      return { width: w, height: h, drawn: true };
    }
  } catch {
    // Fall through to local pixel fallback
  }
  drawFallbackSprite(ctx, key, cx, cy, scale, flipX);
  return { width: 24 * scale, height: 24 * scale, drawn: false };
}

function drawAcaciaSilhouette(ctx, x, groundY, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, groundY - height, 4, height);
  ctx.fillRect(x - 5, groundY - Math.round(height * 0.65), 4, 2);
  ctx.fillRect(x + 2, groundY - Math.round(height * 0.72), 4, 2);
  const half = Math.round(width / 2);
  ctx.fillRect(x - half, groundY - height - 3, width, 4);
  ctx.fillRect(x - half + 4, groundY - height - 6, width - 8, 3);
}

function createSummaryOverlay({
  title,
  score,
  fishEarned,
  bestScore,
  isNewRecord,
  extraLabel,
  extraValue,
  onReplay,
  onReturn,
}) {
  const overlay = document.createElement('div');
  overlay.className = 'mg-summary';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', title);

  const card = document.createElement('div');
  card.className = 'mg-summary-card';

  const heading = document.createElement('h3');
  heading.className = 'mg-summary-title';
  heading.textContent = title;
  card.appendChild(heading);

  if (isNewRecord) {
    const badge = document.createElement('div');
    badge.className = 'mg-record-badge';
    badge.textContent = '★ ¡NUEVO RÉCORD! ★';
    card.appendChild(badge);
  }

  const grid = document.createElement('div');
  grid.className = 'mg-summary-grid';

  const stats = [
    { label: 'Puntuación', value: `${score}` },
    { label: 'Peces ganados', value: `+${fishEarned} 🐟` },
    { label: 'Récord', value: `${bestScore}` },
    { label: extraLabel, value: extraValue },
  ];

  for (const item of stats) {
    const box = document.createElement('div');
    box.className = 'mg-stat-box';
    const lbl = document.createElement('span');
    lbl.className = 'mg-stat-label';
    lbl.textContent = item.label;
    const val = document.createElement('span');
    val.className = 'mg-stat-value';
    val.textContent = item.value;
    box.append(lbl, val);
    grid.appendChild(box);
  }

  card.appendChild(grid);

  const actions = document.createElement('div');
  actions.className = 'mg-summary-actions';

  const replayBtn = document.createElement('button');
  replayBtn.type = 'button';
  replayBtn.className = 'mg-btn-primary';
  replayBtn.dataset.action = 'replay';
  replayBtn.textContent = 'Jugar de nuevo';

  const returnBtn = document.createElement('button');
  returnBtn.type = 'button';
  returnBtn.className = 'mg-btn-secondary';
  returnBtn.dataset.action = 'return';
  returnBtn.textContent = 'Volver al pantano';

  const bindTap = (btn, handler) => {
    let fired = false;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (fired) return;
      fired = true;
      handler();
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (fired) return;
      fired = true;
      handler();
    });
  };

  bindTap(replayBtn, onReplay);
  bindTap(returnBtn, onReturn);

  actions.append(replayBtn, returnBtn);
  card.appendChild(actions);
  overlay.appendChild(card);
  return overlay;
}

// ============================================================================
// GAME 1: CAZADOR ESTATUA (FISHING) — v3 240x270 16-bit + Sigilo + Frogs + Fever
// ============================================================================
function mountFishingGame({ mountEl, store, audio, onReplay, onExit, onCompleteReturn }) {
  const W = CANVAS_W;
  const H = CANVAS_H;
  const SKY_H = 88;
  const WATER_Y = 92;
  const STRIKE_X = 120;
  const STRIKE_Y = 182;
  const STRIKE_RX = 36;
  const STRIKE_RY = 25;

  const root = document.createElement('div');
  root.className = 'mg-root';
  root.dataset.minigame = 'fishing';

  const hud = document.createElement('div');
  hud.className = 'mg-hud';
  hud.innerHTML = `
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="score">PTS 0</span>
      <span class="mg-pill mg-pill--gold" data-hud="fish">🐟 0</span>
    </div>
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="timer">${ROUND_DURATION_SEC}s</span>
      <span class="mg-pill mg-pill--combo" data-hud="combo">COMBO x1</span>
    </div>
  `;

  const timerTrack = document.createElement('div');
  timerTrack.className = 'mg-timer-track';
  const timerFill = document.createElement('div');
  timerFill.className = 'mg-timer-fill';
  timerTrack.appendChild(timerFill);

  const stageWrap = document.createElement('div');
  stageWrap.className = 'mg-stage-wrap';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'mg-canvas mg-canvas--fishing';
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  stageWrap.appendChild(canvas);

  const controls = document.createElement('div');
  controls.className = 'mg-controls';
  const strikeBtn = document.createElement('button');
  strikeBtn.type = 'button';
  strikeBtn.className = 'mg-strike-btn';
  strikeBtn.dataset.action = 'strike';
  strikeBtn.textContent = '⚡ ¡ATRAPAR!';

  const hint = document.createElement('p');
  hint.className = 'mg-hint';
  hint.textContent = 'Carga Sigilo quieto (2x pts) · Atrapa peces y ranas';
  controls.append(strikeBtn, hint);

  root.append(hud, timerTrack, stageWrap, controls);
  mountEl.appendChild(root);

  const scoreEl = hud.querySelector('[data-hud="score"]');
  const comboEl = hud.querySelector('[data-hud="combo"]');
  const fishEl = hud.querySelector('[data-hud="fish"]');
  const timerEl = hud.querySelector('[data-hud="timer"]');

  const skyBackdrop = createBayerGradientCanvas(W, SKY_H, [
    [0.0, '#b55b4b'],
    [0.32, '#d98456'],
    [0.68, '#efa864'],
    [1.0, '#f8d289'],
  ]);
  const waterBackdrop = createBayerGradientCanvas(W, H - WATER_Y, [
    [0.0, '#2e6a6b'],
    [0.45, '#225357'],
    [1.0, '#183c43'],
  ]);

  const birdPrefix = getBirdStagePrefix(store);
  const activeHatKey = getHatSpriteKey(store);

  const state = {
    elapsed: 0,
    score: 0,
    fishEarned: 0,
    catches: 0,
    perfectStealths: 0,
    combo: 0,
    maxCombo: 0,
    stealth: 45, // Starts partially charged so first patient catch can quickly hit 100%!
    hitStopTimer: 0,
    perfectFlashTimer: 0,
    finished: false,
    destroyed: false,
    spawnTimer: 0.15,
    goldenSpawned: 0,
    frogSpawned: 0,
    nextEntityId: 1,
    lungeTimer: 0,
    lungeDuration: 0.34,
    lungeResult: null,
    cooldownTimer: 0,
    stunTimer: 0,
    shakeTimer: 0,
    celebrateTimer: 0,
    entities: [],
    ripples: [],
    particles: [],
    floats: [],
    shimmers: Array.from({ length: 18 }, (_, i) => ({
      x: 14 + ((i * 37) % (W - 28)),
      y: WATER_Y + 12 + ((i * 23) % (H - WATER_Y - 20)),
      phase: i * 0.68,
      len: 6 + (i % 4) * 3,
      gold: i % 3 === 0,
    })),
    clouds: [
      { x: 26, y: 16, w: 38, speed: 3.4 },
      { x: 112, y: 24, w: 30, speed: 2.3 },
      { x: 188, y: 14, w: 42, speed: 3.8 },
    ],
  };

  let rafId = null;
  let lastTs = 0;
  let btnFlashTimeout = null;

  function isFeverTime() {
    return ROUND_DURATION_SEC - state.elapsed <= 7;
  }

  function updateHud() {
    scoreEl.textContent = `PTS ${state.score}`;
    fishEl.textContent = `🐟 ${state.fishEarned}`;
    const remaining = Math.max(0, ROUND_DURATION_SEC - state.elapsed);
    const secs = Math.ceil(remaining);
    timerEl.textContent = `${secs}s`;
    timerEl.classList.toggle('mg-pill--danger', secs <= 7);

    const pct = Math.max(0, Math.min(100, (remaining / ROUND_DURATION_SEC) * 100));
    timerFill.style.width = `${pct.toFixed(1)}%`;
    timerFill.classList.toggle('is-warn', remaining <= 10 && remaining > 7);
    timerFill.classList.toggle('is-low', remaining <= 7);

    const displayCombo = Math.max(1, state.combo);
    comboEl.textContent = `COMBO x${displayCombo}`;
    comboEl.classList.toggle('is-warm', state.combo >= 2 && state.combo < 5);
    comboEl.classList.toggle('is-hot', state.combo >= 5);
  }

  function flashButton(cls) {
    strikeBtn.classList.remove('is-catch', 'is-penalty');
    if (cls) strikeBtn.classList.add(cls);
    clearTimeout(btnFlashTimeout);
    btnFlashTimeout = setTimeout(() => {
      strikeBtn.classList.remove('is-catch', 'is-penalty', 'is-pressed');
    }, 200);
  }

  function addFloat(text, x, y, color = '#fff7d6') {
    state.floats.push({ text, x, y, vy: -32, life: 1.0, maxLife: 1.0, color });
  }

  function addRipple(x, y, maxR = 34, color = '#f2cf88') {
    state.ripples.push({ x, y, r: 5, maxR, life: 0.58, maxLife: 0.58, color });
  }

  function addSplash(x, y, count, colors, radial = false) {
    for (let i = 0; i < count; i++) {
      const ang = radial ? (i / count) * Math.PI * 2 : -Math.PI + Math.random() * Math.PI * 2;
      const spd = radial ? 56 + Math.random() * 44 : 28 + Math.random() * 68;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (radial ? 16 : 28),
        gravity: radial ? 95 : 140,
        size: Math.random() > 0.4 ? 3 : 2,
        life: 0.46 + Math.random() * 0.34,
        maxLife: 0.8,
        color: colors[i % colors.length],
      });
    }
  }

  function spawnEntity(initialNear = false) {
    const fever = isFeverTime();
    const progress = state.elapsed / ROUND_DURATION_SEC;
    const fromLeft = Math.random() < 0.5;
    const lanes = [164, 182, 200];
    const baseY = lanes[Math.floor(Math.random() * lanes.length)];

    let type = 'fish_lung';
    const roll = Math.random();
    const forceGolden =
      !initialNear &&
      ((state.elapsed > 7 && state.goldenSpawned === 0) ||
        (state.elapsed > 17 && state.goldenSpawned < 2));
    const forceFrog =
      !initialNear &&
      ((state.elapsed > 3.5 && state.frogSpawned === 0) ||
        (state.elapsed > 12 && state.frogSpawned < 2));

    if (initialNear) {
      type = 'fish_lung';
    } else if (forceGolden || roll < (fever ? 0.24 : 0.14)) {
      type = 'fish_golden';
      state.goldenSpawned += 1;
    } else if (forceFrog || roll < (fever ? 0.5 : 0.36)) {
      type = 'frog_hop';
      state.frogSpawned += 1;
    } else if (roll < (fever ? 0.64 : 0.58)) {
      type = 'twig';
    } else {
      type = 'fish_lung';
    }

    const startX = initialNear ? (fromLeft ? 34 : W - 34) : (fromLeft ? -24 : W + 24);
    const speedBase =
      type === 'fish_golden'
        ? 86 + Math.random() * 24
        : type === 'frog_hop'
          ? 60 + Math.random() * 18
          : type === 'twig'
            ? 35 + Math.random() * 16
            : 48 + Math.random() * 22;
    const speed = speedBase * (1 + progress * 0.22 + (fever ? 0.12 : 0));

    state.entities.push({
      id: state.nextEntityId++,
      type,
      x: startX,
      y: baseY,
      baseY,
      vx: fromLeft ? speed : -speed,
      bobPhase: Math.random() * Math.PI * 2,
      bobAmp: type === 'frog_hop' ? 11 : type === 'twig' ? 1.5 : 3.2,
      caught: false,
      sparkleTimer: 0,
      wakeTimer: 0,
    });
  }

  function performStrike() {
    if (state.finished || state.destroyed) return;
    safeAudio(audio, 'unlock');
    if (state.cooldownTimer > 0 || state.stunTimer > 0) return;

    const stealthReady = state.stealth >= 99.5;
    state.stealth = 0;

    strikeBtn.classList.add('is-pressed');
    state.lungeTimer = state.lungeDuration;
    state.cooldownTimer = 0.28;

    let bestPrey = null;
    let bestPreyDist = Infinity;
    let hitTwig = null;
    let bestTwigDist = Infinity;

    for (const ent of state.entities) {
      if (ent.caught) continue;
      const dx = Math.abs(ent.x - STRIKE_X);
      const dy = Math.abs(ent.y - STRIKE_Y);
      if (ent.type === 'twig') {
        if (dx <= 28 && dy <= 24 && dx < bestTwigDist) {
          bestTwigDist = dx;
          hitTwig = ent;
        }
      } else {
        if (dx <= 43 && dy <= 33 && dx < bestPreyDist) {
          bestPreyDist = dx;
          bestPrey = ent;
        }
      }
    }

    const target =
      bestPrey && (!hitTwig || bestPreyDist <= bestTwigDist + 13)
        ? bestPrey
        : hitTwig;

    if (target && target.type !== 'twig') {
      target.caught = true;
      const isGolden = target.type === 'fish_golden';
      const isFrog = target.type === 'frog_hop';
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const basePts = isGolden ? 30 : isFrog ? 20 : 10;
      const comboBonus = state.combo >= 2 ? (state.combo - 1) * 5 : 0;
      const rawPts = basePts + comboBonus;
      const earnedPts = stealthReady ? rawPts * 2 : rawPts;
      const earnedFish = isGolden ? 5 : isFrog ? 3 : 2;

      state.score += earnedPts;
      state.fishEarned += earnedFish;
      state.catches += 1;
      state.lungeResult = stealthReady ? 'perfect' : isGolden ? 'golden' : 'catch';
      state.celebrateTimer = 0.5;

      if (stealthReady) {
        state.perfectStealths += 1;
        state.hitStopTimer = 0.06; // Crisp 60 ms hit-stop
        state.shakeTimer = 0.22;
        state.perfectFlashTimer = 0.24;
        safeAudio(audio, 'playPerfect');
        safeAudio(audio, 'playCatch');
        safeAudio(audio, 'playClatter');

        addRipple(target.x, target.y, 48, '#ffe680');
        addRipple(target.x, target.y, 32, '#fff9de');
        addSplash(
          target.x,
          target.y,
          22,
          ['#ffe680', '#fff8d4', '#8ef0c0', '#f2a950'],
          true
        );
        addFloat('¡COLAPSO PERFECTO!', STRIKE_X, STRIKE_Y - 34, '#ffe680');
        addFloat(`+${earnedPts} (2x)`, STRIKE_X, STRIKE_Y - 18, '#fff9d6');
      } else {
        safeAudio(audio, 'playCatch');
        if (isGolden || state.combo >= 3) {
          safeAudio(audio, 'playClatter');
        }
        addRipple(target.x, target.y, isGolden ? 44 : 34, isGolden ? '#ffe078' : '#f2cf88');
        addRipple(target.x, target.y, isGolden ? 28 : 20, '#fff7d4');
        addSplash(
          target.x,
          target.y,
          isGolden ? 18 : 13,
          isGolden
            ? ['#ffe270', '#fff7d4', '#f2a950']
            : isFrog
              ? ['#9ef288', '#fff4c4', '#5ba861']
              : ['#f5ddb0', '#fff8e3', '#7ec2b4']
        );
        addFloat(
          isGolden ? `+${earnedPts} ¡DORADO!` : isFrog ? `+${earnedPts} ¡RANA!` : `+${earnedPts}`,
          STRIKE_X,
          STRIKE_Y - 18,
          isGolden ? '#ffe680' : isFrog ? '#b5f598' : '#c8f5b0'
        );
      }

      if (state.combo >= 2) {
        addFloat(`x${state.combo} RACHA`, STRIKE_X, STRIKE_Y - (stealthReady ? 48 : 34), '#ffd266');
        comboEl.classList.remove('is-pop');
        void comboEl.offsetWidth;
        comboEl.classList.add('is-pop');
      }
      flashButton('is-catch');
    } else if (target && target.type === 'twig') {
      target.caught = true;
      state.score = Math.max(0, state.score - 5);
      state.combo = 0;
      state.lungeResult = 'twig';
      state.stunTimer = 0.45;
      state.shakeTimer = 0.28;

      safeAudio(audio, 'playMiss');
      addRipple(target.x, target.y, 36, '#d9845b');
      addSplash(target.x, target.y, 15, ['#b37544', '#7a4d2b', '#e6c594']);
      addFloat('-5 ¡RAMA!', STRIKE_X, STRIKE_Y - 18, '#ffa38f');
      flashButton('is-penalty');
    } else {
      state.combo = 0;
      state.lungeResult = 'miss';
      safeAudio(audio, 'playMiss');
      addRipple(STRIKE_X, STRIKE_Y, 28, '#e3ba78');
      addSplash(STRIKE_X, STRIKE_Y, 9, ['#f0d6a8', '#a6d6c9']);
      addFloat('¡Agua!', STRIKE_X, STRIKE_Y - 14, '#f2dfc0');
      flashButton(null);
    }

    updateHud();
  }

  function finishRound() {
    if (state.finished || state.destroyed) return;
    state.finished = true;
    state.elapsed = ROUND_DURATION_SEC;
    updateHud();

    const prevBest = store?.getState?.()?.bestFishingScore ?? 0;
    const isNewRecord = state.score > prevBest && state.score > 0;
    const summaryPayload = {
      gameId: 'fishing',
      score: state.score,
      fishEarned: state.fishEarned,
      catches: state.catches,
    };

    try {
      store?.applyMinigameResult?.(summaryPayload);
    } catch {
      // Keep summary resilient
    }

    const bestScore = Math.max(prevBest, state.score, store?.getState?.()?.bestFishingScore ?? 0);
    safeAudio(audio, state.catches > 0 ? 'playPageUnlock' : 'playBow');

    const summary = {
      ...summaryPayload,
      bestScore,
      isNewRecord,
      maxCombo: state.maxCombo,
      perfectStealths: state.perfectStealths,
      cancelled: false,
    };

    const overlay = createSummaryOverlay({
      title: 'Cazador Estatua',
      score: state.score,
      fishEarned: state.fishEarned,
      bestScore,
      isNewRecord,
      extraLabel: 'Capturas',
      extraValue: `${state.catches} (x${Math.max(1, state.maxCombo)})`,
      onReplay: () => onReplay(),
      onReturn: () => onCompleteReturn(summary),
    });

    root.appendChild(overlay);
  }

  function update(dt) {
    if (state.finished) return;

    // 60ms hit-stop freezes gameplay physics briefly for tactile impact
    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      if (state.perfectFlashTimer > 0) state.perfectFlashTimer = Math.max(0, state.perfectFlashTimer - dt);
      return;
    }

    state.elapsed += dt;
    if (state.elapsed >= ROUND_DURATION_SEC) {
      finishRound();
      return;
    }

    const fever = isFeverTime();

    if (state.lungeTimer > 0) state.lungeTimer = Math.max(0, state.lungeTimer - dt);
    if (state.cooldownTimer > 0) state.cooldownTimer = Math.max(0, state.cooldownTimer - dt);
    if (state.stunTimer > 0) state.stunTimer = Math.max(0, state.stunTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.celebrateTimer > 0) state.celebrateTimer = Math.max(0, state.celebrateTimer - dt);
    if (state.perfectFlashTimer > 0) state.perfectFlashTimer = Math.max(0, state.perfectFlashTimer - dt);

    // Charge Sigilo (Stealth Concentration) while standing motionless
    if (state.lungeTimer <= 0 && state.stunTimer <= 0) {
      const chargeRate = fever ? 62 : 48; // ~2.0s normal, ~1.6s in Fever
      state.stealth = Math.min(100, state.stealth + chargeRate * dt);
    }

    for (const cl of state.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > W + 24) cl.x = -cl.w - 12;
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnEntity(state.elapsed < 0.4 && state.entities.length === 0);
      const progress = state.elapsed / ROUND_DURATION_SEC;
      state.spawnTimer = fever
        ? 0.48 + Math.random() * 0.22
        : 1.02 - progress * 0.3 + Math.random() * 0.26;
    }

    for (const ent of state.entities) {
      ent.x += ent.vx * dt;
      if (ent.type === 'frog_hop') {
        ent.bobPhase += dt * 7.2;
        // Zigzagging hop wave across the water surface
        ent.y = ent.baseY + Math.sin(ent.bobPhase) * ent.bobAmp - Math.abs(Math.cos(ent.bobPhase * 0.5)) * 4;
      } else {
        ent.bobPhase += dt * (ent.type === 'fish_golden' ? 8 : 4.5);
        ent.y = ent.baseY + Math.sin(ent.bobPhase) * ent.bobAmp;
      }

      ent.wakeTimer -= dt;
      if (ent.wakeTimer <= 0 && !ent.caught && ent.x > 6 && ent.x < W - 6) {
        ent.wakeTimer = ent.type === 'fish_golden' ? 0.14 : 0.24;
        state.particles.push({
          x: ent.x - Math.sign(ent.vx) * 14,
          y: ent.y + (Math.random() - 0.5) * 4,
          vx: -ent.vx * 0.15,
          vy: (Math.random() - 0.5) * 6,
          gravity: 0,
          size: 2,
          life: 0.32,
          maxLife: 0.32,
          color:
            ent.type === 'fish_golden'
              ? '#ffe885'
              : ent.type === 'frog_hop'
                ? '#a7eb94'
                : 'rgba(245, 224, 178, 0.65)',
        });
      }

      if (ent.type === 'fish_golden' && !ent.caught) {
        ent.sparkleTimer -= dt;
        if (ent.sparkleTimer <= 0) {
          ent.sparkleTimer = 0.12;
          state.particles.push({
            x: ent.x - Math.sign(ent.vx) * 10,
            y: ent.y + (Math.random() - 0.5) * 8,
            vx: -ent.vx * 0.1,
            vy: -12,
            gravity: 0,
            size: 2,
            life: 0.36,
            maxLife: 0.36,
            color: '#fff4b8',
          });
        }
      }
    }
    state.entities = state.entities.filter((e) => !e.caught && e.x > -44 && e.x < W + 44);

    for (const rp of state.ripples) {
      rp.life -= dt;
      const p = 1 - Math.max(0, rp.life / rp.maxLife);
      rp.r = 5 + p * (rp.maxR - 5);
    }
    state.ripples = state.ripples.filter((r) => r.life > 0);

    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    for (const fl of state.floats) {
      fl.life -= dt;
      fl.y += fl.vy * dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);

    updateHud();
  }

  function render() {
    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = Math.ceil((state.shakeTimer / 0.28) * 3);
      ctx.translate(
        Math.round((Math.random() - 0.5) * mag * 2),
        Math.round((Math.random() - 0.5) * mag * 2)
      );
    }

    const fever = isFeverTime();
    const stealthReady = state.stealth >= 99.5;

    // 1. Ordered 4x4 Bayer-dithered golden-hour sky
    if (skyBackdrop) {
      ctx.drawImage(skyBackdrop, 0, 0);
    } else {
      ctx.fillStyle = '#e3a268';
      ctx.fillRect(0, 0, W, SKY_H);
    }

    // Sunset sun with glowing concentric rings
    const sunX = 186;
    const sunY = 30;
    ctx.fillStyle = fever ? 'rgba(255, 224, 128, 0.38)' : 'rgba(255, 240, 194, 0.25)';
    ctx.fillRect(sunX - 18, sunY - 18, 36, 36);
    ctx.fillStyle = 'rgba(255, 232, 168, 0.45)';
    ctx.fillRect(sunX - 13, sunY - 13, 26, 26);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(sunX - 9, sunY - 9, 18, 18);
    ctx.fillStyle = '#fff9de';
    ctx.fillRect(sunX - 6, sunY - 6, 12, 12);

    // Drifting sunlit cumulus clouds
    for (const cl of state.clouds) {
      const cx = Math.round(cl.x);
      ctx.fillStyle = 'rgba(255, 242, 208, 0.72)';
      ctx.fillRect(cx, cl.y, cl.w, 6);
      ctx.fillRect(cx + 6, cl.y - 4, cl.w - 14, 4);
      ctx.fillStyle = 'rgba(235, 168, 114, 0.55)';
      ctx.fillRect(cx + 2, cl.y + 5, cl.w - 4, 2);
    }

    // Distant African savanna treeline + acacias
    ctx.fillStyle = '#6e5845';
    for (let x = 0; x < W; x += 14) {
      const h = 7 + ((x * 9) % 11);
      ctx.fillRect(x, 78 - h, 12, h);
    }
    drawAcaciaSilhouette(ctx, 42, 78, 30, 18, '#534436');
    drawAcaciaSilhouette(ctx, 198, 78, 28, 16, '#534436');

    ctx.fillStyle = 'rgba(248, 210, 137, 0.34)';
    ctx.fillRect(0, 72, W, 10);

    // 2. Bayer-dithered warm teal water plane
    if (waterBackdrop) {
      ctx.drawImage(waterBackdrop, 0, WATER_Y);
    } else {
      ctx.fillStyle = '#225357';
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    }

    // Fiebre del Pantano golden water aura in final 7s
    if (fever) {
      const aura = 0.14 + 0.08 * Math.sin(state.elapsed * 8);
      ctx.fillStyle = `rgba(255, 210, 96, ${aura.toFixed(2)})`;
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    }

    // Wave-distorted mirrored sun reflection
    for (let ry = 0; ry < 56; ry += 4) {
      const wave = Math.round(Math.sin(state.elapsed * 2.8 + ry * 0.28) * (3 + ry * 0.08));
      const rw = Math.max(4, 22 - Math.round(ry * 0.25));
      ctx.fillStyle = ry < 22 ? 'rgba(255, 232, 162, 0.42)' : 'rgba(232, 182, 106, 0.26)';
      ctx.fillRect(sunX - Math.round(rw / 2) + wave, WATER_Y + 6 + ry, rw, 2);
    }

    // Sunlit mossy bank
    ctx.fillStyle = '#3f5f40';
    ctx.fillRect(0, 78, W, 14);
    ctx.fillStyle = '#5a8454';
    ctx.fillRect(58, 75, 124, 15);
    ctx.fillStyle = '#85b06e';
    ctx.fillRect(66, 75, 108, 4);
    ctx.fillStyle = '#fff0b8';
    ctx.fillRect(74, 77, 2, 2);
    ctx.fillRect(160, 78, 2, 2);
    ctx.fillStyle = '#f29cb0';
    ctx.fillRect(82, 79, 2, 2);
    ctx.fillStyle = '#5e412b';
    ctx.fillRect(58, 88, 124, 5);

    const shoreWave = Math.round(Math.sin(state.elapsed * 2.5) * 3);
    ctx.fillStyle = 'rgba(242, 214, 158, 0.4)';
    ctx.fillRect(66 + shoreWave, 94, 42, 2);
    ctx.fillRect(132 - shoreWave, 95, 38, 2);

    // Shimmer bars
    for (const sh of state.shimmers) {
      const ox = Math.round(Math.sin(state.elapsed * 1.8 + sh.phase) * 5);
      ctx.fillStyle = sh.gold || fever ? 'rgba(242, 198, 114, 0.56)' : 'rgba(72, 140, 134, 0.55)';
      ctx.fillRect(Math.round(sh.x + ox), sh.y, sh.len, 2);
    }

    // Golden pollen motes
    ctx.fillStyle = '#fff2c2';
    for (let i = 0; i < 8; i++) {
      const mx = (20 + i * 33 + Math.round(state.elapsed * (7 + (i % 3) * 2))) % W;
      const my = 18 + ((i * 25) % 58) + Math.round(Math.sin(state.elapsed * 2 + i) * 3);
      ctx.fillRect(mx, my, 2, 2);
    }

    // Lotus lilypads
    const lilyScale = getSpriteScaleForTarget('lilypad', 54, 2);
    const bob1 = Math.round(Math.sin(state.elapsed * 2.1) * 1.5);
    const bob2 = Math.round(Math.cos(state.elapsed * 1.8) * 1.5);
    renderSpriteCentered(ctx, 'lilypad', 30, 124 + bob1, lilyScale, false);
    renderSpriteCentered(ctx, 'lilypad', W - 30, 234 + bob2, lilyScale, true);

    // 3. Warm Glowing Strike Zone
    const preyInZone = state.entities.some(
      (e) =>
        e.type !== 'twig' &&
        Math.abs(e.x - STRIKE_X) <= 41 &&
        Math.abs(e.y - STRIKE_Y) <= 31
    );
    const goldenInZone = state.entities.some(
      (e) =>
        e.type === 'fish_golden' &&
        Math.abs(e.x - STRIKE_X) <= 41 &&
        Math.abs(e.y - STRIKE_Y) <= 31
    );

    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 6);
    ctx.fillStyle =
      stealthReady && preyInZone
        ? 'rgba(255, 234, 120, 0.34)'
        : goldenInZone
          ? 'rgba(255, 224, 102, 0.28)'
          : preyInZone
            ? 'rgba(154, 232, 146, 0.24)'
            : 'rgba(232, 190, 120, 0.12)';
    ctx.beginPath();
    ctx.ellipse(STRIKE_X, STRIKE_Y, STRIKE_RX, STRIKE_RY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = stealthReady
      ? 'rgba(255, 238, 150, 0.72)'
      : preyInZone
        ? 'rgba(180, 242, 158, 0.55)'
        : 'rgba(232, 190, 120, 0.25)';
    ctx.lineWidth = stealthReady ? 2 : 1;
    ctx.beginPath();
    ctx.ellipse(STRIKE_X, STRIKE_Y, STRIKE_RX - 8, STRIKE_RY - 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    const ringColor = goldenInZone || stealthReady
      ? '#ffe680'
      : preyInZone
        ? '#b4f29e'
        : pulse > 0.5
          ? '#e8be78'
          : '#b5884a';
    ctx.fillStyle = ringColor;
    const dots = 28;
    for (let i = 0; i < dots; i++) {
      if (i % 2 === 1 && !preyInZone && !stealthReady) continue;
      const a = (i / dots) * Math.PI * 2 + state.elapsed * (stealthReady ? 1.4 : 0.7);
      const px = Math.round(STRIKE_X + Math.cos(a) * STRIKE_RX);
      const py = Math.round(STRIKE_Y + Math.sin(a) * STRIKE_RY);
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }

    ctx.fillStyle = preyInZone || stealthReady ? '#fff8d6' : '#e8be78';
    ctx.fillRect(STRIKE_X - 3, STRIKE_Y, 7, 1);
    ctx.fillRect(STRIKE_X, STRIKE_Y - 3, 1, 7);

    // 4. Water ripples
    for (const rp of state.ripples) {
      const alpha = Math.max(0, rp.life / rp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(rp.x), Math.round(rp.y), rp.r, rp.r * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Swimming entities (lungfish, golden lungfish, zigzagging frog, twig)
    const fishScale = getSpriteScaleForTarget('fish_lung', 48, 2);
    const frogScale = getSpriteScaleForTarget('frog_hop', 42, 2);
    const twigScale = getSpriteScaleForTarget('twig', 48, 2);
    for (const ent of state.entities) {
      const flipX = ent.vx < 0;
      const scale = ent.type === 'twig' ? twigScale : ent.type === 'frog_hop' ? frogScale : fishScale;
      const dir = Math.sign(ent.vx);
      ctx.fillStyle = 'rgba(20, 20, 18, 0.34)';
      ctx.fillRect(Math.round(ent.x - 15), Math.round(ent.y + 9), 30, 5);
      ctx.fillStyle =
        ent.type === 'fish_golden'
          ? 'rgba(255, 232, 138, 0.68)'
          : ent.type === 'frog_hop'
            ? 'rgba(162, 238, 148, 0.58)'
            : 'rgba(245, 224, 178, 0.5)';
      const wx = Math.round(ent.x - dir * 18);
      const wy = Math.round(ent.y);
      ctx.fillRect(wx, wy - 4, 4, 2);
      ctx.fillRect(wx - dir * 5, wy - 7, 4, 2);
      ctx.fillRect(wx, wy + 3, 4, 2);
      ctx.fillRect(wx - dir * 5, wy + 6, 4, 2);

      renderSpriteCentered(ctx, ent.type, ent.x, ent.y, scale, flipX);
    }

    // 6. Swaying reeds
    const reedScale = getSpriteScaleForTarget('reed_left', 86, 2);
    const reedSway = Math.round(Math.sin(state.elapsed * 1.9) * 2);
    renderSpriteCentered(ctx, 'reed_left', 18 + reedSway, 62, reedScale, false);
    renderSpriteCentered(ctx, 'reed_right', W - 18 - reedSway, 62, reedScale, false);

    // 7. Player's Actual Stage Shoebill Statue + Stealth Aura + Lunge
    const idleKey = resolveBirdPoseKey(birdPrefix, 'idle');
    const birdScale = getSpriteScaleForTarget(idleKey, 88, 2);
    const birdCached = typeof getSpriteCanvas === 'function' ? getSpriteCanvas(idleKey) : null;
    const birdHalfH = birdCached ? Math.round((birdCached.height * birdScale) / 2) : 28;
    const baseBirdY = 86 - birdHalfH;
    let birdY = baseBirdY;
    let birdKey = idleKey;

    if (state.lungeTimer > 0) {
      const t = 1 - state.lungeTimer / state.lungeDuration;
      const lungeAmt = t < 0.38 ? t / 0.38 : Math.max(0, 1 - (t - 0.38) / 0.62);
      birdY = baseBirdY + Math.round(lungeAmt * 84);
      birdKey = resolveBirdPoseKey(birdPrefix, lungeAmt > 0.35 ? 'eat' : 'clatter1');
      if (lungeAmt > 0.3) {
        ctx.fillStyle = state.perfectFlashTimer > 0 ? 'rgba(255, 240, 148, 0.72)' : 'rgba(255, 248, 214, 0.45)';
        ctx.fillRect(STRIKE_X - 13, 68, 2, Math.round(lungeAmt * 68));
        ctx.fillRect(STRIKE_X + 11, 68, 2, Math.round(lungeAmt * 68));
      }
    } else if (state.celebrateTimer > 0) {
      birdKey = resolveBirdPoseKey(
        birdPrefix,
        Math.floor(state.elapsed * 18) % 2 === 0 ? 'clatter1' : 'clatter2'
      );
      birdY = baseBirdY - 1 - Math.round(Math.sin((state.celebrateTimer / 0.5) * Math.PI) * 5);
    } else {
      birdY = baseBirdY + (Math.sin(state.elapsed * 2.2) > 0.75 ? 1 : 0);
    }

    // Golden Stealth concentration aura behind motionless statue
    if (stealthReady && state.lungeTimer <= 0) {
      const auraPulse = 0.24 + 0.12 * Math.sin(state.elapsed * 8);
      ctx.save();
      ctx.globalAlpha = auraPulse;
      ctx.fillStyle = '#ffe57a';
      ctx.beginPath();
      ctx.arc(STRIKE_X, birdY + 4, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(26, 20, 14, 0.38)';
    ctx.fillRect(STRIKE_X - 18, 84, 36, 5);

    const drawnBird = renderSpriteCentered(ctx, birdKey, STRIKE_X, birdY, birdScale, false);

    if (activeHatKey && state.lungeTimer <= 0) {
      const hatScale = getSpriteScaleForTarget(activeHatKey, 24, 1);
      const hatOffsetX = Math.round(drawnBird.width * 0.16);
      const hatOffsetY = Math.round(drawnBird.height * 0.42);
      renderSpriteCentered(ctx, activeHatKey, STRIKE_X - hatOffsetX, birdY - hatOffsetY, hatScale, false);
    }

    if (state.celebrateTimer > 0.12) {
      renderSpriteCentered(
        ctx,
        state.lungeResult === 'golden' || state.lungeResult === 'perfect' ? 'sparkle' : 'heart',
        STRIKE_X + 34,
        birdY - 18,
        2,
        false
      );
    }

    // 8. Sigilo (Stealth) Concentration Gauge bar at top-left
    const gaugeX = 8;
    const gaugeY = 8;
    const gaugeW = 86;
    const gaugeH = 18;
    ctx.fillStyle = 'rgba(41, 27, 19, 0.86)';
    ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);
    ctx.strokeStyle = stealthReady ? '#ffe680' : '#c9934b';
    ctx.lineWidth = 1;
    ctx.strokeRect(gaugeX + 0.5, gaugeY + 0.5, gaugeW - 1, gaugeH - 1);

    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = stealthReady ? '#ffe885' : '#f2dfc0';
    ctx.fillText(stealthReady ? 'SIGILO 2X ★' : 'SIGILO', gaugeX + 4, gaugeY + 8);

    // Progress fill bar
    const barX = gaugeX + 4;
    const barY = gaugeY + 11;
    const barW = gaugeW - 8;
    ctx.fillStyle = '#1f140e';
    ctx.fillRect(barX, barY, barW, 4);
    const fillW = Math.round((state.stealth / 100) * barW);
    ctx.fillStyle = stealthReady
      ? pulse > 0.5
        ? '#fff2a6'
        : '#ffd24c'
      : state.stealth > 60
        ? '#e8b354'
        : '#6ea86b';
    ctx.fillRect(barX, barY, fillW, 4);

    // Fiebre del Pantano banner in final 7s
    if (fever) {
      ctx.fillStyle = 'rgba(138, 60, 28, 0.88)';
      ctx.fillRect(48, 98, 144, 14);
      ctx.strokeStyle = '#ffe278';
      ctx.strokeRect(48.5, 98.5, 143, 13);
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff3b8';
      ctx.fillText('★ FIEBRE DEL PANTANO ★', W / 2, 108);
    }

    // Crisp white-gold flash on Colapso Perfecto
    if (state.perfectFlashTimer > 0) {
      ctx.fillStyle = `rgba(255, 245, 190, ${((state.perfectFlashTimer / 0.24) * 0.26).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 9. Splash & sparkle particles
    for (const pt of state.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // 10. Floating pixel text
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    for (const fl of state.floats) {
      const alpha = Math.min(1, fl.life / (fl.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#2b1d15';
      ctx.fillText(fl.text, Math.round(fl.x) + 1, Math.round(fl.y) + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, Math.round(fl.x), Math.round(fl.y));
      ctx.restore();
    }

    if (state.stunTimer > 0) {
      ctx.fillStyle = 'rgba(181, 78, 53, 0.92)';
      ctx.fillRect(62, H - 22, 116, 16);
      ctx.fillStyle = '#fff5e4';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('¡TE DISTRAJISTE!', W / 2, H - 11);
    }

    ctx.restore();
  }

  function loop(ts) {
    if (state.destroyed) return;
    if (!lastTs) lastTs = ts;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!document.hidden) {
      const dt = Math.min(0.05, Math.max(0, rawDt));
      update(dt);
      render();
    }
    if (!state.destroyed) {
      rafId = requestAnimationFrame(loop);
    }
  }

  const onStrikePointer = (e) => {
    e.preventDefault();
    performStrike();
  };

  const onCanvasPointer = (e) => {
    e.preventDefault();
    performStrike();
  };

  const onKeyDown = (e) => {
    if (state.finished || state.destroyed) return;
    if (e.code === 'Space' || e.key === ' ' || e.key === 'Enter') {
      if (e.repeat) return;
      e.preventDefault();
      performStrike();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onExit();
    }
  };

  strikeBtn.addEventListener('pointerdown', onStrikePointer);
  canvas.addEventListener('pointerdown', onCanvasPointer);
  window.addEventListener('keydown', onKeyDown);

  updateHud();
  render();
  rafId = requestAnimationFrame(loop);

  return () => {
    state.destroyed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    clearTimeout(btnFlashTimeout);
    strikeBtn.removeEventListener('pointerdown', onStrikePointer);
    canvas.removeEventListener('pointerdown', onCanvasPointer);
    window.removeEventListener('keydown', onKeyDown);
  };
}

// ============================================================================
// GAME 2: RITMO CLAC-CLAC (RHYTHM) — v3 Musical Patterns, Chords, Golden Star & Fever
// ============================================================================
function buildRhythmChart() {
  const bpm = 116;
  const beat = 60 / bpm;
  const notes = [];
  let id = 1;

  // Structured musical phrases: [beatOffset, lane, kind, golden?]
  // Includes quarter/eighth grooves, syncopated 2-lane double clatter chords, and rare Golden Star Notes (2x pts)
  const phrases = [
    // Phrase 1: Warm quarter-note swamp groove (beats 3..13)
    [3, 0, 'firefly', false],
    [4, 1, 'note', false],
    [5, 2, 'firefly', false],
    [6, 1, 'note', false],
    [7, 0, 'firefly', false],
    [8, 2, 'note', true], // Golden Star Accent!
    [9, 1, 'firefly', false],
    [10, 0, 'note', false],
    [10.5, 1, 'firefly', false],
    [11, 2, 'note', false],
    [12, 1, 'firefly', false],
    [13, 0, 'note', false],
    [13, 2, 'note', false], // First 2-lane double clatter chord!

    // Phrase 2: Syncopated Clac-Clac eighth-note bursts (beats 14.5..29)
    [14.5, 0, 'note', false],
    [15, 0, 'firefly', false],
    [16, 2, 'note', false],
    [16.5, 2, 'firefly', false],
    [17.5, 1, 'note', true], // Golden Star!
    [18.5, 0, 'firefly', false],
    [19, 1, 'note', false],
    [19.5, 2, 'firefly', false],
    [20.5, 0, 'note', false],
    [20.5, 2, 'note', false], // 2-lane clatter chord!
    [22, 1, 'firefly', false],
    [22.5, 1, 'note', false],
    [23.5, 0, 'firefly', false],
    [24, 2, 'note', false],
    [25, 1, 'firefly', true], // Golden Star!
    [26, 2, 'note', false],
    [26.5, 1, 'firefly', false],
    [27, 0, 'note', false],
    [28, 0, 'firefly', false],
    [28, 1, 'firefly', false], // Syncopated 2-lane chord!
    [29, 2, 'note', false],

    // Phrase 3: Energetic Shoebill Fever Finale (beats 30..45.5)
    [30, 0, 'firefly', false],
    [30.5, 1, 'note', false],
    [31, 2, 'firefly', false],
    [32, 0, 'note', false],
    [32, 2, 'note', true], // Golden chord climax!
    [33, 1, 'firefly', false],
    [33.5, 0, 'note', false],
    [34.5, 1, 'firefly', false],
    [35, 2, 'note', false],
    [36, 1, 'firefly', false],
    [36.5, 1, 'note', false],
    [37.5, 0, 'firefly', false],
    [38, 1, 'note', false],
    [38.5, 2, 'firefly', true], // Golden Star!
    [39.5, 0, 'note', false],
    [39.5, 2, 'note', false], // 2-lane chord!
    [41, 1, 'firefly', false],
    [41.5, 0, 'note', false],
    [42, 2, 'firefly', false],
    [43, 1, 'note', false],
    [43.5, 0, 'firefly', false],
    [44, 2, 'note', false],
    [45, 1, 'firefly', true], // Final Golden Star!
  ];

  for (const [b, lane, kind, golden] of phrases) {
    const hitTime = b * beat;
    if (hitTime <= ROUND_DURATION_SEC - 0.9) {
      notes.push({
        id: id++,
        lane,
        kind,
        golden: Boolean(golden),
        hitTime,
        judged: false,
        hit: false,
      });
    }
  }

  return { notes, beat };
}

function mountRhythmGame({ mountEl, store, audio, onReplay, onExit, onCompleteReturn }) {
  const W = CANVAS_W;
  const H = CANVAS_H;
  const LANE_XS = [48, 120, 192];
  const LANE_COLORS = ['#7dd485', '#ffd266', '#f28d6b'];
  const LANE_NAMES = ['IZQ', 'CEN', 'DER'];
  const LANE_KEYS = ['A / 1', 'S / 2', 'D / 3'];
  const SPAWN_Y = 90;
  const HIT_Y = 232;
  const TRAVEL_TIME = 1.32;
  const PERFECT_WIN = 0.12;
  const GOOD_WIN = 0.23;

  const root = document.createElement('div');
  root.className = 'mg-root';
  root.dataset.minigame = 'rhythm';

  const hud = document.createElement('div');
  hud.className = 'mg-hud';
  hud.innerHTML = `
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="score">PTS 0</span>
      <span class="mg-pill mg-pill--gold" data-hud="hits">🥁 0</span>
    </div>
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="timer">${ROUND_DURATION_SEC}s</span>
      <span class="mg-pill mg-pill--combo" data-hud="combo">COMBO x1</span>
    </div>
  `;

  const timerTrack = document.createElement('div');
  timerTrack.className = 'mg-timer-track';
  const timerFill = document.createElement('div');
  timerFill.className = 'mg-timer-fill';
  timerTrack.appendChild(timerFill);

  const stageWrap = document.createElement('div');
  stageWrap.className = 'mg-stage-wrap';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'mg-canvas mg-canvas--rhythm';
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  stageWrap.appendChild(canvas);

  const controls = document.createElement('div');
  controls.className = 'mg-controls';

  const padsWrap = document.createElement('div');
  padsWrap.className = 'mg-pads';

  const padEls = LANE_NAMES.map((label, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mg-pad mg-pad--${idx}`;
    btn.dataset.lane = String(idx);
    btn.innerHTML = `<span class="mg-pad-label">${label}</span><span class="mg-pad-key">${LANE_KEYS[idx]}</span>`;
    padsWrap.appendChild(btn);
    return btn;
  });

  const hint = document.createElement('p');
  hint.className = 'mg-hint';
  hint.textContent = 'Estrellas doradas valen 2x · x5 activa ¡MODO FIEBRE!';
  controls.append(padsWrap, hint);

  root.append(hud, timerTrack, stageWrap, controls);
  mountEl.appendChild(root);

  const scoreEl = hud.querySelector('[data-hud="score"]');
  const comboEl = hud.querySelector('[data-hud="combo"]');
  const hitsEl = hud.querySelector('[data-hud="hits"]');
  const timerEl = hud.querySelector('[data-hud="timer"]');

  const duskBackdrop = createBayerGradientCanvas(W, SPAWN_Y, [
    [0.0, '#2a2038'],
    [0.36, '#4d3345'],
    [0.72, '#844d49'],
    [1.0, '#c47b54'],
  ]);

  const { notes, beat } = buildRhythmChart();
  const birdPrefix = getBirdStagePrefix(store);
  const activeHatKey = getHatSpriteKey(store);

  const state = {
    elapsed: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    finished: false,
    destroyed: false,
    clatterTimer: 0,
    missShakeTimer: 0,
    laneFlash: [0, 0, 0],
    laneHitFlash: [0, 0, 0],
    notes,
    particles: [],
    floats: [],
    waves: [],
    laneRings: [],
    stars: Array.from({ length: 22 }, (_, i) => ({
      x: 10 + ((i * 41) % (W - 20)),
      y: 6 + ((i * 19) % 52),
      phase: i * 0.85,
      big: i % 5 === 0,
    })),
  };

  let rafId = null;
  let lastTs = 0;
  const padTimers = [null, null, null];

  function updateHud() {
    scoreEl.textContent = `PTS ${state.score}`;
    hitsEl.textContent = `🥁 ${state.perfects + state.goods}`;
    const remaining = Math.max(0, ROUND_DURATION_SEC - state.elapsed);
    const secs = Math.ceil(remaining);
    timerEl.textContent = `${secs}s`;
    timerEl.classList.toggle('mg-pill--danger', secs <= 5);

    const pct = Math.max(0, Math.min(100, (remaining / ROUND_DURATION_SEC) * 100));
    timerFill.style.width = `${pct.toFixed(1)}%`;
    timerFill.classList.toggle('is-warn', remaining <= 10 && remaining > 5);
    timerFill.classList.toggle('is-low', remaining <= 5);

    const displayCombo = Math.max(1, state.combo);
    comboEl.textContent = `COMBO x${displayCombo}`;
    comboEl.classList.toggle('is-warm', state.combo >= 2 && state.combo < 5);
    comboEl.classList.toggle('is-hot', state.combo >= 5);
  }

  function addFloat(text, x, y, color) {
    state.floats.push({ text, x, y, vy: -34, life: 0.78, maxLife: 0.78, color });
  }

  function addBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 30 + Math.random() * 54;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 14,
        size: Math.random() > 0.4 ? 3 : 2,
        life: 0.36 + Math.random() * 0.24,
        maxLife: 0.6,
        color: i % 2 === 0 ? color : '#fff9d6',
      });
    }
  }

  function flashPad(lane) {
    const el = padEls[lane];
    if (!el) return;
    el.classList.add('is-pressed');
    clearTimeout(padTimers[lane]);
    padTimers[lane] = setTimeout(() => {
      el.classList.remove('is-pressed');
    }, 110);
  }

  function triggerLane(lane) {
    if (state.finished || state.destroyed) return;
    safeAudio(audio, 'unlock');
    flashPad(lane);
    state.laneFlash[lane] = 0.2;

    let best = null;
    let bestDiff = Infinity;
    for (const n of state.notes) {
      if (n.judged || n.lane !== lane) continue;
      const diff = Math.abs(n.hitTime - state.elapsed);
      if (diff <= GOOD_WIN && diff < bestDiff) {
        best = n;
        bestDiff = diff;
      }
    }

    const lx = LANE_XS[lane];

    if (best) {
      best.judged = true;
      best.hit = true;
      const isPerfect = bestDiff <= PERFECT_WIN;
      const prevCombo = state.combo;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      const fever = state.combo >= 5;

      const mult = state.combo >= 15 ? 3 : state.combo >= 8 ? 2 : state.combo >= 4 ? 1.5 : 1;
      const basePts = isPerfect ? 20 : 10;
      const goldenMult = best.golden ? 2 : 1;
      const pts = Math.round(basePts * mult * goldenMult);
      state.score += pts;

      if (isPerfect) state.perfects += 1;
      else state.goods += 1;

      state.clatterTimer = 0.3;
      state.laneHitFlash[lane] = 0.3;
      state.waves.push({
        r: 12,
        maxR: fever ? 54 : 44,
        life: 0.32,
        maxLife: 0.32,
        color: best.golden ? '#ffe680' : LANE_COLORS[lane],
      });

      if (fever || best.golden) {
        state.laneRings.push({ x: lx, y: HIT_Y, r: 10, maxR: 34, life: 0.32, maxLife: 0.32, color: '#ffe680' });
        state.laneRings.push({ x: lx, y: HIT_Y, r: 6, maxR: 24, life: 0.26, maxLife: 0.26, color: LANE_COLORS[lane] });
      }

      safeAudio(audio, 'playDrum', lane);
      safeAudio(audio, 'playClatter');
      if (isPerfect || best.golden || (prevCombo < 5 && state.combo >= 5)) {
        safeAudio(audio, 'playPerfect');
      }

      addBurst(lx, HIT_Y, best.golden ? '#ffe680' : LANE_COLORS[lane], isPerfect || best.golden ? 16 : 9);
      addFloat(
        best.golden ? '★ ¡ESTRELLA 2X!' : isPerfect ? '¡PERFECTO!' : '¡BIEN!',
        lx,
        HIT_Y - 18,
        best.golden || isPerfect ? '#ffe680' : '#bceea8'
      );

      if (prevCombo < 5 && state.combo >= 5) {
        addFloat('★ ¡MODO FIEBRE! ★', W / 2, SPAWN_Y + 26, '#ffe680');
      }

      if (state.combo >= 2) {
        comboEl.classList.remove('is-pop');
        void comboEl.offsetWidth;
        comboEl.classList.add('is-pop');
      }
    } else {
      safeAudio(audio, 'playDrum', lane);
      if (state.elapsed > 1.2 && state.combo > 0) {
        state.combo = 0;
        state.missShakeTimer = 0.16;
        addFloat('¡PRONTO!', lx, HIT_Y - 14, '#f29a8f');
      }
    }

    updateHud();
  }

  function finishRound() {
    if (state.finished || state.destroyed) return;
    state.finished = true;
    state.elapsed = ROUND_DURATION_SEC;
    updateHud();

    const fishEarned = Math.max(2, Math.floor(state.score / 15));
    const prevBest = store?.getState?.()?.bestRhythmScore ?? 0;
    const isNewRecord = state.score > prevBest && state.score > 0;
    const summaryPayload = {
      gameId: 'rhythm',
      score: state.score,
      fishEarned,
      catches: 0,
    };

    try {
      store?.applyMinigameResult?.(summaryPayload);
    } catch {
      // Keep summary resilient
    }

    const bestScore = Math.max(prevBest, state.score, store?.getState?.()?.bestRhythmScore ?? 0);
    const totalJudged = state.perfects + state.goods + state.misses;
    const accuracy = totalJudged > 0 ? Math.round(((state.perfects + state.goods) / totalJudged) * 100) : 0;

    safeAudio(audio, state.score > 0 ? 'playPageUnlock' : 'playBow');

    const summary = {
      ...summaryPayload,
      bestScore,
      isNewRecord,
      maxCombo: state.maxCombo,
      accuracy,
      hits: state.perfects + state.goods,
      misses: state.misses,
      cancelled: false,
    };

    const overlay = createSummaryOverlay({
      title: 'Ritmo Clac-Clac',
      score: state.score,
      fishEarned,
      bestScore,
      isNewRecord,
      extraLabel: 'Precisión',
      extraValue: `${accuracy}%`,
      onReplay: () => onReplay(),
      onReturn: () => onCompleteReturn(summary),
    });

    root.appendChild(overlay);
  }

  function update(dt) {
    if (state.finished) return;
    state.elapsed += dt;
    if (state.elapsed >= ROUND_DURATION_SEC) {
      finishRound();
      return;
    }

    if (state.clatterTimer > 0) state.clatterTimer = Math.max(0, state.clatterTimer - dt);
    if (state.missShakeTimer > 0) state.missShakeTimer = Math.max(0, state.missShakeTimer - dt);

    for (let i = 0; i < 3; i++) {
      if (state.laneFlash[i] > 0) state.laneFlash[i] = Math.max(0, state.laneFlash[i] - dt);
      if (state.laneHitFlash[i] > 0) state.laneHitFlash[i] = Math.max(0, state.laneHitFlash[i] - dt);
    }

    for (const n of state.notes) {
      if (!n.judged && state.elapsed - n.hitTime > GOOD_WIN) {
        n.judged = true;
        n.hit = false;
        state.misses += 1;
        state.combo = 0;
        state.missShakeTimer = 0.14;
        addFloat('¡UPS!', LANE_XS[n.lane], HIT_Y - 12, '#ff8d82');
      }
    }

    for (const wv of state.waves) {
      wv.life -= dt;
      const p = 1 - Math.max(0, wv.life / wv.maxLife);
      wv.r = 12 + p * (wv.maxR - 12);
    }
    state.waves = state.waves.filter((w) => w.life > 0);

    for (const lr of state.laneRings) {
      lr.life -= dt;
      const p = 1 - Math.max(0, lr.life / lr.maxLife);
      lr.r = 8 + p * (lr.maxR - 8);
    }
    state.laneRings = state.laneRings.filter((r) => r.life > 0);

    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 70 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    for (const fl of state.floats) {
      fl.life -= dt;
      fl.y += fl.vy * dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);

    updateHud();
  }

  function render() {
    ctx.save();
    if (state.missShakeTimer > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * 3), 0);
    }

    const fever = state.combo >= 5;

    // 1. Ordered 4x4 Bayer-dithered twilight sky stage
    if (duskBackdrop) {
      ctx.drawImage(duskBackdrop, 0, 0);
    } else {
      ctx.fillStyle = '#4d3345';
      ctx.fillRect(0, 0, W, SPAWN_Y);
    }

    // Golden Fever shimmer wash across the stage sky
    if (fever) {
      const feverGlow = 0.16 + 0.08 * Math.sin(state.elapsed * 9);
      ctx.fillStyle = `rgba(255, 212, 92, ${feverGlow.toFixed(2)})`;
      ctx.fillRect(0, 0, W, SPAWN_Y);
    }

    // Twinkling stars
    for (const st of state.stars) {
      const bright = Math.sin(state.elapsed * (fever ? 6.5 : 3.5) + st.phase) > 0.15;
      ctx.fillStyle = bright ? '#fff2bd' : '#a8877c';
      if (st.big && bright) {
        ctx.fillRect(st.x, st.y - 1, 1, 3);
        ctx.fillRect(st.x - 1, st.y, 3, 1);
      } else {
        ctx.fillRect(st.x, st.y, bright ? 2 : 1, bright ? 2 : 1);
      }
    }

    // Crescent moon
    ctx.fillStyle = 'rgba(255, 239, 194, 0.22)';
    ctx.fillRect(194, 10, 22, 22);
    ctx.fillStyle = '#ffefc2';
    ctx.fillRect(199, 14, 13, 13);
    ctx.fillStyle = '#2a2038';
    ctx.fillRect(204, 12, 10, 10);

    // Horizon acacias & pulsing marsh lanterns (bright radiant gold during Fever!)
    drawAcaciaSilhouette(ctx, 54, SPAWN_Y - 4, 24, 14, '#3d2830');
    drawAcaciaSilhouette(ctx, 188, SPAWN_Y - 4, 24, 14, '#3d2830');

    const glowPulse = (fever ? 0.42 : 0.22) + (fever ? 0.14 : 0.08) * Math.sin(state.elapsed * (fever ? 9 : 4.2));
    const glowR = fever ? 22 : 14;
    ctx.save();
    ctx.fillStyle = `rgba(255, 206, 102, ${glowPulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(39, SPAWN_Y - 17, glowR, 0, Math.PI * 2);
    ctx.arc(W - 39, SPAWN_Y - 17, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const lanternScale = getSpriteScaleForTarget('lantern', 32, 1);
    renderSpriteCentered(ctx, 'lantern', 39, SPAWN_Y - 17, lanternScale, false);
    renderSpriteCentered(ctx, 'lantern', W - 39, SPAWN_Y - 17, lanternScale, true);

    // Swaying reeds on beat
    const reedScale = getSpriteScaleForTarget('reed_left', 82, 2);
    const sway = Math.round(Math.sin(state.elapsed * (Math.PI / beat)) * (fever ? 3 : 2));
    renderSpriteCentered(ctx, 'reed_left', 16 + sway, 54, reedScale, false);
    renderSpriteCentered(ctx, 'reed_right', W - 16 - sway, 54, reedScale, false);

    // 2. Player's Stage Shoebill bobbing to beat — spreads wings in ¡MODO FIEBRE!
    const idleKey = resolveBirdPoseKey(birdPrefix, 'idle');
    const birdScale = getSpriteScaleForTarget(idleKey, 88, 2);
    const birdCached = typeof getSpriteCanvas === 'function' ? getSpriteCanvas(idleKey) : null;
    const birdHalfH = birdCached ? Math.round((birdCached.height * birdScale) / 2) : 28;
    const beatPhase = (state.elapsed / beat) % 1;
    const beatBounce = beatPhase < 0.25 ? Math.round((1 - beatPhase / 0.25) * (fever ? 6 : 4)) : 0;
    const birdX = W / 2;
    const birdY = SPAWN_Y - 3 - birdHalfH - beatBounce;

    // Clatter shockwaves
    for (const wv of state.waves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, wv.life / wv.maxLife);
      ctx.strokeStyle = wv.color;
      ctx.lineWidth = fever ? 3 : 2;
      ctx.beginPath();
      ctx.arc(birdX, birdY + 4, wv.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    let birdPose = 'idle';
    if (fever && beatPhase < 0.45) {
      birdPose = 'wings';
    } else if (state.clatterTimer > 0) {
      birdPose = Math.floor(state.elapsed * 26) % 2 === 0 ? 'clatter1' : 'clatter2';
    } else if (beatBounce > 1) {
      birdPose = 'bow';
    }
    const birdKey = resolveBirdPoseKey(birdPrefix, birdPose);
    const drawnBird = renderSpriteCentered(ctx, birdKey, birdX, birdY, birdScale, false);
    if (activeHatKey) {
      const hatScale = getSpriteScaleForTarget(activeHatKey, 22, 1);
      const hatOffsetX = Math.round(drawnBird.width * 0.16);
      const hatOffsetY = Math.round(drawnBird.height * 0.42);
      renderSpriteCentered(ctx, activeHatKey, birdX - hatOffsetX, birdY - hatOffsetY, hatScale, false);
    }

    // ¡MODO FIEBRE! ribbon badge
    if (fever) {
      ctx.fillStyle = 'rgba(138, 52, 24, 0.9)';
      ctx.fillRect(64, 5, 112, 13);
      ctx.strokeStyle = '#ffe680';
      ctx.strokeRect(64.5, 5.5, 111, 12);
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff5bd';
      ctx.fillText('★ ¡MODO FIEBRE! ★', W / 2, 14);
    }

    // 3. Stage divider + 3 bamboo lanes
    ctx.fillStyle = fever ? '#ffe680' : '#e8be78';
    ctx.fillRect(0, SPAWN_Y - 3, W, 2);
    ctx.fillStyle = '#b87e34';
    ctx.fillRect(0, SPAWN_Y - 1, W, 2);
    ctx.fillStyle = '#5c3b23';
    ctx.fillRect(0, SPAWN_Y + 1, W, 2);
    ctx.fillStyle = '#241811';
    ctx.fillRect(0, SPAWN_Y + 3, W, H - SPAWN_Y - 3);

    for (let i = 0; i < 3; i++) {
      const lx = LANE_XS[i];
      const laneLeft = lx - 30;
      const laneW = 60;

      ctx.fillStyle = i === 1 ? '#34241b' : '#2b1d16';
      ctx.fillRect(laneLeft, SPAWN_Y + 3, laneW, H - SPAWN_Y - 3);

      if (state.laneFlash[i] > 0) {
        const a = (state.laneFlash[i] / 0.2) * (fever ? 0.36 : 0.28);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = LANE_COLORS[i];
        ctx.fillRect(laneLeft + 3, SPAWN_Y + 3, laneW - 6, HIT_Y - SPAWN_Y + 10);
        ctx.restore();
      }

      ctx.fillStyle = fever ? '#a87c45' : '#7d5b3b';
      ctx.fillRect(laneLeft, SPAWN_Y + 3, 2, H - SPAWN_Y - 3);
      ctx.fillRect(laneLeft + laneW - 2, SPAWN_Y + 3, 2, H - SPAWN_Y - 3);
      ctx.fillStyle = fever ? '#ffe08a' : '#a87d52';
      for (let ny = SPAWN_Y + 20; ny < H - 10; ny += 34) {
        ctx.fillRect(laneLeft, ny, 2, 2);
        ctx.fillRect(laneLeft + laneW - 2, ny, 2, 2);
      }

      ctx.fillStyle = '#4a3423';
      ctx.fillRect(lx - 1, SPAWN_Y + 6, 2, HIT_Y - SPAWN_Y - 12);
    }

    // Scrolling beat measure bars
    const firstBeatIdx = Math.max(0, Math.floor((state.elapsed - 0.3) / beat));
    const lastBeatIdx = Math.ceil((state.elapsed + TRAVEL_TIME) / beat);
    ctx.fillStyle = fever ? 'rgba(255, 224, 130, 0.28)' : 'rgba(242, 206, 136, 0.19)';
    for (let b = firstBeatIdx; b <= lastBeatIdx; b++) {
      const tHit = b * beat;
      const progress = 1 - (tHit - state.elapsed) / TRAVEL_TIME;
      if (progress >= 0 && progress <= 1.05) {
        const y = Math.round(SPAWN_Y + 3 + progress * (HIT_Y - SPAWN_Y - 3));
        ctx.fillRect(16, y, W - 32, 1);
      }
    }

    // 4. Glowing brass-amber hit line bar & lane receptors
    ctx.fillStyle = fever ? '#e8b044' : '#c9934b';
    ctx.fillRect(14, HIT_Y - 3, W - 28, 6);
    ctx.fillStyle = fever ? '#fff7c4' : '#ffebb8';
    ctx.fillRect(16, HIT_Y - 1, W - 32, 2);

    for (let i = 0; i < 3; i++) {
      const lx = LANE_XS[i];
      const activeHit = state.laneHitFlash[i] > 0;
      const pressed = state.laneFlash[i] > 0;
      const r = activeHit ? 18 : pressed ? 16 : 14;

      if (activeHit || pressed) {
        ctx.save();
        ctx.globalAlpha = activeHit ? 0.38 : 0.2;
        ctx.fillStyle = fever ? '#ffe680' : LANE_COLORS[i];
        ctx.beginPath();
        ctx.arc(lx, HIT_Y, r + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = activeHit ? LANE_COLORS[i] : '#3a271c';
      ctx.beginPath();
      ctx.arc(lx, HIT_Y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = LANE_COLORS[i];
      ctx.lineWidth = pressed || activeHit ? 3 : 2;
      ctx.beginPath();
      ctx.arc(lx, HIT_Y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f2dfc0';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(LANE_NAMES[i], lx, HIT_Y + 29);
    }

    // Shimmering concentric Fever/Golden hit rings
    for (const lr of state.laneRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, lr.life / lr.maxLife);
      ctx.strokeStyle = lr.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lr.x, lr.y, lr.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Falling notes (fireflies, musical notes, and 2x Golden Star Notes)
    const fireflyBaseScale = getSpriteScaleForTarget('firefly', 28, 2);
    const noteBaseScale = getSpriteScaleForTarget('note', 28, 2);
    for (const n of state.notes) {
      if (n.judged) continue;
      const timeUntilHit = n.hitTime - state.elapsed;
      if (timeUntilHit > TRAVEL_TIME || timeUntilHit < -GOOD_WIN) continue;

      const progress = 1 - timeUntilHit / TRAVEL_TIME;
      const ny = SPAWN_Y + 3 + progress * (HIT_Y - SPAWN_Y - 3);
      const lx = LANE_XS[n.lane];
      const nearZone = Math.abs(timeUntilHit) <= GOOD_WIN;

      ctx.fillStyle = n.golden ? 'rgba(255, 238, 128, 0.55)' : 'rgba(255, 232, 160, 0.28)';
      ctx.fillRect(lx - 1, Math.round(ny - 18), 2, 10);

      ctx.save();
      ctx.globalAlpha = n.golden ? 0.68 : nearZone ? 0.58 : 0.32;
      ctx.fillStyle = n.golden ? '#ffe66b' : LANE_COLORS[n.lane];
      ctx.beginPath();
      ctx.arc(lx, Math.round(ny), n.golden ? 17 : nearZone ? 16 : 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (n.golden) {
        // Golden star ring + sparkle sprite overlay
        ctx.strokeStyle = '#fff9d1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, Math.round(ny), 14, 0, Math.PI * 2);
        ctx.stroke();
        renderSpriteCentered(ctx, 'sparkle', lx, ny, nearZone ? 3 : 2, false);
      } else {
        const scale =
          n.kind === 'firefly'
            ? nearZone
              ? Math.min(3, fireflyBaseScale + 1)
              : fireflyBaseScale
            : noteBaseScale;
        renderSpriteCentered(ctx, n.kind, lx, ny, scale, false);
      }
    }

    // 6. Burst particles
    for (const pt of state.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // 7. Floating judgment text
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    for (const fl of state.floats) {
      const alpha = Math.min(1, fl.life / (fl.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#241811';
      ctx.fillText(fl.text, Math.round(fl.x) + 1, Math.round(fl.y) + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, Math.round(fl.x), Math.round(fl.y));
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(ts) {
    if (state.destroyed) return;
    if (!lastTs) lastTs = ts;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!document.hidden) {
      const dt = Math.min(0.05, Math.max(0, rawDt));
      update(dt);
      render();
    }
    if (!state.destroyed) {
      rafId = requestAnimationFrame(loop);
    }
  }

  const padHandlers = padEls.map((el, idx) => {
    const fn = (e) => {
      e.preventDefault();
      triggerLane(idx);
    };
    el.addEventListener('pointerdown', fn);
    return { el, fn };
  });

  const onCanvasPointer = (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const lane = relX < 1 / 3 ? 0 : relX < 2 / 3 ? 1 : 2;
    triggerLane(lane);
  };

  const onKeyDown = (e) => {
    if (state.finished || state.destroyed) return;
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === '1' || k === 'a' || e.key === 'ArrowLeft') {
      e.preventDefault();
      triggerLane(0);
    } else if (k === '2' || k === 's' || e.key === 'ArrowDown') {
      e.preventDefault();
      triggerLane(1);
    } else if (k === '3' || k === 'd' || e.key === 'ArrowRight') {
      e.preventDefault();
      triggerLane(2);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onExit();
    }
  };

  canvas.addEventListener('pointerdown', onCanvasPointer);
  window.addEventListener('keydown', onKeyDown);

  updateHud();
  render();
  rafId = requestAnimationFrame(loop);

  return () => {
    state.destroyed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    for (const t of padTimers) clearTimeout(t);
    for (const { el, fn } of padHandlers) {
      el.removeEventListener('pointerdown', fn);
    }
    canvas.removeEventListener('pointerdown', onCanvasPointer);
    window.removeEventListener('keydown', onKeyDown);
  };
}

// ============================================================================
// GAME 3: VUELO TÉRMICO (GLIDER) — v3 NEW 240x270 Cozy 25s Vertical Flight
// ============================================================================
function mountGliderGame({ mountEl, store, audio, onReplay, onExit, onCompleteReturn }) {
  const W = CANVAS_W;
  const H = CANVAS_H;
  const BIRD_X = 62;
  const HORIZON_Y = 216;

  const root = document.createElement('div');
  root.className = 'mg-root';
  root.dataset.minigame = 'glider';

  const hud = document.createElement('div');
  hud.className = 'mg-hud';
  hud.innerHTML = `
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="score">PTS 0</span>
      <span class="mg-pill mg-pill--gold" data-hud="fish">🐟 0</span>
    </div>
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="timer">${ROUND_DURATION_SEC}s</span>
      <span class="mg-pill mg-pill--combo" data-hud="combo">COMBO x1</span>
    </div>
  `;

  const timerTrack = document.createElement('div');
  timerTrack.className = 'mg-timer-track';
  const timerFill = document.createElement('div');
  timerFill.className = 'mg-timer-fill';
  timerTrack.appendChild(timerFill);

  const stageWrap = document.createElement('div');
  stageWrap.className = 'mg-stage-wrap';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.className = 'mg-canvas mg-canvas--glider';
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  stageWrap.appendChild(canvas);

  const controls = document.createElement('div');
  controls.className = 'mg-controls';
  const glideBtn = document.createElement('button');
  glideBtn.type = 'button';
  glideBtn.className = 'mg-strike-btn mg-strike-btn--glide';
  glideBtn.dataset.action = 'glide';
  glideBtn.textContent = '🦅 ¡PLANEAR ARRIBA!';

  const hint = document.createElement('p');
  hint.className = 'mg-hint';
  hint.textContent = 'Mantén pulsado para subir · Suelta para bajar · Evita nubes';
  controls.append(glideBtn, hint);

  root.append(hud, timerTrack, stageWrap, controls);
  mountEl.appendChild(root);

  const scoreEl = hud.querySelector('[data-hud="score"]');
  const comboEl = hud.querySelector('[data-hud="combo"]');
  const fishEl = hud.querySelector('[data-hud="fish"]');
  const timerEl = hud.querySelector('[data-hud="timer"]');

  const skyBackdrop = createBayerGradientCanvas(W, HORIZON_Y, [
    [0.0, '#c2694c'],
    [0.3, '#df935b'],
    [0.65, '#f2be74'],
    [1.0, '#fae0a2'],
  ]);
  const riverBackdrop = createBayerGradientCanvas(W, H - HORIZON_Y, [
    [0.0, '#5c7f54'],
    [0.34, '#2f6b6c'],
    [1.0, '#1e4a50'],
  ]);

  const birdPrefix = getBirdStagePrefix(store);
  const activeHatKey = getHatSpriteKey(store);

  const state = {
    elapsed: 0,
    score: 0,
    fishEarned: 0,
    catches: 0,
    ringsCleared: 0,
    combo: 0,
    maxCombo: 0,
    finished: false,
    destroyed: false,
    holding: false,
    birdY: 118,
    birdVy: 0,
    flapAnimTimer: 0,
    flapSoundCooldown: 0,
    invulnTimer: 0,
    boostTimer: 0,
    shakeTimer: 0,
    ringSpawnTimer: 1.6,
    pickupSpawnTimer: 1.0,
    stormSpawnTimer: 2.2,
    scrollX: 0,
    rings: [{ x: 176, y: 112, cleared: false }],
    pickups: [
      { x: 214, y: 120, baseY: 120, phase: 0.4, kind: 'firefly', collected: false },
    ],
    storms: [{ x: 246, y: 64, phase: 1.1, hit: false }],
    particles: [],
    floats: [],
    cloudsFar: [
      { x: 24, y: 26, w: 46, speed: 18 },
      { x: 120, y: 46, w: 38, speed: 14 },
      { x: 204, y: 22, w: 50, speed: 20 },
    ],
    cloudsNear: [
      { x: 58, y: 76, w: 42, speed: 34 },
      { x: 176, y: 98, w: 36, speed: 30 },
    ],
    acacias: [26, 98, 168, 232],
    windStreaks: Array.from({ length: 10 }, (_, i) => ({
      x: (i * 29) % W,
      y: 18 + ((i * 21) % 175),
      len: 10 + (i % 3) * 6,
      speed: 75 + (i % 4) * 18,
    })),
  };

  let rafId = null;
  let lastTs = 0;

  function updateHud() {
    scoreEl.textContent = `PTS ${state.score}`;
    fishEl.textContent = `🐟 ${state.fishEarned}`;
    const remaining = Math.max(0, ROUND_DURATION_SEC - state.elapsed);
    const secs = Math.ceil(remaining);
    timerEl.textContent = `${secs}s`;
    timerEl.classList.toggle('mg-pill--danger', secs <= 5);

    const pct = Math.max(0, Math.min(100, (remaining / ROUND_DURATION_SEC) * 100));
    timerFill.style.width = `${pct.toFixed(1)}%`;
    timerFill.classList.toggle('is-warn', remaining <= 10 && remaining > 5);
    timerFill.classList.toggle('is-low', remaining <= 5);

    const displayCombo = Math.max(1, state.combo);
    comboEl.textContent = `COMBO x${displayCombo}`;
    comboEl.classList.toggle('is-warm', state.combo >= 2 && state.combo < 5);
    comboEl.classList.toggle('is-hot', state.combo >= 5);
  }

  function addFloat(text, x, y, color) {
    state.floats.push({ text, x, y, vy: -26, life: 0.9, maxLife: 0.9, color });
  }

  function addSparkles(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 22 + Math.random() * 48;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd - 22,
        vy: Math.sin(a) * spd,
        size: Math.random() > 0.4 ? 3 : 2,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: colors[i % colors.length],
      });
    }
  }

  function setHolding(next) {
    if (state.finished || state.destroyed) return;
    if (next && !state.holding) {
      safeAudio(audio, 'unlock');
      state.flapAnimTimer = 0.22;
      if (state.flapSoundCooldown <= 0) {
        safeAudio(audio, 'playWingFlap');
        state.flapSoundCooldown = 0.26;
      }
      // Subtle upward wing-beat feather puff
      state.particles.push({
        x: BIRD_X - 10,
        y: state.birdY + 6,
        vx: -46,
        vy: 14,
        size: 3,
        life: 0.4,
        maxLife: 0.4,
        color: '#fff4cf',
      });
    }
    state.holding = next;
    glideBtn.classList.toggle('is-pressed', next);
  }

  function finishRound() {
    if (state.finished || state.destroyed) return;
    state.finished = true;
    state.holding = false;
    glideBtn.classList.remove('is-pressed');
    state.elapsed = ROUND_DURATION_SEC;
    updateHud();

    const finalFish = state.fishEarned > 0 ? state.fishEarned : state.score > 0 ? 2 : 0;
    const prevBest = store?.getState?.()?.bestGliderScore ?? 0;
    const isNewRecord = state.score > prevBest && state.score > 0;
    const summaryPayload = {
      gameId: 'glider',
      score: state.score,
      fishEarned: finalFish,
      catches: state.catches,
    };

    try {
      store?.applyMinigameResult?.(summaryPayload);
    } catch {
      // Keep summary resilient
    }

    const bestScore = Math.max(prevBest, state.score, store?.getState?.()?.bestGliderScore ?? 0);
    safeAudio(audio, state.score > 0 ? 'playPageUnlock' : 'playBow');

    const summary = {
      ...summaryPayload,
      bestScore,
      isNewRecord,
      maxCombo: state.maxCombo,
      ringsCleared: state.ringsCleared,
      cancelled: false,
    };

    const overlay = createSummaryOverlay({
      title: 'Vuelo Térmico',
      score: state.score,
      fishEarned: finalFish,
      bestScore,
      isNewRecord,
      extraLabel: 'Térmicas',
      extraValue: `${state.ringsCleared} (x${Math.max(1, state.maxCombo)})`,
      onReplay: () => onReplay(),
      onReturn: () => onCompleteReturn(summary),
    });

    root.appendChild(overlay);
  }

  function update(dt) {
    if (state.finished) return;
    state.elapsed += dt;
    if (state.elapsed >= ROUND_DURATION_SEC) {
      finishRound();
      return;
    }

    if (state.flapAnimTimer > 0) state.flapAnimTimer = Math.max(0, state.flapAnimTimer - dt);
    if (state.flapSoundCooldown > 0) state.flapSoundCooldown = Math.max(0, state.flapSoundCooldown - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

    // Smooth, cozy one-thumb vertical gliding physics
    const accel = state.holding ? -290 : 210;
    state.birdVy += accel * dt;
    if (state.holding && state.flapSoundCooldown <= 0 && Math.floor(state.elapsed * 4) !== Math.floor((state.elapsed - dt) * 4)) {
      state.flapAnimTimer = 0.16;
    }
    state.birdVy = Math.max(-112, Math.min(98, state.birdVy));
    state.birdY += state.birdVy * dt;

    // Gentle sky/river cushion bounds (no punishing boundary death!)
    if (state.birdY < 28) {
      state.birdY = 28;
      state.birdVy = Math.max(0, state.birdVy * 0.2);
    } else if (state.birdY > HORIZON_Y - 18) {
      state.birdY = HORIZON_Y - 18;
      state.birdVy = Math.min(0, state.birdVy * 0.2);
    }

    const scrollBoost = state.boostTimer > 0 ? 1.28 : 1;
    const baseScroll = (76 + (state.elapsed / ROUND_DURATION_SEC) * 20) * scrollBoost;
    state.scrollX += baseScroll * dt;

    for (const cl of state.cloudsFar) {
      cl.x -= cl.speed * scrollBoost * dt;
      if (cl.x < -cl.w - 10) cl.x = W + 12;
    }
    for (const cl of state.cloudsNear) {
      cl.x -= cl.speed * scrollBoost * dt;
      if (cl.x < -cl.w - 10) cl.x = W + 16;
    }
    for (let i = 0; i < state.acacias.length; i++) {
      state.acacias[i] -= 28 * scrollBoost * dt;
      if (state.acacias[i] < -26) state.acacias[i] = W + 24 + Math.random() * 20;
    }
    for (const ws of state.windStreaks) {
      ws.x -= ws.speed * scrollBoost * dt;
      if (ws.x < -ws.len) {
        ws.x = W + Math.random() * 20;
        ws.y = 18 + Math.random() * 180;
      }
    }

    // Spawn Golden Thermal Updraft Rings
    state.ringSpawnTimer -= dt;
    if (state.ringSpawnTimer <= 0) {
      const ry = 54 + Math.random() * 116;
      state.rings.push({ x: W + 24, y: ry, cleared: false });
      state.ringSpawnTimer = 2.0 + Math.random() * 0.7;
    }

    // Spawn Collectible Golden Fireflies & Flying Lungfish
    state.pickupSpawnTimer -= dt;
    if (state.pickupSpawnTimer <= 0) {
      const py = 40 + Math.random() * 144;
      const kind = Math.random() < 0.52 ? 'firefly' : 'fish_golden';
      state.pickups.push({
        x: W + 18,
        y: py,
        baseY: py,
        phase: Math.random() * Math.PI * 2,
        kind,
        collected: false,
      });
      state.pickupSpawnTimer = 1.15 + Math.random() * 0.55;
    }

    // Spawn Storm Clouds (forgiving obstacle!)
    state.stormSpawnTimer -= dt;
    if (state.stormSpawnTimer <= 0) {
      const sy = 42 + Math.random() * 136;
      state.storms.push({
        x: W + 28,
        y: sy,
        phase: Math.random() * Math.PI * 2,
        hit: false,
      });
      const progress = state.elapsed / ROUND_DURATION_SEC;
      state.stormSpawnTimer = 2.55 - progress * 0.65 + Math.random() * 0.55;
    }

    // Update & check Thermal Rings
    for (const rg of state.rings) {
      rg.x -= baseScroll * dt;
      if (!rg.cleared && Math.abs(rg.x - BIRD_X) < 18 && Math.abs(rg.y - state.birdY) < 28) {
        rg.cleared = true;
        state.ringsCleared += 1;
        state.combo += 1;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        const pts = 15 + Math.min(state.combo - 1, 5) * 3;
        state.score += pts;
        state.boostTimer = 0.7;
        state.birdVy = Math.min(state.birdVy, -42); // Gentle warm updraft lift!

        safeAudio(audio, 'playPerfect');
        addSparkles(rg.x, rg.y, 12, ['#ffe680', '#fff7d4', '#f2a852']);
        addFloat(`+${pts} ¡TÉRMICA!`, BIRD_X + 18, state.birdY - 18, '#ffe680');
        if (state.combo >= 2) {
          comboEl.classList.remove('is-pop');
          void comboEl.offsetWidth;
          comboEl.classList.add('is-pop');
        }
      }
    }
    state.rings = state.rings.filter((r) => r.x > -34);

    // Update & check Collectible Fish / Fireflies
    for (const pk of state.pickups) {
      pk.x -= baseScroll * 0.94 * dt;
      pk.phase += dt * 4.5;
      pk.y = pk.baseY + Math.sin(pk.phase) * 6;
      if (!pk.collected && Math.abs(pk.x - BIRD_X) < 22 && Math.abs(pk.y - state.birdY) < 22) {
        pk.collected = true;
        state.combo += 1;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        state.score += 10;
        state.fishEarned += 2;
        state.catches += 1;

        safeAudio(audio, 'playCatch');
        addSparkles(pk.x, pk.y, 9, ['#ffe885', '#c8f5b0', '#fff9de']);
        addFloat('+10 +2🐟', BIRD_X + 14, state.birdY - 14, '#c8f5b0');
        if (state.combo >= 2) {
          comboEl.classList.remove('is-pop');
          void comboEl.offsetWidth;
          comboEl.classList.add('is-pop');
        }
      }
    }
    state.pickups = state.pickups.filter((p) => !p.collected && p.x > -28);

    // Update & check Storm Clouds (forgiving bump: loses combo + 1.1s blink invulnerability)
    for (const st of state.storms) {
      st.x -= baseScroll * 1.06 * dt;
      st.phase += dt * 3;
      if (
        !st.hit &&
        state.invulnTimer <= 0 &&
        Math.abs(st.x - BIRD_X) < 22 &&
        Math.abs(st.y - state.birdY) < 20
      ) {
        st.hit = true;
        state.combo = 0;
        state.invulnTimer = 1.1;
        state.shakeTimer = 0.24;
        state.birdVy = st.y > state.birdY ? -45 : 45;

        safeAudio(audio, 'playMiss');
        addSparkles(st.x, st.y, 10, ['#a28ec9', '#ffe56b', '#d97a6c']);
        addFloat('¡TORMENTA!', BIRD_X + 12, state.birdY - 16, '#ffb29c');
      }
    }
    state.storms = state.storms.filter((s) => s.x > -36);

    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);

    for (const fl of state.floats) {
      fl.life -= dt;
      fl.y += fl.vy * dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);

    updateHud();
  }

  function render() {
    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = Math.ceil((state.shakeTimer / 0.24) * 3);
      ctx.translate(
        Math.round((Math.random() - 0.5) * mag * 2),
        Math.round((Math.random() - 0.5) * mag * 2)
      );
    }

    // 1. Ordered 4x4 Bayer-dithered golden savanna sky
    if (skyBackdrop) {
      ctx.drawImage(skyBackdrop, 0, 0);
    } else {
      ctx.fillStyle = '#e59c5e';
      ctx.fillRect(0, 0, W, HORIZON_Y);
    }

    // Warm golden sun
    ctx.fillStyle = 'rgba(255, 240, 190, 0.28)';
    ctx.fillRect(172, 16, 36, 36);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(180, 24, 20, 20);
    ctx.fillStyle = '#fff9de';
    ctx.fillRect(184, 28, 12, 12);

    // Parallax far clouds
    for (const cl of state.cloudsFar) {
      const cx = Math.round(cl.x);
      ctx.fillStyle = 'rgba(255, 242, 210, 0.62)';
      ctx.fillRect(cx, cl.y, cl.w, 7);
      ctx.fillRect(cx + 8, cl.y - 4, cl.w - 16, 4);
    }

    // Parallax near clouds
    for (const cl of state.cloudsNear) {
      const cx = Math.round(cl.x);
      ctx.fillStyle = 'rgba(255, 248, 224, 0.8)';
      ctx.fillRect(cx, cl.y, cl.w, 8);
      ctx.fillRect(cx + 7, cl.y - 5, cl.w - 14, 5);
      ctx.fillStyle = 'rgba(229, 158, 102, 0.45)';
      ctx.fillRect(cx + 2, cl.y + 7, cl.w - 4, 2);
    }

    // Distant African savanna horizon + scrolling river below
    if (riverBackdrop) {
      ctx.drawImage(riverBackdrop, 0, HORIZON_Y);
    } else {
      ctx.fillStyle = '#2f6b6c';
      ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);
    }

    // Scrolling distant acacias along savanna ridge
    for (const ax of state.acacias) {
      drawAcaciaSilhouette(ctx, Math.round(ax), HORIZON_Y + 4, 26, 15, '#594838');
    }

    // Shimmering river reflections passing below
    ctx.fillStyle = 'rgba(248, 214, 138, 0.45)';
    for (let i = 0; i < 10; i++) {
      const rx = ((i * 34 - Math.round(state.scrollX * 0.7)) % (W + 24) + (W + 24)) % (W + 24) - 12;
      const ry = HORIZON_Y + 22 + (i % 3) * 10;
      ctx.fillRect(rx, ry, 14, 2);
    }

    // Crisp wind streaks
    ctx.fillStyle = state.boostTimer > 0 ? 'rgba(255, 242, 178, 0.55)' : 'rgba(255, 246, 220, 0.3)';
    for (const ws of state.windStreaks) {
      ctx.fillRect(Math.round(ws.x), Math.round(ws.y), ws.len, 1);
    }

    // 2. Golden Thermal Updraft Rings (back half + rising warm air motes)
    for (const rg of state.rings) {
      const rx = Math.round(rg.x);
      const ry = Math.round(rg.y);
      // Soft rising thermal column beneath ring
      ctx.fillStyle = rg.cleared ? 'rgba(255, 244, 176, 0.16)' : 'rgba(255, 212, 112, 0.14)';
      ctx.fillRect(rx - 7, ry + 18, 14, HORIZON_Y - ry - 14);

      ctx.strokeStyle = rg.cleared ? '#fff8d4' : '#ffe270';
      ctx.lineWidth = rg.cleared ? 2 : 3;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 10, 24, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fff9de';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 6, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Collectible Golden Fireflies / Flying Fish
    const fireflyScale = getSpriteScaleForTarget('firefly', 22, 2);
    const fishScale = getSpriteScaleForTarget('fish_golden', 32, 1);
    for (const pk of state.pickups) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffe878';
      ctx.beginPath();
      ctx.arc(Math.round(pk.x), Math.round(pk.y), 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const sc = pk.kind === 'firefly' ? fireflyScale : fishScale;
      renderSpriteCentered(ctx, pk.kind, pk.x, pk.y, sc, pk.kind === 'fish_golden');
    }

    // 4. Storm Clouds (cloud_storm)
    const stormScale = getSpriteScaleForTarget('cloud_storm', 46, 2);
    for (const st of state.storms) {
      const sx = Math.round(st.x);
      const sy = Math.round(st.y + Math.sin(st.phase) * 3);
      renderSpriteCentered(ctx, 'cloud_storm', sx, sy, stormScale, false);
    }

    // 5. Soaring Shoebill (actual stage wing sprite, blinking gently if invulnerable)
    const blinkHide = state.invulnTimer > 0 && Math.floor(state.elapsed * 18) % 2 === 0;
    if (!blinkHide) {
      const pose =
        state.holding || state.flapAnimTimer > 0 || Math.floor(state.elapsed * 5) % 2 === 0
          ? 'wings'
          : 'idle';
      const birdKey = resolveBirdPoseKey(birdPrefix, pose);
      const birdScale = getSpriteScaleForTarget(birdKey, 56, 1);
      const tiltOffset = Math.round(state.birdVy * 0.03);

      // Subtle warm speed trail behind wings during thermal boost
      if (state.boostTimer > 0) {
        ctx.fillStyle = 'rgba(255, 236, 150, 0.55)';
        ctx.fillRect(BIRD_X - 32, Math.round(state.birdY - 6), 18, 2);
        ctx.fillRect(BIRD_X - 28, Math.round(state.birdY + 6), 14, 2);
      }

      const drawn = renderSpriteCentered(ctx, birdKey, BIRD_X, Math.round(state.birdY + tiltOffset), birdScale, false);
      if (activeHatKey) {
        const hatScale = getSpriteScaleForTarget(activeHatKey, 18, 1);
        renderSpriteCentered(
          ctx,
          activeHatKey,
          BIRD_X - Math.round(drawn.width * 0.12),
          Math.round(state.birdY + tiltOffset - drawn.height * 0.4),
          hatScale,
          false
        );
      }
    }

    // 6. Particles
    for (const pt of state.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // 7. Floating pixel text
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    for (const fl of state.floats) {
      const alpha = Math.min(1, fl.life / (fl.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#2b1d15';
      ctx.fillText(fl.text, Math.round(fl.x) + 1, Math.round(fl.y) + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, Math.round(fl.x), Math.round(fl.y));
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(ts) {
    if (state.destroyed) return;
    if (!lastTs) lastTs = ts;
    const rawDt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!document.hidden) {
      const dt = Math.min(0.05, Math.max(0, rawDt));
      update(dt);
      render();
    }
    if (!state.destroyed) {
      rafId = requestAnimationFrame(loop);
    }
  }

  const onHoldStart = (e) => {
    e.preventDefault();
    setHolding(true);
  };
  const onHoldEnd = () => {
    setHolding(false);
  };

  const onKeyDown = (e) => {
    if (state.finished || state.destroyed) return;
    if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
      e.preventDefault();
      setHolding(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onExit();
    }
  };

  const onKeyUp = (e) => {
    if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
      setHolding(false);
    }
  };

  glideBtn.addEventListener('pointerdown', onHoldStart);
  canvas.addEventListener('pointerdown', onHoldStart);
  window.addEventListener('pointerup', onHoldEnd);
  window.addEventListener('pointercancel', onHoldEnd);
  window.addEventListener('blur', onHoldEnd);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  updateHud();
  render();
  rafId = requestAnimationFrame(loop);

  return () => {
    state.destroyed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    glideBtn.removeEventListener('pointerdown', onHoldStart);
    canvas.removeEventListener('pointerdown', onHoldStart);
    window.removeEventListener('pointerup', onHoldEnd);
    window.removeEventListener('pointercancel', onHoldEnd);
    window.removeEventListener('blur', onHoldEnd);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}

// ============================================================================
// PUBLIC MANAGER FACTORY
// ============================================================================
export function createMinigameManager(mountEl, store, audio, onFinish) {
  ensureStyles();

  let active = false;
  let currentGameId = null;
  let cleanupCurrent = null;

  function teardownCurrent() {
    if (typeof cleanupCurrent === 'function') {
      try {
        cleanupCurrent();
      } finally {
        cleanupCurrent = null;
      }
    }
    active = false;
    currentGameId = null;
    if (mountEl) {
      mountEl.innerHTML = '';
    }
  }

  function close() {
    const wasActive = active;
    teardownCurrent();
    if (wasActive) {
      safeAudio(audio, 'syncWithState');
    }
  }

  function open(gameId) {
    if (!mountEl) return;
    teardownCurrent();

    const resolvedId =
      gameId === 'rhythm' ? 'rhythm' : gameId === 'glider' ? 'glider' : 'fishing';
    active = true;
    currentGameId = resolvedId;

    safeAudio(audio, 'setMusicMood', 'minigame');

    const handleReplay = () => {
      open(resolvedId);
    };

    const handleExit = () => {
      const id = currentGameId;
      close();
      if (typeof onFinish === 'function') {
        onFinish({ gameId: id, cancelled: true });
      }
    };

    const handleCompleteReturn = (summary) => {
      close();
      if (typeof onFinish === 'function') {
        onFinish(summary);
      }
    };

    if (resolvedId === 'rhythm') {
      cleanupCurrent = mountRhythmGame({
        mountEl,
        store,
        audio,
        onReplay: handleReplay,
        onExit: handleExit,
        onCompleteReturn: handleCompleteReturn,
      });
    } else if (resolvedId === 'glider') {
      cleanupCurrent = mountGliderGame({
        mountEl,
        store,
        audio,
        onReplay: handleReplay,
        onExit: handleExit,
        onCompleteReturn: handleCompleteReturn,
      });
    } else {
      cleanupCurrent = mountFishingGame({
        mountEl,
        store,
        audio,
        onReplay: handleReplay,
        onExit: handleExit,
        onCompleteReturn: handleCompleteReturn,
      });
    }
  }

  function isActive() {
    return active;
  }

  return {
    open,
    close,
    isActive,
  };
}
