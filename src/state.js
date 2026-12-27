/**
 * Persistent reactive game state store for Picozapato (Balaeniceps rex).
 * Handles localStorage persistence, schema sanitization, passive time ticks,
 * care actions, minigame rewards, hat shop/equip, and Field Journal unlocks.
 */

import { BOOK_PAGES, HATS, STAGE_NAMES } from './bookData.js';

const STORAGE_KEY = 'picozapato_save_v1';
const VALID_THEMES = ['auto', 'dawn', 'day', 'dusk', 'night'];
const VALID_PAGE_IDS = new Set(BOOK_PAGES.map((page) => page.id));
const VALID_HAT_IDS = new Set(HATS.map((hat) => hat.id).filter(Boolean));
const MAX_OFFLINE_MINUTES = 120;
const MIN_STAT = 10;
const MAX_STAGE = 4;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundStat(value) {
  return Math.round(clamp(value, MIN_STAT, 100) * 100) / 100;
}

function roundPercent(value) {
  return Math.round(clamp(value, 0, 100) * 100) / 100;
}

function toNonNegInt(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.floor(num);
}

function sanitizeName(str, fallback = 'Rex') {
  if (typeof str !== 'string') return fallback;
  const cleaned = str.replace(/\s+/g, ' ').trim().slice(0, 16);
  return cleaned.length > 0 ? cleaned : fallback;
}

function createDefaultState(now = Date.now()) {
  return {
    name: 'Rex',
    stage: 0, // 0=Egg, 1=Chick, 2=Juvenile, 3=Adult, 4=Soberano
    stageProgress: 0, // 0..100
    stats: {
      hunger: 80,
      mood: 80,
      habitat: 85,
      energy: 90,
    },
    fish: 10,
    eggWarmth: 25, // 0..100 when stage === 0
    totalFeeds: 0,
    totalBows: 0,
    totalClatters: 0,
    totalCleans: 0,
    totalFishCaught: 0,
    bestFishingScore: 0,
    bestRhythmScore: 0,
    bestGliderScore: 0,
    unlockedPages: [1],
    unseenPages: [],
    ownedHats: ['none'],
    activeHat: null,
    sleeping: false,
    demoFastMode: false,
    soundEnabled: true,
    musicEnabled: true,
    timeTheme: 'auto',
    lastTickAt: now,
    createdAt: now,
  };
}

