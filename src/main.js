/**
 * Main UI controller for Picozapato — Vertical Mobile Pixel-Art Tomodachi.
 * Connects store, Web Audio synth, pixel swamp renderer, Field Journal,
 * minigames, and accessories/settings inside a responsive vertical phone shell.
 */

import { createStore } from './state.js';
import { BOOK_PAGES, HATS, STAGE_NAMES } from './bookData.js';
import { createAudio } from './audio.js';
import { drawSprite, drawPixelIcon } from './sprites.js';
import { createSwampRenderer } from './renderer.js';
import { MINIGAMES, createMinigameManager } from './minigames.js';

const store = createStore();
const audio = createAudio(store);

// DOM References
const el = {
  petName: document.getElementById('pet-name'),
  btnRename: document.getElementById('btn-rename'),
  stagePill: document.getElementById('stage-pill'),
  growthFill: document.getElementById('growth-fill'),
  growthLabel: document.getElementById('growth-label'),
  fishCount: document.getElementById('fish-count'),
  btnAudio: document.getElementById('btn-audio'),
  audioIcon: document.getElementById('audio-icon'),
  btnSettings: document.getElementById('btn-settings'),

  statsEgg: document.getElementById('stats-egg'),
  statsBird: document.getElementById('stats-bird'),
  valWarmth: document.getElementById('val-warmth'),
  barWarmth: document.getElementById('bar-warmth'),
  valHatch: document.getElementById('val-hatch'),
  barHatch: document.getElementById('bar-hatch'),
  valEggHabitat: document.getElementById('val-egg-habitat'),
  barEggHabitat: document.getElementById('bar-egg-habitat'),

  valHunger: document.getElementById('val-hunger'),
  barHunger: document.getElementById('bar-hunger'),
  valMood: document.getElementById('val-mood'),
  barMood: document.getElementById('bar-mood'),
  valHabitat: document.getElementById('val-habitat'),
  barHabitat: document.getElementById('bar-habitat'),
  valEnergy: document.getElementById('val-energy'),
  barEnergy: document.getElementById('bar-energy'),

  swampCanvas: document.getElementById('swamp-canvas'),
  chipSleep: document.getElementById('chip-sleep'),
  chipDemo: document.getElementById('chip-demo'),
  toastStack: document.getElementById('toast-stack'),
  stageHint: document.getElementById('stage-hint'),

  btnPrimaryCare: document.getElementById('btn-primary-care'),
  iconPrimaryCare: document.getElementById('icon-primary-care'),
  labelPrimaryCare: document.getElementById('label-primary-care'),
  btnBow: document.getElementById('btn-bow'),
  labelBow: document.getElementById('label-bow'),
  btnClatter: document.getElementById('btn-clatter'),
  btnClean: document.getElementById('btn-clean'),
  btnSleep: document.getElementById('btn-sleep'),
  labelSleep: document.getElementById('label-sleep'),
  btnGames: document.getElementById('btn-games'),
  btnBook: document.getElementById('btn-book'),
  bookBadge: document.getElementById('book-badge'),

  modalBook: document.getElementById('modal-book'),
  bookCounter: document.getElementById('book-counter'),
  bookProgressFill: document.getElementById('book-progress-fill'),
  bookList: document.getElementById('book-list'),

  modalGames: document.getElementById('modal-games'),
  btnGamesBack: document.getElementById('btn-games-back'),
  gamesTitle: document.getElementById('games-title'),
  gamesFishCount: document.getElementById('games-fish-count'),
  gamesSelector: document.getElementById('games-selector'),
  eggGamesBanner: document.getElementById('egg-games-banner'),
  gamesList: document.getElementById('games-list'),
  minigameMount: document.getElementById('minigame-mount'),

  modalSettings: document.getElementById('modal-settings'),
  settingsFishCount: document.getElementById('settings-fish-count'),
  hatsStageHint: document.getElementById('hats-stage-hint'),
  hatsGrid: document.getElementById('hats-grid'),
  toggleDemo: document.getElementById('toggle-demo'),
  toggleSound: document.getElementById('toggle-sound'),
  renameForm: document.getElementById('rename-form'),
  inputPetName: document.getElementById('input-pet-name'),
  themeChips: document.getElementById('theme-chips'),
  btnResetSave: document.getElementById('btn-reset-save'),
};

