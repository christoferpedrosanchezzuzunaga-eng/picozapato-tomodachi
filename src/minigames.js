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

    .mg-canvas--fishing {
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

    .mg-strike-btn:active,
    .mg-strike-btn.is-pressed {
      transform: translateY(3px);
      box-shadow: 0 1px 0 #592313;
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
      font-size: 16px;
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

  if (key.startsWith('adult_')) {
    const isBow = key === 'adult_bow';
    const isClatter = key === 'adult_clatter_1' || key === 'adult_clatter_2';
    const clatterOpen = key === 'adult_clatter_2';
    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-7 * s, -6 * s, 14 * s, 16 * s);
    ctx.fillStyle = '#688296';
    ctx.fillRect(-6 * s, -5 * s, 12 * s, 14 * s);
    ctx.fillStyle = '#8fa9bc';
    ctx.fillRect(-4 * s, -3 * s, 8 * s, 10 * s);
    const headY = isBow ? -2 * s : -12 * s;
    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-6 * s, headY - 1 * s, 12 * s, 9 * s);
    ctx.fillStyle = '#7b96aa';
    ctx.fillRect(-5 * s, headY, 10 * s, 7 * s);
    ctx.fillStyle = '#536c7e';
    ctx.fillRect(-3 * s, headY - 3 * s, 2 * s, 2 * s);
    ctx.fillRect(0, headY - 4 * s, 2 * s, 3 * s);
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
  // Trunk
  ctx.fillRect(x - 2, groundY - height, 4, height);
  ctx.fillRect(x - 5, groundY - Math.round(height * 0.65), 4, 2);
  ctx.fillRect(x + 2, groundY - Math.round(height * 0.72), 4, 2);
  // Flat-topped canopy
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
// GAME 1: CAZADOR ESTATUA (FISHING) — 240x270 16-bit
// ============================================================================
function mountFishingGame({ mountEl, store, audio, onReplay, onExit, onCompleteReturn }) {
  const W = CANVAS_W;
  const H = CANVAS_H;
  const SKY_H = 88;
  const WATER_Y = 92;
  const STRIKE_X = 120;
  const STRIKE_Y = 178;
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
  hint.textContent = 'Espera quieto · Atrapa peces · Evita las ramas';
  controls.append(strikeBtn, hint);

  root.append(hud, timerTrack, stageWrap, controls);
  mountEl.appendChild(root);

  const scoreEl = hud.querySelector('[data-hud="score"]');
  const comboEl = hud.querySelector('[data-hud="combo"]');
  const fishEl = hud.querySelector('[data-hud="fish"]');
  const timerEl = hud.querySelector('[data-hud="timer"]');

  // Pre-baked 4x4 Bayer-dithered golden-hour sky & warm teal water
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

  const state = {
    elapsed: 0,
    score: 0,
    fishEarned: 0,
    catches: 0,
    combo: 0,
    maxCombo: 0,
    finished: false,
    destroyed: false,
    spawnTimer: 0.15,
    goldenSpawned: 0,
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
      y: WATER_Y + 10 + ((i * 23) % (H - WATER_Y - 18)),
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
  const activeHatKey = getHatSpriteKey(store);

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

  function flashButton(cls) {
    strikeBtn.classList.remove('is-catch', 'is-penalty');
    if (cls) strikeBtn.classList.add(cls);
    clearTimeout(btnFlashTimeout);
    btnFlashTimeout = setTimeout(() => {
      strikeBtn.classList.remove('is-catch', 'is-penalty', 'is-pressed');
    }, 200);
  }

  function addFloat(text, x, y, color = '#fff7d6') {
    state.floats.push({ text, x, y, vy: -32, life: 0.95, maxLife: 0.95, color });
  }

  function addRipple(x, y, maxR = 34, color = '#f2cf88') {
    state.ripples.push({ x, y, r: 5, maxR, life: 0.58, maxLife: 0.58, color });
  }

  function addSplash(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI + Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 68;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 28,
        gravity: 140,
        size: Math.random() > 0.45 ? 3 : 2,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color: colors[i % colors.length],
      });
    }
  }

  function spawnEntity(initialNear = false) {
    const progress = state.elapsed / ROUND_DURATION_SEC;
    const fromLeft = Math.random() < 0.5;
    const lanes = [160, 178, 196];
    const baseY = lanes[Math.floor(Math.random() * lanes.length)];

    let type = 'fish_lung';
    const roll = Math.random();
    const forceGolden =
      !initialNear &&
      ((state.elapsed > 7 && state.goldenSpawned === 0) ||
        (state.elapsed > 16 && state.goldenSpawned < 2));

    if (initialNear) {
      type = 'fish_lung';
    } else if (forceGolden || roll < 0.16) {
      type = 'fish_golden';
      state.goldenSpawned += 1;
    } else if (roll < 0.41) {
      type = 'twig';
    } else {
      type = 'fish_lung';
    }

    const startX = initialNear ? (fromLeft ? 34 : W - 34) : (fromLeft ? -24 : W + 24);
    const speedBase =
      type === 'fish_golden'
        ? 86 + Math.random() * 24
        : type === 'twig'
          ? 35 + Math.random() * 18
          : 48 + Math.random() * 22;
    const speed = speedBase * (1 + progress * 0.25);

    state.entities.push({
      id: state.nextEntityId++,
      type,
      x: startX,
      y: baseY,
      baseY,
      vx: fromLeft ? speed : -speed,
      bobPhase: Math.random() * Math.PI * 2,
      bobAmp: type === 'twig' ? 1.5 : 3.2,
      caught: false,
      sparkleTimer: 0,
      wakeTimer: 0,
    });
  }

  function performStrike() {
    if (state.finished || state.destroyed) return;
    safeAudio(audio, 'unlock');
    if (state.cooldownTimer > 0 || state.stunTimer > 0) return;

    strikeBtn.classList.add('is-pressed');
    state.lungeTimer = state.lungeDuration;
    state.cooldownTimer = 0.28;

    let bestFish = null;
    let bestFishDist = Infinity;
    let hitTwig = null;
    let bestTwigDist = Infinity;

    for (const ent of state.entities) {
      if (ent.caught) continue;
      const dx = Math.abs(ent.x - STRIKE_X);
      const dy = Math.abs(ent.y - STRIKE_Y);
      if (ent.type === 'twig') {
        if (dx <= 29 && dy <= 25 && dx < bestTwigDist) {
          bestTwigDist = dx;
          hitTwig = ent;
        }
      } else {
        if (dx <= 42 && dy <= 31 && dx < bestFishDist) {
          bestFishDist = dx;
          bestFish = ent;
        }
      }
    }

    const target =
      bestFish && (!hitTwig || bestFishDist <= bestTwigDist + 13)
        ? bestFish
        : hitTwig;

    if (target && target.type !== 'twig') {
      target.caught = true;
      const isGolden = target.type === 'fish_golden';
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const basePts = isGolden ? 25 : 10;
      const comboBonus = state.combo >= 2 ? (state.combo - 1) * 5 : 0;
      const earnedPts = basePts + comboBonus;
      const earnedFish = isGolden ? 5 : 2;

      state.score += earnedPts;
      state.fishEarned += earnedFish;
      state.catches += 1;
      state.lungeResult = isGolden ? 'golden' : 'catch';
      state.celebrateTimer = 0.48;

      safeAudio(audio, 'playCatch');
      if (isGolden || state.combo >= 3) {
        safeAudio(audio, 'playClatter');
      }

      addRipple(target.x, target.y, isGolden ? 44 : 34, isGolden ? '#ffe078' : '#f2cf88');
      addRipple(target.x, target.y, isGolden ? 28 : 20, '#fff7d4');
      addSplash(
        target.x,
        target.y,
        isGolden ? 20 : 13,
        isGolden ? ['#ffe270', '#fff7d4', '#f2a950'] : ['#f5ddb0', '#fff8e3', '#7ec2b4']
      );
      addFloat(
        isGolden ? `+${earnedPts} ¡DORADO!` : `+${earnedPts}`,
        STRIKE_X,
        STRIKE_Y - 18,
        isGolden ? '#ffe680' : '#c8f5b0'
      );
      if (state.combo >= 2) {
        addFloat(`x${state.combo} RACHA`, STRIKE_X, STRIKE_Y - 34, '#ffd266');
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
    state.elapsed += dt;
    if (state.elapsed >= ROUND_DURATION_SEC) {
      finishRound();
      return;
    }

    if (state.lungeTimer > 0) state.lungeTimer = Math.max(0, state.lungeTimer - dt);
    if (state.cooldownTimer > 0) state.cooldownTimer = Math.max(0, state.cooldownTimer - dt);
    if (state.stunTimer > 0) state.stunTimer = Math.max(0, state.stunTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.celebrateTimer > 0) state.celebrateTimer = Math.max(0, state.celebrateTimer - dt);

    for (const cl of state.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > W + 24) cl.x = -cl.w - 12;
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnEntity(state.elapsed < 0.4 && state.entities.length === 0);
      const progress = state.elapsed / ROUND_DURATION_SEC;
      state.spawnTimer = 1.05 - progress * 0.34 + Math.random() * 0.28;
    }

    for (const ent of state.entities) {
      ent.x += ent.vx * dt;
      ent.bobPhase += dt * (ent.type === 'fish_golden' ? 8 : 4.5);
      ent.y = ent.baseY + Math.sin(ent.bobPhase) * ent.bobAmp;

      // Subtle trailing wake ripple behind swimming fish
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
          color: ent.type === 'fish_golden' ? '#ffe885' : 'rgba(245, 224, 178, 0.65)',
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

    // 1. Ordered 4x4 Bayer-dithered golden-hour sky
    if (skyBackdrop) {
      ctx.drawImage(skyBackdrop, 0, 0);
    } else {
      ctx.fillStyle = '#e3a268';
      ctx.fillRect(0, 0, W, SKY_H);
    }

    // Sunset sun with glowing concentric pixel rings
    const sunX = 182;
    const sunY = 30;
    ctx.fillStyle = 'rgba(255, 240, 194, 0.25)';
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

    // Distant African savanna treeline + flat-topped acacias
    ctx.fillStyle = '#6e5845';
    for (let x = 0; x < W; x += 14) {
      const h = 7 + ((x * 9) % 11);
      ctx.fillRect(x, 78 - h, 12, h);
    }
    drawAcaciaSilhouette(ctx, 44, 78, 30, 18, '#534436');
    drawAcaciaSilhouette(ctx, 198, 78, 28, 16, '#534436');

    // Warm horizon mist band
    ctx.fillStyle = 'rgba(248, 210, 137, 0.34)';
    ctx.fillRect(0, 72, W, 10);

    // 2. Bayer-dithered warm teal water plane
    if (waterBackdrop) {
      ctx.drawImage(waterBackdrop, 0, WATER_Y);
    } else {
      ctx.fillStyle = '#225357';
      ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
    }

    // Wave-distorted mirrored sun reflection on the water
    for (let ry = 0; ry < 56; ry += 4) {
      const wave = Math.round(Math.sin(state.elapsed * 2.8 + ry * 0.28) * (3 + ry * 0.08));
      const rw = Math.max(4, 22 - Math.round(ry * 0.25));
      ctx.fillStyle = ry < 22 ? 'rgba(255, 232, 162, 0.42)' : 'rgba(232, 182, 106, 0.26)';
      ctx.fillRect(sunX - Math.round(rw / 2) + wave, WATER_Y + 6 + ry, rw, 2);
    }

    // Sunlit mossy bank & wooden edge where the Shoebill stands
    ctx.fillStyle = '#3f5f40';
    ctx.fillRect(0, 78, W, 14);
    ctx.fillStyle = '#5a8454';
    ctx.fillRect(58, 75, 124, 15);
    ctx.fillStyle = '#85b06e';
    ctx.fillRect(66, 75, 108, 4);
    // Tiny island flowers & warm earth rim
    ctx.fillStyle = '#fff0b8';
    ctx.fillRect(74, 77, 2, 2);
    ctx.fillRect(160, 78, 2, 2);
    ctx.fillStyle = '#f29cb0';
    ctx.fillRect(82, 79, 2, 2);
    ctx.fillStyle = '#5e412b';
    ctx.fillRect(58, 88, 124, 5);

    // Animated shoreline water ripples under the bank
    const shoreWave = Math.round(Math.sin(state.elapsed * 2.5) * 3);
    ctx.fillStyle = 'rgba(242, 214, 158, 0.4)';
    ctx.fillRect(66 + shoreWave, 94, 42, 2);
    ctx.fillRect(132 - shoreWave, 95, 38, 2);

    // Honey-gold & warm teal water shimmer bars
    for (const sh of state.shimmers) {
      const ox = Math.round(Math.sin(state.elapsed * 1.8 + sh.phase) * 5);
      ctx.fillStyle = sh.gold ? 'rgba(232, 186, 110, 0.5)' : 'rgba(72, 140, 134, 0.55)';
      ctx.fillRect(Math.round(sh.x + ox), sh.y, sh.len, 2);
    }

    // Floating warm golden pollen motes
    ctx.fillStyle = '#fff2c2';
    for (let i = 0; i < 8; i++) {
      const mx = (20 + i * 33 + Math.round(state.elapsed * (7 + (i % 3) * 2))) % W;
      const my = 18 + ((i * 25) % 58) + Math.round(Math.sin(state.elapsed * 2 + i) * 3);
      ctx.fillRect(mx, my, 2, 2);
    }

    // Decorative lotus lilypads on sides
    const lilyScale = getSpriteScaleForTarget('lilypad', 54, 2);
    const bob1 = Math.round(Math.sin(state.elapsed * 2.1) * 1.5);
    const bob2 = Math.round(Math.cos(state.elapsed * 1.8) * 1.5);
    renderSpriteCentered(ctx, 'lilypad', 30, 120 + bob1, lilyScale, false);
    renderSpriteCentered(ctx, 'lilypad', W - 30, 232 + bob2, lilyScale, true);

    // 3. Warm Glowing Strike Zone ellipse
    const fishInZone = state.entities.some(
      (e) =>
        e.type !== 'twig' &&
        Math.abs(e.x - STRIKE_X) <= 40 &&
        Math.abs(e.y - STRIKE_Y) <= 30
    );
    const goldenInZone = state.entities.some(
      (e) =>
        e.type === 'fish_golden' &&
        Math.abs(e.x - STRIKE_X) <= 40 &&
        Math.abs(e.y - STRIKE_Y) <= 30
    );

    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 6);
    ctx.fillStyle = goldenInZone
      ? 'rgba(255, 224, 102, 0.28)'
      : fishInZone
        ? 'rgba(154, 232, 146, 0.24)'
        : 'rgba(232, 190, 120, 0.12)';
    ctx.beginPath();
    ctx.ellipse(STRIKE_X, STRIKE_Y, STRIKE_RX, STRIKE_RY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Inner subtle ring
    ctx.strokeStyle = goldenInZone
      ? 'rgba(255, 236, 150, 0.6)'
      : fishInZone
        ? 'rgba(180, 242, 158, 0.55)'
        : 'rgba(232, 190, 120, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(STRIKE_X, STRIKE_Y, STRIKE_RX - 8, STRIKE_RY - 6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp pixelated dashed outer ring
    const ringColor = goldenInZone
      ? '#ffe680'
      : fishInZone
        ? '#b4f29e'
        : pulse > 0.5
          ? '#e8be78'
          : '#b5884a';
    ctx.fillStyle = ringColor;
    const dots = 28;
    for (let i = 0; i < dots; i++) {
      if (i % 2 === 1 && !fishInZone) continue;
      const a = (i / dots) * Math.PI * 2 + state.elapsed * 0.7;
      const px = Math.round(STRIKE_X + Math.cos(a) * STRIKE_RX);
      const py = Math.round(STRIKE_Y + Math.sin(a) * STRIKE_RY);
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }

    // Center crosshair
    ctx.fillStyle = fishInZone ? '#fff8d6' : '#e8be78';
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

    // 5. Swimming entities (fish & twigs) with animated V-wakes
    const fishScale = getSpriteScaleForTarget('fish_lung', 48, 2);
    const twigScale = getSpriteScaleForTarget('twig', 48, 2);
    for (const ent of state.entities) {
      const flipX = ent.vx < 0;
      const scale = ent.type === 'twig' ? twigScale : fishScale;
      const dir = Math.sign(ent.vx);
      // Warm underwater shadow
      ctx.fillStyle = 'rgba(20, 20, 18, 0.34)';
      ctx.fillRect(Math.round(ent.x - 16), Math.round(ent.y + 9), 32, 5);
      // Animated V-shaped surface wake behind fish
      ctx.fillStyle = ent.type === 'fish_golden' ? 'rgba(255, 232, 138, 0.65)' : 'rgba(245, 224, 178, 0.5)';
      const wx = Math.round(ent.x - dir * 18);
      const wy = Math.round(ent.y);
      ctx.fillRect(wx, wy - 4, 4, 2);
      ctx.fillRect(wx - dir * 5, wy - 7, 4, 2);
      ctx.fillRect(wx, wy + 3, 4, 2);
      ctx.fillRect(wx - dir * 5, wy + 6, 4, 2);

      renderSpriteCentered(ctx, ent.type, ent.x, ent.y, scale, flipX);
    }

    // 6. Layered swaying papyrus reeds (background & foreground)
    const reedScale = getSpriteScaleForTarget('reed_left', 86, 2);
    const reedSway = Math.round(Math.sin(state.elapsed * 1.9) * 2);
    renderSpriteCentered(ctx, 'reed_left', 18 + reedSway, 62, reedScale, false);
    renderSpriteCentered(ctx, 'reed_right', W - 18 - reedSway, 62, reedScale, false);

    // 7. Shoebill Statue (top center) & Lunge Strike!
    const birdScale = getSpriteScaleForTarget('adult_idle_1', 88, 2);
    const birdCached = typeof getSpriteCanvas === 'function' ? getSpriteCanvas('adult_idle_1') : null;
    const birdHalfH = birdCached ? Math.round((birdCached.height * birdScale) / 2) : 28;
    const baseBirdY = 86 - birdHalfH;
    let birdY = baseBirdY;
    let birdKey = 'adult_idle_1';

    if (state.lungeTimer > 0) {
      const t = 1 - state.lungeTimer / state.lungeDuration;
      const lungeAmt = t < 0.38 ? t / 0.38 : Math.max(0, 1 - (t - 0.38) / 0.62);
      birdY = baseBirdY + Math.round(lungeAmt * 82);
      birdKey = lungeAmt > 0.35 ? 'adult_bow' : 'adult_clatter_1';
      if (lungeAmt > 0.3) {
        ctx.fillStyle = 'rgba(255, 248, 214, 0.45)';
        ctx.fillRect(STRIKE_X - 13, 68, 2, Math.round(lungeAmt * 66));
        ctx.fillRect(STRIKE_X + 11, 68, 2, Math.round(lungeAmt * 66));
      }
    } else if (state.celebrateTimer > 0) {
      birdKey = Math.floor(state.elapsed * 18) % 2 === 0 ? 'adult_clatter_1' : 'adult_clatter_2';
      birdY = baseBirdY - 1 - Math.round(Math.sin((state.celebrateTimer / 0.48) * Math.PI) * 5);
    } else {
      birdY = baseBirdY + (Math.sin(state.elapsed * 2.2) > 0.75 ? 1 : 0);
    }

    // Shadow on mossy bank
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
        state.lungeResult === 'golden' ? 'sparkle' : 'heart',
        STRIKE_X + 34,
        birdY - 18,
        2,
        false
      );
    }

    // 8. Splash & sparkle particles
    for (const pt of state.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // 9. Floating pixel text
    ctx.font = 'bold 12px monospace';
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

    // 10. Penalty banner at bottom edge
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
// GAME 2: RITMO CLAC-CLAC (RHYTHM) — 240x270 16-bit
// ============================================================================
function buildRhythmChart() {
  const bpm = 116;
  const beat = 60 / bpm;
  const notes = [];
  let id = 1;

  const phrases = [
    // Phrase 1: Warm-up (beats 3..14)
    [3, 0, 'firefly'],
    [4, 1, 'note'],
    [5, 2, 'firefly'],
    [6, 1, 'note'],
    [7, 0, 'firefly'],
    [8, 2, 'note'],
    [9, 1, 'firefly'],
    [10, 1, 'note'],
    [11, 0, 'firefly'],
    [12, 1, 'note'],
    [13, 2, 'firefly'],
    [14, 1, 'note'],

    // Phrase 2: Clac-clac double beak taps (beats 15.5..30)
    [15.5, 0, 'note'],
    [16, 0, 'firefly'],
    [17, 2, 'note'],
    [17.5, 2, 'firefly'],
    [18.5, 1, 'note'],
    [19.5, 0, 'firefly'],
    [20, 1, 'note'],
    [20.5, 2, 'firefly'],
    [21.5, 1, 'note'],
    [22.5, 0, 'firefly'],
    [23, 0, 'note'],
    [24, 1, 'firefly'],
    [24.5, 2, 'note'],
    [25.5, 1, 'firefly'],
    [26.5, 2, 'note'],
    [27, 1, 'firefly'],
    [27.5, 0, 'note'],
    [28.5, 1, 'firefly'],
    [29.5, 2, 'note'],

    // Phrase 3: Energetic Shoebill finale (beats 30.5..45.5)
    [30.5, 0, 'firefly'],
    [31, 1, 'note'],
    [31.5, 2, 'firefly'],
    [32.5, 2, 'note'],
    [33, 1, 'firefly'],
    [33.5, 0, 'note'],
    [34.5, 1, 'firefly'],
    [35, 1, 'note'],
    [36, 0, 'firefly'],
    [36.5, 2, 'note'],
    [37.5, 1, 'firefly'],
    [38, 0, 'note'],
    [38.5, 1, 'firefly'],
    [39, 2, 'note'],
    [40, 1, 'firefly'],
    [40.5, 1, 'note'],
    [41.5, 0, 'firefly'],
    [42, 2, 'note'],
    [42.5, 1, 'firefly'],
    [43.5, 0, 'note'],
    [44, 1, 'firefly'],
    [44.5, 2, 'note'],
    [45.5, 1, 'firefly'],
  ];

  for (const [b, lane, kind] of phrases) {
    const hitTime = b * beat;
    if (hitTime <= ROUND_DURATION_SEC - 0.9) {
      notes.push({
        id: id++,
        lane,
        kind,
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
  const PERFECT_WIN = 0.115;
  const GOOD_WIN = 0.225;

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
  hint.textContent = 'Toca los tambores al llegar a la línea brillante';
  controls.append(padsWrap, hint);

  root.append(hud, timerTrack, stageWrap, controls);
  mountEl.appendChild(root);

  const scoreEl = hud.querySelector('[data-hud="score"]');
  const comboEl = hud.querySelector('[data-hud="combo"]');
  const hitsEl = hud.querySelector('[data-hud="hits"]');
  const timerEl = hud.querySelector('[data-hud="timer"]');

  // Pre-baked 4x4 Bayer-dithered golden-twilight sky stage
  const duskBackdrop = createBayerGradientCanvas(W, SPAWN_Y, [
    [0.0, '#2a2038'],
    [0.36, '#4d3345'],
    [0.72, '#844d49'],
    [1.0, '#c47b54'],
  ]);

  const { notes, beat } = buildRhythmChart();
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
    state.floats.push({ text, x, y, vy: -34, life: 0.72, maxLife: 0.72, color });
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
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      const mult = state.combo >= 15 ? 3 : state.combo >= 8 ? 2 : state.combo >= 4 ? 1.5 : 1;
      const basePts = isPerfect ? 20 : 10;
      const pts = Math.round(basePts * mult);
      state.score += pts;

      if (isPerfect) state.perfects += 1;
      else state.goods += 1;

      state.clatterTimer = 0.28;
      state.laneHitFlash[lane] = 0.28;
      state.waves.push({ r: 12, maxR: 44, life: 0.3, maxLife: 0.3, color: LANE_COLORS[lane] });

      safeAudio(audio, 'playDrum', lane);
      safeAudio(audio, 'playClatter');

      addBurst(lx, HIT_Y, LANE_COLORS[lane], isPerfect ? 15 : 9);
      addFloat(
        isPerfect ? '¡PERFECTO!' : '¡BIEN!',
        lx,
        HIT_Y - 18,
        isPerfect ? '#ffe680' : '#bceea8'
      );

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
      extraValue: `${accuracy}% (x${Math.max(1, state.maxCombo)})`,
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

    // 1. Ordered 4x4 Bayer-dithered golden-twilight sky stage (0..90)
    if (duskBackdrop) {
      ctx.drawImage(duskBackdrop, 0, 0);
    } else {
      ctx.fillStyle = '#4d3345';
      ctx.fillRect(0, 0, W, SPAWN_Y);
    }

    // Twinkling 2-size warm butter-gold stars
    for (const st of state.stars) {
      const bright = Math.sin(state.elapsed * 3.5 + st.phase) > 0.15;
      ctx.fillStyle = bright ? '#fff2bd' : '#a8877c';
      if (st.big && bright) {
        ctx.fillRect(st.x, st.y - 1, 1, 3);
        ctx.fillRect(st.x - 1, st.y, 3, 1);
      } else {
        ctx.fillRect(st.x, st.y, bright ? 2 : 1, bright ? 2 : 1);
      }
    }

    // Creamy crescent moon with soft dithered halo
    ctx.fillStyle = 'rgba(255, 239, 194, 0.22)';
    ctx.fillRect(194, 10, 22, 22);
    ctx.fillStyle = '#ffefc2';
    ctx.fillRect(199, 14, 13, 13);
    ctx.fillStyle = '#2a2038';
    ctx.fillRect(204, 12, 10, 10);

    // Distant horizon silhouettes & warm lantern glow corners
    drawAcaciaSilhouette(ctx, 54, SPAWN_Y - 4, 24, 14, '#3d2830');
    drawAcaciaSilhouette(ctx, 188, SPAWN_Y - 4, 24, 14, '#3d2830');

    const glowPulse = 0.22 + 0.08 * Math.sin(state.elapsed * 4.2);
    ctx.fillStyle = `rgba(255, 198, 102, ${glowPulse.toFixed(2)})`;
    ctx.fillRect(26, SPAWN_Y - 30, 26, 26);
    ctx.fillRect(W - 52, SPAWN_Y - 30, 26, 26);
    const lanternScale = getSpriteScaleForTarget('lantern', 32, 1);
    renderSpriteCentered(ctx, 'lantern', 39, SPAWN_Y - 17, lanternScale, false);
    renderSpriteCentered(ctx, 'lantern', W - 39, SPAWN_Y - 17, lanternScale, true);

    // Swaying reeds on beat
    const reedScale = getSpriteScaleForTarget('reed_left', 82, 2);
    const sway = Math.round(Math.sin(state.elapsed * (Math.PI / beat)) * 2);
    renderSpriteCentered(ctx, 'reed_left', 16 + sway, 54, reedScale, false);
    renderSpriteCentered(ctx, 'reed_right', W - 16 - sway, 54, reedScale, false);

    // 2. Shoebill bobbing to the beat
    const birdScale = getSpriteScaleForTarget('adult_idle_1', 88, 2);
    const birdCached = typeof getSpriteCanvas === 'function' ? getSpriteCanvas('adult_idle_1') : null;
    const birdHalfH = birdCached ? Math.round((birdCached.height * birdScale) / 2) : 28;
    const beatPhase = (state.elapsed / beat) % 1;
    const beatBounce = beatPhase < 0.22 ? Math.round((1 - beatPhase / 0.22) * 4) : 0;
    const birdX = W / 2;
    const birdY = SPAWN_Y - 3 - birdHalfH - beatBounce;

    // Clatter shockwave rings behind/around beak
    for (const wv of state.waves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, wv.life / wv.maxLife);
      ctx.strokeStyle = wv.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(birdX, birdY + 4, wv.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    let birdKey = 'adult_idle_1';
    if (state.clatterTimer > 0) {
      birdKey = Math.floor(state.elapsed * 26) % 2 === 0 ? 'adult_clatter_1' : 'adult_clatter_2';
    } else if (beatBounce > 1) {
      birdKey = 'adult_bow';
    }
    const drawnBird = renderSpriteCentered(ctx, birdKey, birdX, birdY, birdScale, false);
    if (activeHatKey) {
      const hatScale = getSpriteScaleForTarget(activeHatKey, 22, 1);
      const hatOffsetX = Math.round(drawnBird.width * 0.16);
      const hatOffsetY = Math.round(drawnBird.height * 0.42);
      renderSpriteCentered(ctx, activeHatKey, birdX - hatOffsetX, birdY - hatOffsetY, hatScale, false);
    }

    // 3. Carved wood/brass stage beam + 3 warm bamboo reed lanes (90..270)
    ctx.fillStyle = '#e8be78';
    ctx.fillRect(0, SPAWN_Y - 3, W, 2);
    ctx.fillStyle = '#b87e34';
    ctx.fillRect(0, SPAWN_Y - 1, W, 2);
    ctx.fillStyle = '#5c3b23';
    ctx.fillRect(0, SPAWN_Y + 1, W, 2);
    ctx.fillStyle = '#241811';
    ctx.fillRect(0, SPAWN_Y + 3, W, H - SPAWN_Y - 3);

    // Lane rails, bamboo nodes & flash beams
    for (let i = 0; i < 3; i++) {
      const lx = LANE_XS[i];
      const laneLeft = lx - 30;
      const laneW = 60;

      // Warm walnut lane bed
      ctx.fillStyle = i === 1 ? '#34241b' : '#2b1d16';
      ctx.fillRect(laneLeft, SPAWN_Y + 3, laneW, H - SPAWN_Y - 3);

      // Pressed lane warm glow beam
      if (state.laneFlash[i] > 0) {
        const a = (state.laneFlash[i] / 0.2) * 0.3;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = LANE_COLORS[i];
        ctx.fillRect(laneLeft + 3, SPAWN_Y + 3, laneW - 6, HIT_Y - SPAWN_Y + 10);
        ctx.restore();
      }

      // Vertical bamboo guide rails with joint highlights
      ctx.fillStyle = '#7d5b3b';
      ctx.fillRect(laneLeft, SPAWN_Y + 3, 2, H - SPAWN_Y - 3);
      ctx.fillRect(laneLeft + laneW - 2, SPAWN_Y + 3, 2, H - SPAWN_Y - 3);
      ctx.fillStyle = '#a87d52';
      for (let ny = SPAWN_Y + 20; ny < H - 10; ny += 34) {
        ctx.fillRect(laneLeft, ny, 2, 2);
        ctx.fillRect(laneLeft + laneW - 2, ny, 2, 2);
      }

      // Center guide stalk
      ctx.fillStyle = '#4a3423';
      ctx.fillRect(lx - 1, SPAWN_Y + 6, 2, HIT_Y - SPAWN_Y - 12);
    }

    // Warm honey scrolling beat measure bars
    const firstBeatIdx = Math.max(0, Math.floor((state.elapsed - 0.3) / beat));
    const lastBeatIdx = Math.ceil((state.elapsed + TRAVEL_TIME) / beat);
    ctx.fillStyle = 'rgba(242, 206, 136, 0.19)';
    for (let b = firstBeatIdx; b <= lastBeatIdx; b++) {
      const tHit = b * beat;
      const progress = 1 - (tHit - state.elapsed) / TRAVEL_TIME;
      if (progress >= 0 && progress <= 1.05) {
        const y = Math.round(SPAWN_Y + 3 + progress * (HIT_Y - SPAWN_Y - 3));
        ctx.fillRect(16, y, W - 32, 1);
      }
    }

    // 4. Glowing brass-amber hit line bar & lane receptors
    ctx.fillStyle = '#c9934b';
    ctx.fillRect(14, HIT_Y - 3, W - 28, 6);
    ctx.fillStyle = '#ffebb8';
    ctx.fillRect(16, HIT_Y - 1, W - 32, 2);

    for (let i = 0; i < 3; i++) {
      const lx = LANE_XS[i];
      const activeHit = state.laneHitFlash[i] > 0;
      const pressed = state.laneFlash[i] > 0;
      const r = activeHit ? 18 : pressed ? 16 : 14;

      if (activeHit || pressed) {
        ctx.save();
        ctx.globalAlpha = activeHit ? 0.35 : 0.2;
        ctx.fillStyle = LANE_COLORS[i];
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

      // Lane short tag beneath hit circle
      ctx.fillStyle = '#f2dfc0';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(LANE_NAMES[i], lx, HIT_Y + 29);
    }

    // 5. Falling notes (fireflies & musical notes)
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

      // Subtle motion trail above falling note
      ctx.fillStyle = 'rgba(255, 232, 160, 0.28)';
      ctx.fillRect(lx - 1, Math.round(ny - 18), 2, 10);

      // Glowing lane halo under each note
      ctx.save();
      ctx.globalAlpha = nearZone ? 0.58 : 0.32;
      ctx.fillStyle = LANE_COLORS[n.lane];
      ctx.beginPath();
      ctx.arc(lx, Math.round(ny), nearZone ? 16 : 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const scale =
        n.kind === 'firefly'
          ? nearZone
            ? Math.min(3, fireflyBaseScale + 1)
            : fireflyBaseScale
          : noteBaseScale;
      renderSpriteCentered(ctx, n.kind, lx, ny, scale, false);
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

    const resolvedId = gameId === 'rhythm' ? 'rhythm' : 'fishing';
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