function migrateAndSanitize(raw) {
  const now = Date.now();
  const base = createDefaultState(now);
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const stage = clamp(toNonNegInt(raw.stage, base.stage), 0, MAX_STAGE);
  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};

  const unlockedSet = new Set([1]);
  if (Array.isArray(raw.unlockedPages)) {
    for (const id of raw.unlockedPages) {
      const n = Number(id);
      if (VALID_PAGE_IDS.has(n)) unlockedSet.add(n);
    }
  }
  const unlockedPages = Array.from(unlockedSet).sort((a, b) => a - b);

  const unseenSet = new Set();
  if (Array.isArray(raw.unseenPages)) {
    for (const id of raw.unseenPages) {
      const n = Number(id);
      if (unlockedSet.has(n)) unseenSet.add(n);
    }
  }
  const unseenPages = Array.from(unseenSet).sort((a, b) => a - b);

  const ownedSet = new Set(['none']);
  if (Array.isArray(raw.ownedHats)) {
    for (const id of raw.ownedHats) {
      if (id === 'none' || VALID_HAT_IDS.has(id)) {
        ownedSet.add(id);
      }
    }
  }
  const ownedHats = Array.from(ownedSet);

  let activeHat = null;
  if (typeof raw.activeHat === 'string' && VALID_HAT_IDS.has(raw.activeHat) && ownedSet.has(raw.activeHat)) {
    activeHat = raw.activeHat;
  }

  const timeTheme = VALID_THEMES.includes(raw.timeTheme) ? raw.timeTheme : base.timeTheme;
  const lastTickAt = Number.isFinite(Number(raw.lastTickAt)) ? Number(raw.lastTickAt) : now;
  const createdAt = Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : now;

  // Clean v1/v2 -> v3 migration: returning Stage 3 Adults at 100% can evolve into Stage 4 (Soberano).
  let migratedProgress = Math.round(clamp(Number(raw.stageProgress) || 0, 0, 100));
  if (stage === 3 && migratedProgress >= 100) {
    migratedProgress = 0;
  }

  return {
    name: sanitizeName(raw.name, base.name),
    stage,
    stageProgress: stage === MAX_STAGE ? 100 : migratedProgress,
    stats: {
      hunger: roundStat(Number.isFinite(Number(rawStats.hunger)) ? Number(rawStats.hunger) : base.stats.hunger),
      mood: roundStat(Number.isFinite(Number(rawStats.mood)) ? Number(rawStats.mood) : base.stats.mood),
      habitat: roundStat(Number.isFinite(Number(rawStats.habitat)) ? Number(rawStats.habitat) : base.stats.habitat),
      energy: roundStat(Number.isFinite(Number(rawStats.energy)) ? Number(rawStats.energy) : base.stats.energy),
    },
    fish: toNonNegInt(raw.fish, base.fish),
    eggWarmth: roundPercent(Number.isFinite(Number(raw.eggWarmth)) ? Number(raw.eggWarmth) : base.eggWarmth),
    totalFeeds: toNonNegInt(raw.totalFeeds, 0),
    totalBows: toNonNegInt(raw.totalBows, 0),
    totalClatters: toNonNegInt(raw.totalClatters, 0),
    totalCleans: toNonNegInt(raw.totalCleans, 0),
    totalFishCaught: toNonNegInt(raw.totalFishCaught, 0),
    bestFishingScore: toNonNegInt(raw.bestFishingScore, 0),
    bestRhythmScore: toNonNegInt(raw.bestRhythmScore, 0),
    bestGliderScore: toNonNegInt(raw.bestGliderScore, 0),
    unlockedPages,
    unseenPages,
    ownedHats,
    activeHat,
    sleeping: stage >= 1 ? Boolean(raw.sleeping) : false,
    demoFastMode: Boolean(raw.demoFastMode),
    soundEnabled: typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : true,
    musicEnabled: typeof raw.musicEnabled === 'boolean' ? raw.musicEnabled : true,
    timeTheme,
    lastTickAt,
    createdAt,
  };
}

function readStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function writeStorage(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or restricted context errors gracefully.
  }
}

function isPageConditionMet(pageId, state) {
  switch (pageId) {
    case 1:
      return true;
    case 2:
      return state.stage >= 1;
    case 3:
      return state.totalFeeds >= 3;
    case 4:
      return state.totalBows >= 3;
    case 5:
      return state.totalClatters >= 3 || state.stage >= 2;
    case 6:
      return state.totalFishCaught >= 3;
    case 7:
      return state.totalCleans >= 3;
    case 8:
      return state.stage >= 3;
    case 9:
      return state.stage >= 4;
    default:
      return false;
  }
}

function cloneState(state) {
  return {
    ...state,
    stats: { ...state.stats },
    unlockedPages: [...state.unlockedPages],
    unseenPages: [...state.unseenPages],
    ownedHats: [...state.ownedHats],
  };
}