let activeModal = null; // null | 'book' | 'games' | 'settings'
let tapToggle = false;
let resetArmed = false;
let resetTimer = null;
let audioUnlocked = false;
let lastPrimaryIconId = null;
let lastAudioIconId = null;

function ensureAudioUnlock() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audio.unlock();
}

document.addEventListener('pointerdown', ensureAudioUnlock, { passive: true });
document.addEventListener('keydown', ensureAudioUnlock, { passive: true });

/**
 * Draws a pixel icon into a small HUD/modal canvas with integer scaling.
 */
function paintIconCanvas(canvas, iconId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Use crisp scale fitted to canvas size (icons are typically 12x12 or 16x16)
  const scale = Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / 16));
  const offset = Math.floor((canvas.width - 16 * scale) / 2);
  drawPixelIcon(ctx, iconId, Math.max(0, offset), Math.max(0, offset), scale);
}

/**
 * Draws all static [data-icon] canvases in the initial DOM.
 */
function paintAllStaticIcons() {
  const canvases = document.querySelectorAll('canvas.pixel-icon[data-icon]');
  for (const canvas of canvases) {
    const iconId = canvas.dataset.icon;
    if (iconId) {
      paintIconCanvas(canvas, iconId);
    }
  }
}

/**
 * Displays a cozy pixel toast banner at the top of the swamp viewport.
 */
