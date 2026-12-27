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
      background: linear-gradient(180deg, #422e21 0%, #2f2118 100%);
      border: 2px solid #c9934b;
      box-shadow: inset 0 2px 0 #5b402e, inset 0 -2px 0 #1f140e, 0 2px 0 #1a110c;
      padding: 4px 6px;
      border-radius: 6px;
      min-height: 44px;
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
      font-size: 12px;
      font-weight: 700;
      line-height: 1.2;
      white-space: nowrap;
      color: #f7edd2;
    }

    .mg-pill--gold {
      background: #3b2814;
      border-color: #e8be78;
      color: #ffe39b;
    }

    .mg-pill--combo {
      background: #592e1b;
      border-color: #f4c164;
      color: #fff0b8;
      transition: transform 0.1s ease;
    }

    .mg-pill--combo.is-hidden {
      display: none;
    }

    .mg-pill--combo.is-pop {
      transform: scale(1.14);
    }

    .mg-pill--danger {
      background: #4e211b;
      border-color: #e07155;
      color: #ffbeb0;
    }

    .mg-exit-btn {
      appearance: none;
      border: 2px solid #c9934b;
      background: linear-gradient(180deg, #593d2b 0%, #3e2b1f 100%);
      color: #f7edd2;
      font-family: inherit;
      font-size: 14px;
      font-weight: 800;
      width: 44px;
      height: 44px;
      min-width: 44px;
      min-height: 44px;
      border-radius: 5px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      box-shadow: 0 2px 0 #1f140e, inset 0 1px 0 rgba(255, 236, 200, 0.22);
      touch-action: manipulation;
      box-sizing: border-box;
    }

    .mg-exit-btn:active {
      transform: translateY(2px);
      box-shadow: none;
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
      box-shadow: inset 0 0 0 2px #523826, 0 3px 0 #1b120c;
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
      width: min(100%, 310px, calc(45dvh * 180 / 220));
      height: auto;
      aspect-ratio: 180 / 220;
    }

    .mg-canvas--rhythm {
      width: min(100%, 310px, calc(44dvh * 180 / 210));
      height: auto;
      aspect-ratio: 180 / 210;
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
      box-shadow: 0 4px 0 #592313, inset 0 2px 0 rgba(255, 244, 214, 0.32);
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
      min-height: 44px;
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

function drawFallbackSprite(ctx, key, cx, cy, scale = 1, flipX = false) {
  const s = Math.max(1, Math.round(scale));
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (flipX) ctx.scale(-1, 1);

  if (key.startsWith('adult_')) {
    const isBow = key === 'adult_bow';
    const isClatter = key === 'adult_clatter_1' || key === 'adult_clatter_2';
    const clatterOpen = key === 'adult_clatter_2';
    // Body (warm-outlined slate blue shoebill)
    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-7 * s, -6 * s, 14 * s, 16 * s);
    ctx.fillStyle = '#688296';
    ctx.fillRect(-6 * s, -5 * s, 12 * s, 14 * s);
    ctx.fillStyle = '#8fa9bc';
    ctx.fillRect(-4 * s, -3 * s, 8 * s, 10 * s);
    // Head + crest
    const headY = isBow ? -2 * s : -12 * s;
    ctx.fillStyle = '#2c211b';
    ctx.fillRect(-6 * s, headY - 1 * s, 12 * s, 9 * s);
    ctx.fillStyle = '#7b96aa';
    ctx.fillRect(-5 * s, headY, 10 * s, 7 * s);
    // Crest feathers
    ctx.fillStyle = '#536c7e';
    ctx.fillRect(-3 * s, headY - 3 * s, 2 * s, 2 * s);
    ctx.fillRect(0, headY - 4 * s, 2 * s, 3 * s);
    // Amber eyes
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(-3 * s, headY + 2 * s, 2 * s, 2 * s);
    ctx.fillRect(2 * s, headY + 2 * s, 2 * s, 2 * s);
    ctx.fillStyle = '#2a201b';
    ctx.fillRect(-2 * s, headY + 2 * s, 1 * s, 2 * s);
    ctx.fillRect(3 * s, headY + 2 * s, 1 * s, 2 * s);
    // Iconic warm toasted clog beak
    ctx.fillStyle = '#e8c9a1';
    ctx.fillRect(-4 * s, headY + 5 * s, 9 * s, (clatterOpen ? 6 : 5) * s);
    ctx.fillStyle = '#b48759';
    ctx.fillRect(-3 * s, headY + 8 * s, 7 * s, 2 * s);
    if (isClatter && clatterOpen) {
      ctx.fillStyle = '#69342d';
      ctx.fillRect(-2 * s, headY + 7 * s, 5 * s, 2 * s);
    }
    // Legs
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
    // Tail
    ctx.fillStyle = golden ? '#d98f24' : '#3e6e65';
    ctx.fillRect(-11 * s, -4 * s, 3 * s, 8 * s);
    // Eye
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
      const w = cached.width * scale;
      const h = cached.height * scale;
      drawSprite(ctx, key, Math.round(cx - w / 2), Math.round(cy - h / 2), scale, flipX);
      return true;
    }
  } catch {
    // Fall through to local pixel fallback
  }
  drawFallbackSprite(ctx, key, cx, cy, scale, flipX);
  return false;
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
// GAME 1: CAZADOR ESTATUA (FISHING)
// ============================================================================
function mountFishingGame({ mountEl, store, audio, onReplay, onExit, onCompleteReturn }) {
  const W = 180;
  const H = 220;
  const STRIKE_X = 90;
  const STRIKE_Y = 142;
  const STRIKE_RX = 27;
  const STRIKE_RY = 20;

  const root = document.createElement('div');
  root.className = 'mg-root';
  root.dataset.minigame = 'fishing';

  const hud = document.createElement('div');
  hud.className = 'mg-hud';
  hud.innerHTML = `
    <div class="mg-hud-group">
      <span class="mg-pill" data-hud="score">PTS 0</span>
      <span class="mg-pill mg-pill--combo is-hidden" data-hud="combo">x2</span>
    </div>
    <div class="mg-hud-group">
      <span class="mg-pill mg-pill--gold" data-hud="fish">🐟 0</span>
      <span class="mg-pill" data-hud="timer">${ROUND_DURATION_SEC}s</span>
      <button type="button" class="mg-exit-btn" data-action="exit" aria-label="Salir">✕</button>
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
  const exitBtn = hud.querySelector('[data-action="exit"]');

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
    lungeResult: null, // 'catch' | 'golden' | 'twig' | 'miss'
    cooldownTimer: 0,
    stunTimer: 0,
    shakeTimer: 0,
    celebrateTimer: 0,
    entities: [],
    ripples: [],
    particles: [],
    floats: [],
    shimmers: Array.from({ length: 14 }, (_, i) => ({
      x: 12 + ((i * 29) % (W - 24)),
      y: 80 + ((i * 19) % 130),
      phase: i * 0.7,
      len: 4 + (i % 4) * 2,
    })),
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

    if (state.combo >= 2) {
      comboEl.textContent = `x${state.combo}`;
      comboEl.classList.remove('is-hidden');
    } else {
      comboEl.classList.add('is-hidden');
    }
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
    state.floats.push({ text, x, y, vy: -26, life: 0.95, maxLife: 0.95, color });
  }

  function addRipple(x, y, maxR = 26, color = '#8de0d6') {
    state.ripples.push({ x, y, r: 4, maxR, life: 0.55, maxLife: 0.55, color });
  }

  function addSplash(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI + Math.random() * Math.PI * 2;
      const spd = 20 + Math.random() * 55;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 22,
        gravity: 115,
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
    const lanes = [128, 142, 156];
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

    // Avoid stacking a twig directly on top of a fish entering the same side
    const startX = initialNear ? (fromLeft ? 24 : W - 24) : (fromLeft ? -18 : W + 18);
    const speedBase =
      type === 'fish_golden'
        ? 66 + Math.random() * 20
        : type === 'twig'
          ? 26 + Math.random() * 14
          : 36 + Math.random() * 18;
    const speed = speedBase * (1 + progress * 0.25);

    state.entities.push({
      id: state.nextEntityId++,
      type,
      x: startX,
      y: baseY,
      baseY,
      vx: fromLeft ? speed : -speed,
      bobPhase: Math.random() * Math.PI * 2,
      bobAmp: type === 'twig' ? 1.2 : 2.6,
      caught: false,
      sparkleTimer: 0,
    });
  }

  function performStrike() {
    if (state.finished || state.destroyed) return;
    safeAudio(audio, 'unlock');
    if (state.cooldownTimer > 0 || state.stunTimer > 0) return;

    strikeBtn.classList.add('is-pressed');
    state.lungeTimer = state.lungeDuration;
    state.cooldownTimer = 0.28;

    // Find best entity inside the strike zone
    let bestFish = null;
    let bestFishDist = Infinity;
    let hitTwig = null;
    let bestTwigDist = Infinity;

    for (const ent of state.entities) {
      if (ent.caught) continue;
      const dx = Math.abs(ent.x - STRIKE_X);
      const dy = Math.abs(ent.y - STRIKE_Y);
      if (ent.type === 'twig') {
        if (dx <= 22 && dy <= 20 && dx < bestTwigDist) {
          bestTwigDist = dx;
          hitTwig = ent;
        }
      } else {
        if (dx <= 31 && dy <= 24 && dx < bestFishDist) {
          bestFishDist = dx;
          bestFish = ent;
        }
      }
    }

    // Prioritize fish if both overlap unless twig is dead-center and fish is on edge
    const target =
      bestFish && (!hitTwig || bestFishDist <= bestTwigDist + 10)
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

      addRipple(target.x, target.y, isGolden ? 34 : 26, isGolden ? '#ffe078' : '#f2cf88');
      addSplash(
        target.x,
        target.y,
        isGolden ? 16 : 10,
        isGolden ? ['#ffe270', '#fff7d4', '#f2a950'] : ['#f5ddb0', '#fff8e3', '#7ec2b4']
      );
      addFloat(
        isGolden ? `+${earnedPts} ¡DORADO!` : `+${earnedPts}`,
        STRIKE_X,
        STRIKE_Y - 14,
        isGolden ? '#ffe680' : '#c8f5b0'
      );
      if (state.combo >= 2) {
        addFloat(`x${state.combo} RACHA`, STRIKE_X, STRIKE_Y - 27, '#ffd266');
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
      addRipple(target.x, target.y, 28, '#d9845b');
      addSplash(target.x, target.y, 12, ['#b37544', '#7a4d2b', '#e6c594']);
      addFloat('-5 ¡RAMA!', STRIKE_X, STRIKE_Y - 14, '#ffa38f');
      flashButton('is-penalty');
    } else {
      state.combo = 0;
      state.lungeResult = 'miss';
      safeAudio(audio, 'playMiss');
      addRipple(STRIKE_X, STRIKE_Y, 22, '#e3ba78');
      addSplash(STRIKE_X, STRIKE_Y, 7, ['#f0d6a8', '#a6d6c9']);
      addFloat('¡Agua!', STRIKE_X, STRIKE_Y - 10, '#f2dfc0');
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
      // Keep summary resilient if store throws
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
      if (ent.type === 'fish_golden' && !ent.caught) {
        ent.sparkleTimer -= dt;
        if (ent.sparkleTimer <= 0) {
          ent.sparkleTimer = 0.14;
          state.particles.push({
            x: ent.x - Math.sign(ent.vx) * 8,
            y: ent.y + (Math.random() - 0.5) * 6,
            vx: -ent.vx * 0.12,
            vy: -8,
            gravity: 0,
            size: 2,
            life: 0.32,
            maxLife: 0.32,
            color: '#ffe885',
          });
        }
      }
    }
    state.entities = state.entities.filter((e) => !e.caught && e.x > -34 && e.x < W + 34);

    for (const rp of state.ripples) {
      rp.life -= dt;
      const p = 1 - Math.max(0, rp.life / rp.maxLife);
      rp.r = 4 + p * (rp.maxR - 4);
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

    // 1. Golden-hour swamp sky bands (Hora Dorada)
    ctx.fillStyle = '#cf7d59';
    ctx.fillRect(0, 0, W, 18);
    ctx.fillStyle = '#e3a268';
    ctx.fillRect(0, 18, W, 22);
    ctx.fillStyle = '#f2c885';
    ctx.fillRect(0, 40, W, 22);

    // Warm setting sun glow behind distant marsh treeline
    ctx.fillStyle = 'rgba(255, 240, 194, 0.35)';
    ctx.fillRect(130, 12, 26, 26);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(135, 17, 16, 16);
    ctx.fillStyle = '#fff7d6';
    ctx.fillRect(138, 20, 10, 10);

    // Distant warm misty treeline silhouette
    ctx.fillStyle = '#5c4f3e';
    for (let x = 0; x < W; x += 12) {
      const h = 8 + ((x * 7) % 10);
      ctx.fillRect(x, 60 - h, 10, h);
    }

    // 2. Sunlit mossy marsh bank & warm teal water depth bands
    ctx.fillStyle = '#476645';
    ctx.fillRect(0, 59, W, 13);
    ctx.fillStyle = '#5f8a57';
    ctx.fillRect(46, 57, 88, 12);
    ctx.fillStyle = '#89b372';
    ctx.fillRect(54, 57, 72, 4);
    ctx.fillStyle = '#5c412c';
    ctx.fillRect(46, 68, 88, 4);

    // Warm teal water layers
    ctx.fillStyle = '#2b6162';
    ctx.fillRect(0, 72, W, 30);
    ctx.fillStyle = '#225054';
    ctx.fillRect(0, 102, W, 62);
    ctx.fillStyle = '#1b4046';
    ctx.fillRect(0, 164, W, H - 164);

    // Honey-gold & warm teal water shimmer ripples
    for (let i = 0; i < state.shimmers.length; i++) {
      const sh = state.shimmers[i];
      const ox = Math.round(Math.sin(state.elapsed * 1.8 + sh.phase) * 4);
      ctx.fillStyle = i % 3 === 0 ? '#d9aa68' : '#3d7c78';
      ctx.fillRect(Math.round(sh.x + ox), sh.y, sh.len, 2);
    }

    // Floating warm golden pollen motes drifting peacefully
    ctx.fillStyle = '#fff0b8';
    for (let i = 0; i < 6; i++) {
      const mx = (18 + i * 31 + Math.round(state.elapsed * (6 + (i % 3) * 2))) % W;
      const my = 16 + ((i * 23) % 44) + Math.round(Math.sin(state.elapsed * 2 + i) * 3);
      ctx.fillRect(mx, my, 2, 2);
    }

    // Decorative lilypads on sides
    const bob1 = Math.round(Math.sin(state.elapsed * 2.1) * 1.5);
    const bob2 = Math.round(Math.cos(state.elapsed * 1.8) * 1.5);
    renderSpriteCentered(ctx, 'lilypad', 22, 92 + bob1, 2, false);
    renderSpriteCentered(ctx, 'lilypad', 158, 190 + bob2, 2, true);

    // 3. Warm Glowing Strike Zone ellipse
    const fishInZone = state.entities.some(
      (e) =>
        e.type !== 'twig' &&
        Math.abs(e.x - STRIKE_X) <= 30 &&
        Math.abs(e.y - STRIKE_Y) <= 23
    );
    const goldenInZone = state.entities.some(
      (e) =>
        e.type === 'fish_golden' &&
        Math.abs(e.x - STRIKE_X) <= 30 &&
        Math.abs(e.y - STRIKE_Y) <= 23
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

    // Crisp pixelated dashed ring
    const ringColor = goldenInZone
      ? '#ffe680'
      : fishInZone
        ? '#b4f29e'
        : pulse > 0.5
          ? '#e8be78'
          : '#b5884a';
    ctx.fillStyle = ringColor;
    const dots = 24;
    for (let i = 0; i < dots; i++) {
      if (i % 2 === 1 && !fishInZone) continue;
      const a = (i / dots) * Math.PI * 2 + state.elapsed * 0.7;
      const px = Math.round(STRIKE_X + Math.cos(a) * STRIKE_RX);
      const py = Math.round(STRIKE_Y + Math.sin(a) * STRIKE_RY);
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }

    // Center crosshair dot
    ctx.fillStyle = fishInZone ? '#fff8d6' : '#e8be78';
    ctx.fillRect(STRIKE_X - 1, STRIKE_Y - 1, 2, 2);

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

    // 5. Swimming entities (fish & twigs)
    for (const ent of state.entities) {
      const flipX = ent.vx < 0;
      const scale = 2;
      // Subtle warm underwater shadow
      ctx.fillStyle = 'rgba(24, 22, 18, 0.34)';
      ctx.fillRect(Math.round(ent.x - 13), Math.round(ent.y + 7), 26, 4);
      // Warm honey-cream wake pixel
      ctx.fillStyle = 'rgba(245, 218, 162, 0.52)';
      const wakeX = Math.round(ent.x - Math.sign(ent.vx) * 18);
      ctx.fillRect(wakeX, Math.round(ent.y), 3, 2);

      renderSpriteCentered(ctx, ent.type, ent.x, ent.y, scale, flipX);
    }

    // 6. Framing papyrus reeds
    const reedSway = Math.round(Math.sin(state.elapsed * 1.9) * 1.5);
    renderSpriteCentered(ctx, 'reed_left', 14 + reedSway, 52, 2, false);
    renderSpriteCentered(ctx, 'reed_right', W - 14 - reedSway, 52, 2, false);

    // 7. Shoebill Statue (top center) & Lunge Strike!
    let birdY = 44;
    let birdKey = 'adult_idle_1';
    const birdScale = 2;

    if (state.lungeTimer > 0) {
      const t = 1 - state.lungeTimer / state.lungeDuration;
      // Fast snap down (0..0.38), brief hold, recoil back (0.38..1)
      const lungeAmt = t < 0.38 ? t / 0.38 : Math.max(0, 1 - (t - 0.38) / 0.62);
      birdY = 44 + Math.round(lungeAmt * 66);
      birdKey = lungeAmt > 0.35 ? 'adult_bow' : 'adult_clatter_1';
      // Motion streak lines during strike
      if (lungeAmt > 0.3) {
        ctx.fillStyle = 'rgba(255, 250, 224, 0.45)';
        ctx.fillRect(STRIKE_X - 10, 56, 2, Math.round(lungeAmt * 50));
        ctx.fillRect(STRIKE_X + 8, 56, 2, Math.round(lungeAmt * 50));
      }
    } else if (state.celebrateTimer > 0) {
      birdKey = Math.floor(state.elapsed * 18) % 2 === 0 ? 'adult_clatter_1' : 'adult_clatter_2';
      birdY = 43 - Math.round(Math.sin((state.celebrateTimer / 0.48) * Math.PI) * 4);
    } else {
      // Motionless statue pose with subtle slow breathing
      birdY = 44 + (Math.sin(state.elapsed * 2.2) > 0.75 ? 1 : 0);
    }

    // Shadow on mossy bank
    ctx.fillStyle = 'rgba(10, 24, 18, 0.4)';
    ctx.fillRect(STRIKE_X - 14, 67, 28, 5);

    renderSpriteCentered(ctx, birdKey, STRIKE_X, birdY, birdScale, false);

    if (activeHatKey && state.lungeTimer <= 0) {
      renderSpriteCentered(ctx, activeHatKey, STRIKE_X - 9, birdY - 22, 1, false);
    }

    if (state.celebrateTimer > 0.12) {
      renderSpriteCentered(
        ctx,
        state.lungeResult === 'golden' ? 'sparkle' : 'heart',
        STRIKE_X + 26,
        birdY - 14,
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
    ctx.font = 'bold 10px monospace';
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

    // 10. Subtle warm penalty banner at bottom edge
    if (state.stunTimer > 0) {
      ctx.fillStyle = 'rgba(181, 78, 53, 0.9)';
      ctx.fillRect(46, H - 18, 88, 13);
      ctx.fillStyle = '#fff5e4';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('¡TE DISTRAJISTE!', W / 2, H - 9);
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

  const onExitTap = (e) => {
    e.preventDefault();
    onExit();
  };

  strikeBtn.addEventListener('pointerdown', onStrikePointer);
  canvas.addEventListener('pointerdown', onCanvasPointer);
  exitBtn.addEventListener('pointerdown', onExitTap);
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
    exitBtn.removeEventListener('pointerdown', onExitTap);
    window.removeEventListener('keydown', onKeyDown);
  };
}

// ============================================================================
// GAME 2: RITMO CLAC-CLAC (RHYTHM)
// ============================================================================
function buildRhythmChart() {
  const bpm = 116;
  const beat = 60 / bpm; // ~0.5172s
  const notes = [];
  let id = 1;

  // Curated catchy patterns across 3 lanes (0=IZQ, 1=CEN, 2=DER)
  // Each entry: [beatOffset, lane, kind]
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

    // Phrase 3: Energetic Shoebill finale (beats 30.5..45)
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
  const W = 180;
  const H = 210;
  const LANE_XS = [38, 90, 142];
  const LANE_COLORS = ['#7dd485', '#ffd266', '#f28d6b'];
  const LANE_NAMES = ['IZQ', 'CEN', 'DER'];
  const LANE_KEYS = ['A / 1', 'S / 2', 'D / 3'];
  const SPAWN_Y = 66;
  const HIT_Y = 178;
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
      <span class="mg-pill mg-pill--combo is-hidden" data-hud="combo">x2</span>
    </div>
    <div class="mg-hud-group">
      <span class="mg-pill mg-pill--gold" data-hud="hits">🥁 0</span>
      <span class="mg-pill" data-hud="timer">${ROUND_DURATION_SEC}s</span>
      <button type="button" class="mg-exit-btn" data-action="exit" aria-label="Salir">✕</button>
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
  const exitBtn = hud.querySelector('[data-action="exit"]');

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
    stars: Array.from({ length: 16 }, (_, i) => ({
      x: 10 + ((i * 37) % (W - 20)),
      y: 6 + ((i * 17) % 44),
      phase: i * 0.9,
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

    if (state.combo >= 2) {
      comboEl.textContent = `x${state.combo}`;
      comboEl.classList.remove('is-hidden');
    } else {
      comboEl.classList.add('is-hidden');
    }
  }

  function addFloat(text, x, y, color) {
    state.floats.push({ text, x, y, vy: -28, life: 0.72, maxLife: 0.72, color });
  }

  function addBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 24 + Math.random() * 44;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 10,
        size: Math.random() > 0.4 ? 3 : 2,
        life: 0.36 + Math.random() * 0.22,
        maxLife: 0.58,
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
    state.laneFlash[lane] = 0.18;

    // Find closest unjudged note in this lane within hit window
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
      state.laneHitFlash[lane] = 0.26;
      state.waves.push({ r: 10, maxR: 34, life: 0.28, maxLife: 0.28, color: LANE_COLORS[lane] });

      safeAudio(audio, 'playDrum', lane);
      safeAudio(audio, 'playClatter');

      addBurst(lx, HIT_Y, LANE_COLORS[lane], isPerfect ? 12 : 7);
      addFloat(
        isPerfect ? '¡PERFECTO!' : '¡BIEN!',
        lx,
        HIT_Y - 14,
        isPerfect ? '#ffe680' : '#bceea8'
      );

      if (state.combo >= 2) {
        comboEl.classList.remove('is-pop');
        void comboEl.offsetWidth;
        comboEl.classList.add('is-pop');
      }
    } else {
      safeAudio(audio, 'playDrum', lane);
      // Only break combo on empty tap once the song has active approaching notes
      if (state.elapsed > 1.2 && state.combo > 0) {
        state.combo = 0;
        state.missShakeTimer = 0.16;
        addFloat('¡PRONTO!', lx, HIT_Y - 10, '#f29a8f');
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
      // Keep summary resilient if store throws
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

    // Check missed notes
    for (const n of state.notes) {
      if (!n.judged && state.elapsed - n.hitTime > GOOD_WIN) {
        n.judged = true;
        n.hit = false;
        state.misses += 1;
        state.combo = 0;
        state.missShakeTimer = 0.14;
        addFloat('¡UPS!', LANE_XS[n.lane], HIT_Y - 8, '#ff8d82');
      }
    }

    for (const wv of state.waves) {
      wv.life -= dt;
      const p = 1 - Math.max(0, wv.life / wv.maxLife);
      wv.r = 10 + p * (wv.maxR - 10);
    }
    state.waves = state.waves.filter((w) => w.life > 0);

    for (const pt of state.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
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

    // 1. Cozy dusk / golden-twilight swamp sky stage (0..66)
    ctx.fillStyle = '#33283d';
    ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = '#573b44';
    ctx.fillRect(0, 24, W, 22);
    ctx.fillStyle = '#875747';
    ctx.fillRect(0, 46, W, 20);

    // Twinkling warm butter-gold stars
    for (const st of state.stars) {
      const bright = Math.sin(state.elapsed * 3.5 + st.phase) > 0.2;
      ctx.fillStyle = bright ? '#fff2bd' : '#a8877c';
      ctx.fillRect(st.x, st.y, bright ? 2 : 1, bright ? 2 : 1);
    }

    // Warm creamy crescent moon
    ctx.fillStyle = '#ffefc2';
    ctx.fillRect(148, 10, 10, 10);
    ctx.fillStyle = '#33283d';
    ctx.fillRect(152, 9, 8, 8);

    // Cozy warm lantern glow at horizon corners
    const glowPulse = 0.22 + 0.08 * Math.sin(state.elapsed * 4);
    ctx.fillStyle = `rgba(255, 198, 102, ${glowPulse.toFixed(2)})`;
    ctx.fillRect(24, 46, 18, 18);
    ctx.fillRect(W - 42, 46, 18, 18);

    // Side reeds
    const sway = Math.round(Math.sin(state.elapsed * (Math.PI / beat)) * 1.5);
    renderSpriteCentered(ctx, 'reed_left', 14 + sway, 40, 2, false);
    renderSpriteCentered(ctx, 'reed_right', W - 14 - sway, 40, 2, false);

    // 2. Shoebill bobbing to the beat
    const beatPhase = (state.elapsed / beat) % 1;
    const beatBounce = beatPhase < 0.22 ? Math.round((1 - beatPhase / 0.22) * 3) : 0;
    const birdX = W / 2;
    const birdY = 38 - beatBounce;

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
    renderSpriteCentered(ctx, birdKey, birdX, birdY, 2, false);
    if (activeHatKey) {
      renderSpriteCentered(ctx, activeHatKey, birdX - 9, birdY - 22, 1, false);
    }

    // 3. Carved wood/brass divider + 3 warm bamboo reed lanes (66..210)
    ctx.fillStyle = '#c9934b';
    ctx.fillRect(0, SPAWN_Y - 2, W, 2);
    ctx.fillStyle = '#6e492c';
    ctx.fillRect(0, SPAWN_Y, W, 2);
    ctx.fillStyle = '#241913';
    ctx.fillRect(0, SPAWN_Y + 2, W, H - SPAWN_Y - 2);

    // Lane rails & flash beams
    for (let i = 0; i < 3; i++) {
      const lx = LANE_XS[i];
      const laneLeft = lx - 22;
      const laneW = 44;

      // Warm wood lane background
      ctx.fillStyle = i === 1 ? '#33231a' : '#2a1d15';
      ctx.fillRect(laneLeft, SPAWN_Y + 2, laneW, H - SPAWN_Y - 2);

      // Pressed lane glow beam
      if (state.laneFlash[i] > 0) {
        const a = (state.laneFlash[i] / 0.18) * 0.28;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = LANE_COLORS[i];
        ctx.fillRect(laneLeft + 2, SPAWN_Y + 2, laneW - 4, HIT_Y - SPAWN_Y + 8);
        ctx.restore();
      }

      // Vertical bamboo-wood guide lines
      ctx.fillStyle = '#7a593a';
      ctx.fillRect(laneLeft, SPAWN_Y + 2, 2, H - SPAWN_Y - 2);
      ctx.fillRect(laneLeft + laneW - 2, SPAWN_Y + 2, 2, H - SPAWN_Y - 2);

      // Center bamboo stalk line
      ctx.fillStyle = '#473222';
      ctx.fillRect(lx - 1, SPAWN_Y + 4, 2, HIT_Y - SPAWN_Y - 8);
    }

    // Warm honey beat measure bars scrolling down
    const firstBeatIdx = Math.max(0, Math.floor((state.elapsed - 0.3) / beat));
    const lastBeatIdx = Math.ceil((state.elapsed + TRAVEL_TIME) / beat);
    ctx.fillStyle = 'rgba(242, 206, 136, 0.18)';
    for (let b = firstBeatIdx; b <= lastBeatIdx; b++) {
      const tHit = b * beat;
      const progress = 1 - (tHit - state.elapsed) / TRAVEL_TIME;
      if (progress >= 0 && progress <= 1.05) {
        const y = Math.round(SPAWN_Y + progress * (HIT_Y - SPAWN_Y));
        ctx.fillRect(14, y, W - 28, 1);
      }
    }

    // 4. Warm golden-amber hit line bar & lane receptors
    ctx.fillStyle = '#c9934b';
    ctx.fillRect(12, HIT_Y - 2, W - 24, 4);
    ctx.fillStyle = '#ffe5a8';
    ctx.fillRect(14, HIT_Y - 1, W - 28, 1);

    for (let i = 0; i < 3; i++) {
      const lx = LANE_XS[i];
      const activeHit = state.laneHitFlash[i] > 0;
      const pressed = state.laneFlash[i] > 0;
      const r = activeHit ? 14 : pressed ? 13 : 11;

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
      ctx.fillStyle = '#f0dec0';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(LANE_NAMES[i], lx, HIT_Y + 22);
    }

    // 5. Falling notes (fireflies & musical notes)
    for (const n of state.notes) {
      if (n.judged) continue;
      const timeUntilHit = n.hitTime - state.elapsed;
      if (timeUntilHit > TRAVEL_TIME || timeUntilHit < -GOOD_WIN) continue;

      const progress = 1 - timeUntilHit / TRAVEL_TIME;
      const ny = SPAWN_Y + progress * (HIT_Y - SPAWN_Y);
      const lx = LANE_XS[n.lane];
      const nearZone = Math.abs(timeUntilHit) <= GOOD_WIN;

      // Glowing lane halo under each note for instant color-coded readability
      ctx.save();
      ctx.globalAlpha = nearZone ? 0.55 : 0.3;
      ctx.fillStyle = LANE_COLORS[n.lane];
      ctx.beginPath();
      ctx.arc(lx, Math.round(ny), nearZone ? 12 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const scale = n.kind === 'firefly' ? (nearZone ? 3 : 2) : 2;
      renderSpriteCentered(ctx, n.kind, lx, ny, scale, false);
    }

    // 6. Burst particles
    for (const pt of state.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // 7. Floating judgment text
    ctx.font = 'bold 9px monospace';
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

  const onExitTap = (e) => {
    e.preventDefault();
    onExit();
  };

  canvas.addEventListener('pointerdown', onCanvasPointer);
  exitBtn.addEventListener('pointerdown', onExitTap);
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
    exitBtn.removeEventListener('pointerdown', onExitTap);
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

  function close() {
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

  function open(gameId) {
    if (!mountEl) return;
    close();

    const resolvedId = gameId === 'rhythm' ? 'rhythm' : 'fishing';
    active = true;
    currentGameId = resolvedId;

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