export function createStore() {
  let state = migrateAndSanitize(readStorage());
  const listeners = new Map();

  function on(eventName, fn) {
    if (typeof fn !== 'function') return () => {};
    let set = listeners.get(eventName);
    if (!set) {
      set = new Set();
      listeners.set(eventName, set);
    }
    set.add(fn);
    return () => {
      set.delete(fn);
    };
  }

  function emit(eventName, payload) {
    const set = listeners.get(eventName);
    if (!set || set.size === 0) return;
    for (const fn of Array.from(set)) {
      try {
        fn(payload);
      } catch {
        // Keep store resilient even if a subscriber throws.
      }
    }
  }

  function getState() {
    return cloneState(state);
  }

  function subscribe(fn) {
    return on('change', fn);
  }

  function save() {
    writeStorage(state);
  }

  function notifyChange() {
    save();
    emit('change', getState());
  }

  function checkBookUnlocks(silent = false) {
    const newlyUnlocked = [];
    for (const page of BOOK_PAGES) {
      if (!state.unlockedPages.includes(page.id) && isPageConditionMet(page.id, state)) {
        state.unlockedPages.push(page.id);
        if (!silent && !state.unseenPages.includes(page.id)) {
          state.unseenPages.push(page.id);
        }
        newlyUnlocked.push(page);
      }
    }

    if (newlyUnlocked.length > 0) {
      state.unlockedPages.sort((a, b) => a - b);
      state.unseenPages.sort((a, b) => a - b);
      if (!silent) {
        for (const page of newlyUnlocked) {
          emit('page_unlocked', page);
        }
      }
    }
    return newlyUnlocked;
  }

  function addStageProgress(delta) {
    if (state.stage >= MAX_STAGE) {
      state.stageProgress = 100;
      return { stageChanged: false, hatched: false, evolved: false };
    }

    const nextProgress = state.stageProgress + delta;
    if (nextProgress >= 100) {
      const prevStage = state.stage;
      state.stage = Math.min(MAX_STAGE, state.stage + 1);
      state.stageProgress = state.stage === MAX_STAGE ? 100 : 0;

      if (prevStage === 0 && state.stage === 1) {
        state.eggWarmth = 100;
        state.sleeping = false;
        state.stats.hunger = Math.max(state.stats.hunger, 82);
        state.stats.mood = Math.max(state.stats.mood, 92);
        state.stats.energy = Math.max(state.stats.energy, 88);
        const snap = getState();
        emit('hatch', { stage: 1, stageName: STAGE_NAMES[1], state: snap });
        emit('notify', {
          text: `¡${state.name} salió del huevo! ¡Bienvenido, polluelo!`,
          type: 'celebration',
        });
        return { stageChanged: true, hatched: true, evolved: false };
      }

      const snap = getState();
      emit('evolve', {
        fromStage: prevStage,
        stage: state.stage,
        stageName: STAGE_NAMES[state.stage],
        state: snap,
      });
      emit('notify', {
        text:
          state.stage === MAX_STAGE
            ? `¡${state.name} alcanzó la etapa final ${STAGE_NAMES[state.stage]}!`
            : `¡${state.name} creció a etapa ${STAGE_NAMES[state.stage]}!`,
        type: 'celebration',
      });
      return { stageChanged: true, hatched: false, evolved: true };
    }

    state.stageProgress = Math.round(clamp(nextProgress, 0, 100));
    return { stageChanged: false, hatched: false, evolved: false };
  }

  function progressMultiplier() {
    return state.demoFastMode ? 2.5 : 1;
  }

  // Ensure initial state has consistent page unlocks without firing unseen alerts on boot.
  checkBookUnlocks(true);
  save();

  function tick(nowMs = Date.now()) {
    const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    const elapsedMs = now - state.lastTickAt;
    if (elapsedMs < 1000) {
      if (elapsedMs < 0) {
        state.lastTickAt = now;
        save();
      }
      return getState();
    }

    const dtMin = Math.min(elapsedMs / 60000, MAX_OFFLINE_MINUTES);
    state.lastTickAt = now;

    if (state.stage === 0) {
      state.eggWarmth = roundPercent(Math.max(MIN_STAT, state.eggWarmth - dtMin * 0.45));
      state.stats.habitat = roundStat(state.stats.habitat - dtMin * 0.25);
    } else if (state.sleeping) {
      state.stats.energy = roundStat(state.stats.energy + dtMin * 3.5);
      state.stats.hunger = roundStat(state.stats.hunger - dtMin * 0.35);
      state.stats.mood = roundStat(state.stats.mood - dtMin * 0.2);
      state.stats.habitat = roundStat(state.stats.habitat - dtMin * 0.25);
    } else {
      state.stats.hunger = roundStat(state.stats.hunger - dtMin * 0.9);
      state.stats.mood = roundStat(state.stats.mood - dtMin * 0.65);
      state.stats.habitat = roundStat(state.stats.habitat - dtMin * 0.55);
      state.stats.energy = roundStat(state.stats.energy - dtMin * 0.5);
    }

    notifyChange();
    return getState();
  }

  function careWarmEgg() {
    if (state.stage !== 0) {
      emit('notify', { text: `${state.name} ya salió del huevo.`, type: 'info' });
      return { ok: false, state: getState() };
    }

    state.eggWarmth = roundPercent(state.eggWarmth + 20);
    state.stats.mood = roundStat(state.stats.mood + 6);
    state.lastTickAt = Date.now();

    const progressGain = state.demoFastMode ? 50 : 25;
    emit('action', { type: 'warm', eggWarmth: state.eggWarmth });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, ...growth, unlockedPages, state: getState() };
  }

  function careFeed() {
    if (state.stage < 1) {
      emit('notify', { text: 'Primero calienta el huevo hasta que eclosione.', type: 'info' });
      return { ok: false, state: getState() };
    }

    state.sleeping = false;
    state.lastTickAt = Date.now();

    let foodType = 'tadpole';
    let fishCost = 0;

    if (state.fish >= 2) {
      fishCost = 2;
      foodType = 'lungfish';
      state.fish -= 2;
      state.stats.hunger = roundStat(state.stats.hunger + 30);
      state.stats.mood = roundStat(state.stats.mood + 10);
    } else {
      state.stats.hunger = roundStat(state.stats.hunger + 18);
      state.stats.mood = roundStat(state.stats.mood + 4);
    }

    state.totalFeeds += 1;
    const progressGain = Math.round(16 * progressMultiplier());
    emit('action', { type: 'feed', foodType, fishCost });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, foodType, fishCost, ...growth, unlockedPages, state: getState() };
  }

  function careBow() {
    state.lastTickAt = Date.now();

    if (state.stage === 0) {
      state.eggWarmth = roundPercent(state.eggWarmth + 8);
      state.stats.mood = roundStat(state.stats.mood + 10);
      const progressGain = Math.round(12 * progressMultiplier());
      emit('action', { type: 'bow', stage: 0 });
      const growth = addStageProgress(progressGain);
      const unlockedPages = checkBookUnlocks();
      notifyChange();
      return { ok: true, ...growth, unlockedPages, state: getState() };
    }

    state.sleeping = false;
    state.stats.mood = roundStat(state.stats.mood + 18);
    state.totalBows += 1;
    const progressGain = Math.round(10 * progressMultiplier());
    emit('action', { type: 'bow', stage: state.stage });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, ...growth, unlockedPages, state: getState() };
  }

  function careClatter() {
    if (state.stage < 1) {
      emit('notify', { text: 'Espera a que nazca para escuchar su clac-clac.', type: 'info' });
      return { ok: false, state: getState() };
    }

    state.sleeping = false;
    state.lastTickAt = Date.now();
    state.stats.mood = roundStat(state.stats.mood + 15);
    state.stats.energy = roundStat(state.stats.energy - 5);
    state.totalClatters += 1;

    const progressGain = Math.round(12 * progressMultiplier());
    emit('action', { type: 'clatter', stage: state.stage });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, ...growth, unlockedPages, state: getState() };
  }

  function careClean() {
    state.lastTickAt = Date.now();
    state.stats.habitat = roundStat(state.stats.habitat + 35);
    state.stats.mood = roundStat(state.stats.mood + 8);
    state.totalCleans += 1;

    const progressGain = Math.round(12 * progressMultiplier());
    emit('action', { type: 'clean', stage: state.stage });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, ...growth, unlockedPages, state: getState() };
  }

  function careStretchWings() {
    if (state.stage < 1) {
      emit('notify', { text: 'Espera a que nazca para ver desplegar sus alas.', type: 'info' });
      return { ok: false, state: getState() };
    }

    state.sleeping = false;
    state.lastTickAt = Date.now();
    state.stats.mood = roundStat(state.stats.mood + 10);

    const progressGain = Math.round(8 * progressMultiplier());
    emit('action', { type: 'wings', stage: state.stage });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, ...growth, unlockedPages, state: getState() };
  }

  function toggleSleep() {
    if (state.stage === 0) {
      emit('notify', { text: 'El huevo ya descansa abrigado en su nido.', type: 'info' });
      return { ok: false, sleeping: false, state: getState() };
    }

    state.lastTickAt = Date.now();
    state.sleeping = !state.sleeping;
    if (state.sleeping) {
      state.stats.energy = roundStat(state.stats.energy + 4);
      emit('action', { type: 'sleep', sleeping: true });
    } else {
      emit('action', { type: 'wake', sleeping: false });
    }

    notifyChange();
    return { ok: true, sleeping: state.sleeping, state: getState() };
  }

  function applyMinigameResult({ gameId, score = 0, fishEarned = 0, catches = 0 } = {}) {
    const safeScore = toNonNegInt(score, 0);
    const safeFish = toNonNegInt(fishEarned, 0);
    const safeCatches = toNonNegInt(catches, 0);

    state.lastTickAt = Date.now();
    state.sleeping = false;
    state.fish += safeFish;
    state.stats.mood = roundStat(state.stats.mood + 15);
    state.stats.energy = roundStat(state.stats.energy - 10);
    state.totalFishCaught += safeCatches;

    let isNewBest = false;
    if (gameId === 'fishing' && safeScore > state.bestFishingScore) {
      state.bestFishingScore = safeScore;
      isNewBest = true;
    } else if (gameId === 'rhythm') {
      if (safeScore > state.bestRhythmScore) {
        state.bestRhythmScore = safeScore;
        isNewBest = true;
      }
      if (safeScore > 0 && state.stage >= 1) {
        state.totalClatters += 1;
      }
    } else if (gameId === 'glider' && safeScore > state.bestGliderScore) {
      state.bestGliderScore = safeScore;
      isNewBest = true;
    }

    const baseProgress = clamp(20 + Math.floor(safeScore / 10), 20, 35);
    const progressGain = Math.round(baseProgress * progressMultiplier());

    emit('action', {
      type: 'minigame',
      gameId,
      score: safeScore,
      fishEarned: safeFish,
      catches: safeCatches,
      isNewBest,
    });

    const growth = addStageProgress(progressGain);
    const unlockedPages = checkBookUnlocks();
    notifyChange();
    return { ok: true, isNewBest, ...growth, unlockedPages, state: getState() };
  }

  function buyOrEquipHat(hatId) {
    const normalized = hatId === 'none' || hatId === '' || hatId === undefined ? null : hatId;

    if (normalized === null) {
      state.activeHat = null;
      emit('action', { type: 'hat', hatId: null, purchased: false });
      notifyChange();
      return { ok: true, purchased: false, activeHat: null, state: getState() };
    }

    const hat = HATS.find((item) => item.id === normalized);
    if (!hat) {
      return { ok: false, reason: 'invalid_hat', state: getState() };
    }

    if (state.ownedHats.includes(hat.id)) {
      state.activeHat = hat.id;
      emit('action', { type: 'hat', hatId: hat.id, purchased: false });
      notifyChange();
      return { ok: true, purchased: false, activeHat: hat.id, state: getState() };
    }

    if (state.fish < hat.cost) {
      emit('notify', {
        text: `Necesitas ${hat.cost} peces para ${hat.name}.`,
        type: 'warn',
      });
      return {
        ok: false,
        reason: 'not_enough_fish',
        needed: hat.cost - state.fish,
        state: getState(),
      };
    }

    state.fish -= hat.cost;
    state.ownedHats.push(hat.id);
    state.activeHat = hat.id;
    emit('action', { type: 'hat', hatId: hat.id, purchased: true });
    emit('notify', { text: `¡Desbloqueaste ${hat.name}!`, type: 'celebration' });
    notifyChange();
    return { ok: true, purchased: true, activeHat: hat.id, state: getState() };
  }

  function markPagesSeen() {
    if (state.unseenPages.length === 0) return;
    state.unseenPages = [];
    notifyChange();
  }

  function setName(str) {
    const next = sanitizeName(str, state.name);
    if (next === state.name) return getState();
    state.name = next;
    notifyChange();
    return getState();
  }

  function setDemoFastMode(bool) {
    state.demoFastMode = Boolean(bool);
    notifyChange();
    return getState();
  }

  function setSoundEnabled(bool) {
    state.soundEnabled = Boolean(bool);
    notifyChange();
    return getState();
  }

  function setMusicEnabled(bool) {
    state.musicEnabled = Boolean(bool);
    notifyChange();
    return getState();
  }

  function setTimeTheme(mode) {
    if (!VALID_THEMES.includes(mode)) return getState();
    state.timeTheme = mode;
    notifyChange();
    return getState();
  }

  function resetSave() {
    state = createDefaultState(Date.now());
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors.
    }
    save();
    emit('action', { type: 'reset' });
    emit('notify', { text: 'Partida reiniciada. ¡Un nuevo huevo te espera!', type: 'info' });
    emit('change', getState());
    return getState();
  }

  return {
    getState,
    subscribe,
    on,
    tick,
    careWarmEgg,
    careFeed,
    careBow,
    careClatter,
    careClean,
    careStretchWings,
    toggleSleep,
    applyMinigameResult,
    buyOrEquipHat,
    markPagesSeen,
    setName,
    setDemoFastMode,
    setSoundEnabled,
    setMusicEnabled,
    setTimeTheme,
    resetSave,
  };
}