function showToast(text, variant = 'default') {
  if (!text || !el.toastStack) return;

  // Keep at most 2 active toasts so canvas remains unobstructed
  while (el.toastStack.children.length >= 2) {
    el.toastStack.firstElementChild.remove();
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  if (variant === 'book') toast.classList.add('toast--book');
  if (variant === 'warn') toast.classList.add('toast--warn');
  toast.textContent = text;
  el.toastStack.appendChild(toast);

  const duration = variant === 'book' ? 3400 : 2400;
  window.setTimeout(() => {
    toast.classList.add('is-leaving');
    window.setTimeout(() => {
      toast.remove();
    }, 240);
  }, duration);
}

/**
 * Updates a pixel stat bar width and color state (green / amber / red).
 */
function updateStatBar(barEl, valEl, value, options = {}) {
  const rounded = Math.round(value);
  if (valEl) {
    valEl.textContent = options.suffix ? `${rounded}${options.suffix}` : `${rounded}`;
  }
  if (!barEl) return;

  barEl.style.width = `${Math.max(0, Math.min(100, rounded))}%`;
  barEl.classList.remove('pixel-bar-fill--warn', 'pixel-bar-fill--low', 'pixel-bar-fill--gold', 'pixel-bar-fill--warmth');

  if (options.fixedClass) {
    barEl.classList.add(options.fixedClass);
    return;
  }

  if (rounded < 30) {
    barEl.classList.add('pixel-bar-fill--low');
  } else if (rounded < 55) {
    barEl.classList.add('pixel-bar-fill--warn');
  }
}

/**
 * Handle direct taps on the Egg or Shoebill inside the live swamp canvas.
 */
function handleTapPet() {
  ensureAudioUnlock();
  const state = store.getState();

  if (state.stage === 0) {
    const res = store.careWarmEgg();
    if (res.ok && !res.hatched) {
      audio.playTap();
      renderer.triggerEffect('warm');
    }
    return;
  }

  if (state.sleeping) {
    store.toggleSleep();
    audio.playTap();
    renderer.triggerEffect('floating_text', { text: '¡Despierto!', color: '#f4ebd0' });
    return;
  }

  tapToggle = !tapToggle;
  if (tapToggle) {
    const res = store.careBow();
    if (res.ok && !res.evolved) {
      audio.playBow();
      renderer.triggerEffect('bow');
    }
  } else {
    const res = store.careClatter();
    if (res.ok && !res.evolved) {
      audio.playClatter();
      renderer.triggerEffect('clatter');
    }
  }
}

// Initialize Swamp Renderer
const renderer = createSwampRenderer(el.swampCanvas, store, audio, {
  onTapPet: handleTapPet,
});

// Initialize Minigame Manager
const minigameManager = createMinigameManager(
  el.minigameMount,
  store,
  audio,
  (summary) => {
    renderGamesSelector();
    if (summary && summary.cancelled) {
      showGamesSelectorView();
      return;
    }
    closeModal(true);
  },
);

/* ==========================================================================
   MODAL MANAGEMENT
   ========================================================================== */
function openModal(modalName) {
  ensureAudioUnlock();
  audio.playTap();

  if (activeModal && activeModal !== modalName) {
    closeModal(true);
  }
  activeModal = modalName;

  if (modalName === 'book') {
    store.markPagesSeen();
    renderBookModal();
    el.modalBook.classList.remove('hidden');
  } else if (modalName === 'games') {
    showGamesSelectorView();
    renderGamesSelector();
    el.modalGames.classList.remove('hidden');
  } else if (modalName === 'settings') {
    disarmReset();
    renderSettingsModal();
    el.modalSettings.classList.remove('hidden');
  }
}

function closeModal(silent = false) {
  if (!activeModal) return;
  if (!silent) {
    audio.playTap();
  }

  if (activeModal === 'games' && minigameManager.isActive()) {
    minigameManager.close();
  }

  el.modalBook.classList.add('hidden');
  el.modalGames.classList.add('hidden');
  el.modalSettings.classList.add('hidden');
  el.minigameMount.classList.add('hidden');
  el.gamesSelector.classList.remove('hidden');
  el.btnGamesBack.classList.add('hidden');
  el.gamesTitle.textContent = 'Minijuegos';
  disarmReset();
  activeModal = null;
}

function showGamesSelectorView() {
  if (minigameManager.isActive()) {
    minigameManager.close();
  }
  el.minigameMount.classList.add('hidden');
  el.gamesSelector.classList.remove('hidden');
  el.btnGamesBack.classList.add('hidden');
  el.gamesTitle.textContent = 'Minijuegos';
  renderGamesSelector();
}

function launchMinigame(gameMeta) {
  ensureAudioUnlock();
  audio.playTap();
  el.gamesSelector.classList.add('hidden');
  el.minigameMount.classList.remove('hidden');
  el.btnGamesBack.classList.remove('hidden');
  el.gamesTitle.textContent = gameMeta.title;
  minigameManager.open(gameMeta.id);
}

/* ==========================================================================
   RENDERERS FOR HUD & MODALS
   ========================================================================== */
function renderHUD(state) {
  // Top Bar
  el.petName.textContent = state.name;
  el.stagePill.textContent = STAGE_NAMES[state.stage] || 'Huevo';

  const progress = state.stage >= 3 ? 100 : Math.round(state.stageProgress);
  el.growthFill.style.width = `${progress}%`;
  el.growthLabel.textContent = state.stage >= 3 ? 'MAX' : `${progress}%`;

  el.fishCount.textContent = String(state.fish);
  el.gamesFishCount.textContent = String(state.fish);
  el.settingsFishCount.textContent = String(state.fish);

  const desiredAudioIcon = state.soundEnabled ? 'sound_on' : 'sound_off';
  if (desiredAudioIcon !== lastAudioIconId) {
    lastAudioIconId = desiredAudioIcon;
    el.audioIcon.dataset.icon = desiredAudioIcon;
    paintIconCanvas(el.audioIcon, desiredAudioIcon);
  }
  el.btnAudio.setAttribute('aria-pressed', String(state.soundEnabled));

  // Stat Strip (Stage 0 Egg vs Stage 1-3 Bird)
  const isEgg = state.stage === 0;
  el.statsEgg.classList.toggle('hidden', !isEgg);
  el.statsBird.classList.toggle('hidden', isEgg);

  if (isEgg) {
    updateStatBar(el.barWarmth, el.valWarmth, state.eggWarmth, {
      suffix: '%',
      fixedClass: state.eggWarmth < 30 ? undefined : 'pixel-bar-fill--warmth',
    });
    updateStatBar(el.barHatch, el.valHatch, state.stageProgress, {
      suffix: '%',
      fixedClass: 'pixel-bar-fill--gold',
    });
    updateStatBar(el.barEggHabitat, el.valEggHabitat, state.stats.habitat);
  } else {
    updateStatBar(el.barHunger, el.valHunger, state.stats.hunger);
    updateStatBar(el.barMood, el.valMood, state.stats.mood);
    updateStatBar(el.barHabitat, el.valHabitat, state.stats.habitat);
    updateStatBar(el.barEnergy, el.valEnergy, state.stats.energy);
  }

  // Stage Chips & Hint
  el.chipSleep.classList.toggle('hidden', !state.sleeping);
  el.chipDemo.classList.toggle('hidden', !state.demoFastMode);

  if (isEgg) {
    el.stageHint.textContent = 'Toca el huevo o pulsa Calentar';
  } else if (state.sleeping) {
    el.stageHint.textContent = `${state.name} descansa entre papiros...`;
  } else {
    el.stageHint.textContent = `Toca a ${state.name} para saludarlo`;
  }

  // Dock Row 1 contextual labels & icons
  const desiredPrimaryIcon = isEgg ? 'egg' : 'food';
  if (desiredPrimaryIcon !== lastPrimaryIconId) {
    lastPrimaryIconId = desiredPrimaryIcon;
    el.iconPrimaryCare.dataset.icon = desiredPrimaryIcon;
    paintIconCanvas(el.iconPrimaryCare, desiredPrimaryIcon);
  }
  el.labelPrimaryCare.textContent = isEgg ? 'Calentar' : 'Alimentar';
  el.btnPrimaryCare.classList.toggle('dock-btn--primary-egg', isEgg);

  el.labelBow.textContent = isEgg ? 'Hablar' : 'Reverencia';
  el.btnClatter.classList.toggle('is-locked', isEgg);
  el.btnClatter.setAttribute('aria-disabled', String(isEgg));

  // Dock Row 2
  el.labelSleep.textContent = state.sleeping ? 'Despertar' : 'Dormir';
  el.btnSleep.classList.toggle('dock-btn--sleeping', state.sleeping);
  el.btnSleep.classList.toggle('is-locked', isEgg);

  // Unread Book Badge
  const unseenCount = state.unseenPages.length;
  el.bookBadge.classList.toggle('hidden', unseenCount === 0);
  if (unseenCount > 0) {
    el.bookBadge.textContent = String(unseenCount);
  }

  // Refresh open modal content smoothly
  if (activeModal === 'book') {
    renderBookModal();
  } else if (activeModal === 'settings') {
    renderSettingsModal();
  } else if (activeModal === 'games' && !minigameManager.isActive()) {
    renderGamesSelector();
  }
}

function renderBookModal() {
  const state = store.getState();
  const unlockedSet = new Set(state.unlockedPages);
  const total = BOOK_PAGES.length;
  const count = state.unlockedPages.length;

  el.bookCounter.textContent = `${count}/${total} descubiertos`;
  el.bookProgressFill.style.width = `${Math.round((count / total) * 100)}%`;

  el.bookList.textContent = '';

  for (const page of BOOK_PAGES) {
    const isUnlocked = unlockedSet.has(page.id);
    const card = document.createElement('article');
    card.className = isUnlocked ? 'book-card' : 'book-card book-card--locked';

    const top = document.createElement('div');
    top.className = 'book-card-top';

    const iconBox = document.createElement('div');
    iconBox.className = 'book-icon-box';
    const iconCanvas = document.createElement('canvas');
    iconCanvas.width = 32;
    iconCanvas.height = 32;
    iconCanvas.className = 'pixel-icon';
    paintIconCanvas(iconCanvas, page.iconId);
    iconBox.appendChild(iconCanvas);

    const meta = document.createElement('div');
    meta.className = 'book-card-meta';

    const tags = document.createElement('div');
    tags.className = 'book-card-tags';

    const numSpan = document.createElement('span');
    numSpan.className = 'book-page-num';
    numSpan.textContent = `PÁG. ${page.id}`;

    const catSpan = document.createElement('span');
    catSpan.className = 'book-category';
    catSpan.textContent = page.category;

    tags.append(numSpan, catSpan);

    const title = document.createElement('h3');
    title.className = 'book-card-title';
    title.textContent = isUnlocked ? page.title : 'Página por descubrir';

    const subtitle = document.createElement('p');
    subtitle.className = 'book-card-subtitle';
    subtitle.textContent = isUnlocked ? page.subtitle : 'Entrada bloqueada del humedal';

    meta.append(tags, title, subtitle);
    top.append(iconBox, meta);
    card.appendChild(top);

    if (isUnlocked) {
      const fact = document.createElement('p');
      fact.className = 'book-card-fact';
      fact.textContent = page.fact;

      const note = document.createElement('p');
      note.className = 'book-card-note';
      note.textContent = `Dato curioso: ${page.funNote}`;

      card.append(fact, note);
    } else {
      const hint = document.createElement('p');
      hint.className = 'book-unlock-hint';
      hint.textContent = `Pista: ${page.unlockHint}`;
      card.appendChild(hint);
    }

    el.bookList.appendChild(card);
  }
}

function renderGamesSelector() {
  const state = store.getState();
  el.eggGamesBanner.classList.toggle('hidden', state.stage !== 0);
  el.gamesList.textContent = '';

  for (const game of MINIGAMES) {
    const bestScore = game.id === 'fishing' ? state.bestFishingScore : state.bestRhythmScore;

    const card = document.createElement('article');
    card.className = 'game-card';

    const top = document.createElement('div');
    top.className = 'game-card-top';

    const head = document.createElement('div');
    head.className = 'game-card-head';

    const emoji = document.createElement('div');
    emoji.className = 'game-emoji';
    emoji.textContent = game.icon;

    const title = document.createElement('h3');
    title.className = 'game-card-title';
    title.textContent = game.title;

    head.append(emoji, title);

    const badge = document.createElement('span');
    badge.className = 'game-badge';
    badge.textContent = game.badge;

    top.append(head, badge);

    const desc = document.createElement('p');
    desc.className = 'game-card-desc';
    desc.textContent = game.subtitle;

    const foot = document.createElement('div');
    foot.className = 'game-card-foot';

    const best = document.createElement('span');
    best.className = 'game-best';
    best.textContent = `Récord: ${bestScore} pts`;

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'pixel-btn pixel-btn--primary';
    playBtn.textContent = 'Jugar';
    playBtn.dataset.gameId = game.id;
    playBtn.addEventListener('click', () => launchMinigame(game));

    foot.append(best, playBtn);
    card.append(top, desc, foot);
    el.gamesList.appendChild(card);
  }
}

function paintHatPreview(canvas, hatId) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!hatId) {
    ctx.strokeStyle = '#6d8a7a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(32, 28);
    ctx.moveTo(32, 8);
    ctx.lineTo(12, 28);
    ctx.stroke();
    return;
  }

  const spriteKey = `hat_${hatId}`;
  drawSprite(ctx, spriteKey, 8, 8, 2);
}

function renderSettingsModal() {
  const state = store.getState();

  el.settingsFishCount.textContent = String(state.fish);
  el.toggleDemo.setAttribute('aria-checked', String(state.demoFastMode));
  el.toggleSound.setAttribute('aria-checked', String(state.soundEnabled));

  if (document.activeElement !== el.inputPetName) {
    el.inputPetName.value = state.name;
  }

  el.hatsStageHint.textContent =
    state.stage === 0
      ? 'Puedes coleccionar sombreros desde ya; aparecerán en su cabeza al nacer.'
      : `Elige un sombrero para ${state.name} (se ve en vivo en el humedal).`;

  // Theme chips
  const chips = el.themeChips.querySelectorAll('.theme-chip');
  for (const chip of chips) {
    chip.classList.toggle('is-active', chip.dataset.theme === state.timeTheme);
  }

  // Hats Grid
  el.hatsGrid.textContent = '';
  for (const hat of HATS) {
    const isNone = hat.id === null;
    const isOwned = isNone || state.ownedHats.includes(hat.id);
    const isEquipped = state.activeHat === hat.id;
    const canAfford = state.fish >= hat.cost;

    const card = document.createElement('div');
    card.className = isEquipped ? 'hat-card hat-card--active' : 'hat-card';

    const preview = document.createElement('div');
    preview.className = 'hat-preview';
    const previewCanvas = document.createElement('canvas');
    previewCanvas.width = 44;
    previewCanvas.height = 36;
    previewCanvas.className = 'pixel-icon';
    paintHatPreview(previewCanvas, hat.id);
    preview.appendChild(previewCanvas);

    const name = document.createElement('div');
    name.className = 'hat-name';
    name.textContent = hat.name;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hat-action-btn';
    btn.dataset.hatId = hat.id === null ? 'none' : hat.id;

    if (isEquipped) {
      btn.textContent = 'Equipado';
      btn.classList.add('hat-action-btn--equipped');
    } else if (isOwned) {
      btn.textContent = 'Equipar';
    } else {
      btn.textContent = `🐟 ${hat.cost}`;
      if (!canAfford) {
        btn.classList.add('hat-action-btn--locked');
      }
    }

    btn.addEventListener('click', () => {
      ensureAudioUnlock();
      const res = store.buyOrEquipHat(hat.id);
      if (res.ok) {
        audio.playTap();
        if (res.purchased) {
          audio.playPageUnlock();
        }
      } else {
        audio.playMiss();
      }
    });

    card.append(preview, name, btn);
    el.hatsGrid.appendChild(card);
  }
}

/* ==========================================================================
   SAFE 2-TAP RESET
   ========================================================================== */
function disarmReset() {
  resetArmed = false;
  if (resetTimer) {
    window.clearTimeout(resetTimer);
    resetTimer = null;
  }
  el.btnResetSave.classList.remove('is-confirming');
  el.btnResetSave.textContent = 'Reiniciar partida';
}

el.btnResetSave.addEventListener('click', () => {
  ensureAudioUnlock();
  if (!resetArmed) {
    resetArmed = true;
    audio.playTap();
    el.btnResetSave.classList.add('is-confirming');
    el.btnResetSave.textContent = '¿Seguro? Toca otra vez para borrar';
    resetTimer = window.setTimeout(disarmReset, 4000);
    return;
  }

  disarmReset();
  store.resetSave();
  audio.playTap();
  closeModal(true);
});

/* ==========================================================================
   EVENT BINDINGS — CARE DOCK & TOP BAR
   ========================================================================== */
el.btnPrimaryCare.addEventListener('click', () => {
  ensureAudioUnlock();
  const state = store.getState();
  if (state.stage === 0) {
    const res = store.careWarmEgg();
    if (res.ok && !res.hatched) {
      audio.playTap();
      renderer.triggerEffect('warm');
    }
    return;
  }

  const res = store.careFeed();
  if (res.ok) {
    audio.playEat();
    if (!res.evolved) {
      renderer.triggerEffect('feed', { foodType: res.foodType });
    }
  }
});

el.btnBow.addEventListener('click', () => {
  ensureAudioUnlock();
  const res = store.careBow();
  if (res.ok) {
    audio.playBow();
    if (!res.hatched && !res.evolved) {
      renderer.triggerEffect(store.getState().stage === 0 ? 'warm' : 'bow');
    }
  }
});

el.btnClatter.addEventListener('click', () => {
  ensureAudioUnlock();
  const res = store.careClatter();
  if (res.ok) {
    audio.playClatter();
    if (!res.evolved) {
      renderer.triggerEffect('clatter');
    }
  } else {
    audio.playTap();
  }
});

el.btnClean.addEventListener('click', () => {
  ensureAudioUnlock();
  const res = store.careClean();
  if (res.ok) {
    audio.playClean();
    if (!res.hatched && !res.evolved) {
      renderer.triggerEffect('clean');
    }
  }
});

el.btnSleep.addEventListener('click', () => {
  ensureAudioUnlock();
  const res = store.toggleSleep();
  if (res.ok) {
    if (res.sleeping) {
      audio.playSleep();
    } else {
      audio.playTap();
    }
  } else {
    audio.playTap();
  }
});

el.btnGames.addEventListener('click', () => openModal('games'));
el.btnBook.addEventListener('click', () => openModal('book'));
el.btnSettings.addEventListener('click', () => openModal('settings'));

el.btnRename.addEventListener('click', () => {
  openModal('settings');
  window.setTimeout(() => {
    el.inputPetName.focus();
    el.inputPetName.select();
  }, 60);
});

el.btnAudio.addEventListener('click', () => {
  ensureAudioUnlock();
  const next = !store.getState().soundEnabled;
  store.setSoundEnabled(next);
  if (next) {
    audio.playTap();
  }
});

el.toggleDemo.addEventListener('click', () => {
  ensureAudioUnlock();
  const next = !store.getState().demoFastMode;
  store.setDemoFastMode(next);
  audio.playTap();
  showToast(next ? '⚡ Modo Demo Rápido activado (x2.5)' : 'Modo Demo desactivado');
});

el.toggleSound.addEventListener('click', () => {
  ensureAudioUnlock();
  const next = !store.getState().soundEnabled;
  store.setSoundEnabled(next);
  if (next) {
    audio.playTap();
  }
});

el.renameForm.addEventListener('submit', (event) => {
  event.preventDefault();
  ensureAudioUnlock();
  const raw = el.inputPetName.value.trim();
  if (!raw) return;
  const updated = store.setName(raw);
  audio.playTap();
  showToast(`¡Nombre guardado: ${updated.name}!`);
});

el.themeChips.addEventListener('click', (event) => {
  const btn = event.target.closest('.theme-chip');
  if (!btn) return;
  ensureAudioUnlock();
  store.setTimeTheme(btn.dataset.theme);
  audio.playTap();
});

el.btnGamesBack.addEventListener('click', () => {
  audio.playTap();
  showGamesSelectorView();
});

// Close buttons for all modals
document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => closeModal());
});

// Close modal on Escape key
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && activeModal) {
    closeModal();
  }
});

/* ==========================================================================
   STORE SUBSCRIPTIONS & LIFECYCLE EVENTS
   ========================================================================== */
store.on('hatch', () => {
  audio.playHatch();
  renderer.triggerEffect('hatch');
});

store.on('evolve', () => {
  audio.playEvolve();
  renderer.triggerEffect('evolve');
});

store.on('page_unlocked', (page) => {
  audio.playPageUnlock();
  showToast(`📖 ¡Nueva página! ${page.title}`, 'book');
});

store.on('notify', (payload) => {
  if (!payload || !payload.text) return;
  showToast(payload.text, payload.type === 'warn' ? 'warn' : 'default');
});

store.subscribe(renderHUD);

/* ==========================================================================
   BOOT
   ========================================================================== */
store.tick();
paintAllStaticIcons();
renderHUD(store.getState());
renderer.start();

// Gentle periodic tick for passive stats while app stays open
window.setInterval(() => {
  if (!document.hidden) {
    store.tick();
  }
}, 15000);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    store.tick();
  }
});
