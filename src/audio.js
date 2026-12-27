/**
 * Warm 16-bit polyphonic Web Audio API synthesizer & original soundtrack engine
 * for Picozapato (Balaeniceps rex).
 *
 * Features:
 * - Zero external dependencies; pure procedural 16-bit SoundFont-inspired voices
 *   (Celesta/Music Box, Warm Rhodes/Harp, SNES Flute with delayed vibrato,
 *   Low-Passed String Pad, Round Sub-Triangle Bass, Woody Marimba, Brushed Perc).
 * - Synthetic stereo marsh ConvolverNode reverb + master DynamicsCompressorNode.
 * - Shared original Shoebill Leitmotif arranged into 3 looping 16-bar themes:
 *   1) 'day'      — "Brisa de Papiros" (3/4 cozy waltz, 86 BPM, F Major/Lydian)
 *   2) 'night'    — "Nana del Humedal" (3/4 lullaby, 70 BPM, D Major/Bm)
 *   3) 'minigame' — "Danza del Pico"   (4/4 playful marimba bounce, 114 BPM, F Major)
 * - Upgraded warm 16-bit SFX (all 13 legacy exports preserved) + BGM ducking.
 */

const TRACK_TITLES = {
  day: 'Brisa de Papiros',
  night: 'Nana del Humedal',
  minigame: 'Danza del Pico',
};

const VALID_MOODS = new Set(['day', 'night', 'minigame']);
const SCHEDULER_INTERVAL_MS = 80;
const LOOKAHEAD_SEC = 0.18;
const CROSSFADE_SEC = 0.6;
const BGM_TARGET_GAIN = 0.24;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// --- Original 16-bar arrangements built around the Shoebill Leitmotif ---
// Core Leitmotif contour: 5 -> 1 -> 2 -> 3 -> 2 -> 7 -> 6 -> 5 (noble rise & gentle bow)

// 1) DAY — "Brisa de Papiros" (3/4 cozy waltz, 86 BPM, 6 eighth-note steps/bar x 16 = 96 steps)
const DAY_CHORDS = [
  [53, 57, 60, 64], // 1: Fmaj7
  [52, 55, 60, 64], // 2: C/E
  [50, 57, 60, 62], // 3: Dm7
  [46, 53, 57, 62], // 4: Bbmaj7
  [53, 57, 60, 64], // 5: Fmaj7
  [57, 60, 64, 67], // 6: Am7
  [55, 58, 62, 65], // 7: Gm7
  [48, 55, 58, 62], // 8: C9sus4
  [46, 53, 57, 62], // 9: Bbmaj7 (Lydian glow)
  [48, 55, 59, 64], // 10: Cmaj7/E color -> Lydian B4 spark
  [57, 60, 64, 69], // 11: Am7
  [50, 57, 60, 65], // 12: Dm7
  [55, 58, 62, 65], // 13: Gm7
  [48, 55, 58, 64], // 14: C7
  [46, 53, 57, 60], // 15: Bbmaj9/F
  [53, 57, 60, 64], // 16: Fmaj7
];

const DAY_BASS = [
  41, 40, 38, 46,
  41, 45, 43, 48,
  46, 48, 45, 50,
  43, 48, 46, 41,
];

// [stepIndex (0..95), midi, durationInSteps, voice ('flute'|'celesta'), velocity]
const DAY_MELODY = [
  // Phrase A (bars 1-4): Shoebill Leitmotif on warm SNES Flute
  [0, 72, 2, 'flute', 0.72], [2, 77, 2, 'flute', 0.8], [4, 79, 2, 'flute', 0.76],
  [6, 81, 3, 'flute', 0.85], [9, 79, 3, 'flute', 0.74],
  [12, 76, 2, 'flute', 0.74], [14, 74, 2, 'flute', 0.72], [16, 72, 2, 'flute', 0.7],
  [18, 74, 4, 'flute', 0.78], [22, 77, 2, 'celesta', 0.55],
  // Phrase A' (bars 5-8): Answer + Celesta counter-echo
  [24, 72, 2, 'flute', 0.72], [26, 77, 2, 'flute', 0.82], [28, 79, 2, 'flute', 0.78],
  [30, 81, 2, 'flute', 0.86], [32, 84, 4, 'flute', 0.84],
  [36, 82, 2, 'flute', 0.78], [38, 81, 2, 'flute', 0.76], [40, 79, 2, 'flute', 0.72],
  [42, 79, 4, 'flute', 0.74], [45, 76, 2, 'celesta', 0.52],
  // Phrase B (bars 9-12): Sparkling Celesta bridge with warm Lydian B-natural
  [48, 77, 2, 'celesta', 0.74], [50, 81, 2, 'celesta', 0.78], [52, 86, 2, 'celesta', 0.82],
  [54, 83, 3, 'celesta', 0.8], [57, 79, 3, 'celesta', 0.72],
  [60, 81, 2, 'celesta', 0.76], [62, 79, 2, 'celesta', 0.72], [64, 76, 2, 'celesta', 0.7],
  [66, 74, 4, 'flute', 0.76], [70, 77, 2, 'celesta', 0.56],
  // Phrase C (bars 13-16): Tender return & home cadence
  [72, 79, 2, 'flute', 0.78], [74, 77, 2, 'flute', 0.76], [76, 74, 2, 'flute', 0.72],
  [78, 76, 3, 'flute', 0.76], [81, 79, 3, 'flute', 0.74],
  [84, 81, 2, 'flute', 0.8], [86, 79, 2, 'flute', 0.74], [88, 77, 2, 'celesta', 0.62],
  [90, 77, 5, 'flute', 0.78], [93, 84, 3, 'celesta', 0.5],
];

// 2) NIGHT — "Nana del Humedal" (3/4 lullaby, 70 BPM, D Major/Bm, 96 steps)
const NIGHT_CHORDS = [
  [50, 54, 57, 61], // 1: Dmaj7
  [47, 54, 57, 62], // 2: Bm7
  [43, 50, 54, 59], // 3: Gmaj7
  [45, 52, 57, 61], // 4: A6
  [50, 54, 57, 61], // 5: Dmaj7
  [42, 49, 54, 57], // 6: F#m7
  [40, 47, 52, 55], // 7: Em7
  [45, 52, 57, 62], // 8: Asus4
  [43, 50, 54, 59], // 9: Gmaj7
  [45, 52, 55, 61], // 10: A7/G color
  [42, 49, 54, 57], // 11: F#m7
  [47, 54, 57, 62], // 12: Bm7
  [40, 47, 52, 55], // 13: Em7
  [45, 52, 57, 61], // 14: A7sus4
  [43, 50, 54, 57], // 15: Gmaj9/D
  [50, 54, 57, 61], // 16: Dmaj7
];

const NIGHT_BASS = [
  38, 47, 43, 45,
  38, 42, 40, 45,
  43, 45, 42, 47,
  40, 45, 43, 38,
];

// Gentle Celesta music box carrying the Shoebill Leitmotif in D Major
const NIGHT_MELODY = [
  // Bars 1-4
  [0, 69, 2, 'celesta', 0.68], [2, 74, 2, 'celesta', 0.74], [4, 76, 2, 'celesta', 0.7],
  [6, 78, 3, 'celesta', 0.76], [9, 76, 3, 'celesta', 0.66],
  [12, 73, 2, 'celesta', 0.68], [14, 71, 2, 'celesta', 0.66], [16, 69, 2, 'celesta', 0.64],
  [18, 73, 5, 'celesta', 0.7],
  // Bars 5-8
  [24, 69, 2, 'celesta', 0.68], [26, 74, 2, 'celesta', 0.76], [28, 76, 2, 'celesta', 0.72],
  [30, 78, 2, 'celesta', 0.76], [32, 81, 4, 'celesta', 0.74],
  [36, 79, 2, 'celesta', 0.7], [38, 78, 2, 'celesta', 0.68], [40, 76, 2, 'celesta', 0.64],
  [42, 76, 5, 'flute', 0.56],
  // Bars 9-12: Dreamy high music-box glow
  [48, 74, 2, 'celesta', 0.7], [50, 78, 2, 'celesta', 0.74], [52, 83, 2, 'celesta', 0.76],
  [54, 81, 3, 'celesta', 0.74], [57, 76, 3, 'celesta', 0.66],
  [60, 78, 2, 'celesta', 0.72], [62, 76, 2, 'celesta', 0.68], [64, 73, 2, 'celesta', 0.64],
  [66, 74, 5, 'flute', 0.58],
  // Bars 13-16: Settling lullaby cadence
  [72, 76, 2, 'celesta', 0.7], [74, 74, 2, 'celesta', 0.68], [76, 71, 2, 'celesta', 0.64],
  [78, 73, 3, 'celesta', 0.68], [81, 76, 3, 'celesta', 0.66],
  [84, 78, 3, 'celesta', 0.7], [87, 76, 3, 'celesta', 0.64],
  [90, 74, 6, 'celesta', 0.72], [92, 81, 4, 'celesta', 0.42],
];

// 3) MINIGAME — "Danza del Pico" (4/4 playful upbeat, 114 BPM, 8 eighth-note steps/bar x 16 = 128 steps)
const MINI_CHORDS = [
  [53, 57, 60, 62], // 1: F6
  [52, 55, 58, 60], // 2: C7/E
  [50, 57, 60, 62], // 3: Dm7
  [46, 53, 57, 62], // 4: Bbmaj7
  [53, 57, 60, 62], // 5: F6
  [50, 57, 60, 62], // 6: Dm7
  [55, 58, 62, 65], // 7: Gm7
  [48, 55, 58, 64], // 8: C7
  [46, 53, 57, 62], // 9: Bbmaj7
  [48, 55, 58, 64], // 10: C7
  [57, 60, 64, 67], // 11: Am7
  [50, 57, 60, 65], // 12: Dm7
  [55, 58, 62, 65], // 13: Gm7
  [48, 55, 58, 64], // 14: C7
  [53, 57, 60, 64], // 15: Fmaj7
  [48, 55, 58, 62], // 16: C9sus4 turnaround
];

const MINI_BASS = [
  [41, 45], [40, 43], [38, 45], [46, 48],
  [41, 45], [50, 45], [43, 46], [48, 43],
  [46, 50], [48, 52], [45, 48], [50, 45],
  [43, 46], [48, 52], [41, 48], [48, 43],
];

// Playful syncopated Marimba + Flute leitmotif variation (0..127)
const MINI_MELODY = [
  // Bars 1-4: Bouncy marimba Shoebill Leitmotif
  [0, 72, 1, 'marimba', 0.8], [1, 77, 2, 'marimba', 0.86], [3, 79, 2, 'marimba', 0.82], [6, 81, 2, 'marimba', 0.88],
  [8, 79, 2, 'marimba', 0.8], [10, 76, 1, 'marimba', 0.76], [11, 79, 2, 'marimba', 0.8], [14, 72, 2, 'marimba', 0.76],
  [16, 74, 2, 'marimba', 0.82], [18, 77, 1, 'marimba', 0.78], [19, 81, 2, 'marimba', 0.84], [22, 79, 2, 'marimba', 0.78],
  [24, 77, 2, 'marimba', 0.82], [26, 74, 2, 'marimba', 0.76], [28, 72, 2, 'marimba', 0.76], [30, 74, 2, 'marimba', 0.78],
  // Bars 5-8: Playful climb & turnaround
  [32, 72, 1, 'marimba', 0.8], [33, 77, 2, 'marimba', 0.86], [35, 79, 2, 'marimba', 0.84], [38, 81, 2, 'marimba', 0.88],
  [40, 84, 2, 'marimba', 0.9], [42, 81, 2, 'marimba', 0.82], [44, 77, 2, 'marimba', 0.8], [46, 74, 2, 'marimba', 0.78],
  [48, 79, 2, 'marimba', 0.84], [50, 81, 1, 'marimba', 0.8], [51, 82, 2, 'marimba', 0.84], [54, 79, 2, 'marimba', 0.8],
  [56, 76, 2, 'marimba', 0.8], [58, 79, 2, 'marimba', 0.82], [60, 84, 2, 'celesta', 0.72], [62, 79, 2, 'marimba', 0.76],
  // Bars 9-12: Flute joins for joyful B-section
  [64, 81, 2, 'flute', 0.8], [66, 82, 2, 'flute', 0.82], [68, 86, 2, 'flute', 0.84], [70, 81, 2, 'marimba', 0.78],
  [72, 79, 2, 'flute', 0.8], [74, 84, 2, 'flute', 0.84], [76, 82, 2, 'flute', 0.8], [78, 79, 2, 'marimba', 0.76],
  [80, 81, 2, 'flute', 0.82], [82, 79, 1, 'marimba', 0.76], [83, 76, 2, 'flute', 0.78], [86, 79, 2, 'marimba', 0.78],
  [88, 77, 2, 'flute', 0.8], [90, 74, 2, 'marimba', 0.78], [92, 77, 2, 'flute', 0.8], [94, 81, 2, 'marimba', 0.8],
  // Bars 13-16: Bright finale & loop pickup
  [96, 82, 2, 'marimba', 0.84], [98, 81, 2, 'marimba', 0.82], [100, 79, 2, 'flute', 0.8], [102, 77, 2, 'marimba', 0.8],
  [104, 76, 2, 'marimba', 0.82], [106, 79, 2, 'flute', 0.82], [108, 84, 2, 'marimba', 0.86], [110, 81, 2, 'celesta', 0.74],
  [112, 77, 3, 'flute', 0.84], [115, 81, 2, 'marimba', 0.82], [118, 84, 2, 'celesta', 0.76],
  [120, 79, 2, 'marimba', 0.8], [122, 77, 2, 'marimba', 0.78], [124, 76, 2, 'marimba', 0.76], [126, 74, 2, 'marimba', 0.74],
];

function indexMelodyByStep(events) {
  const map = new Map();
  for (const ev of events) {
    const step = ev[0];
    let list = map.get(step);
    if (!list) {
      list = [];
      map.set(step, list);
    }
    list.push(ev);
  }
  return map;
}

const DAY_MELODY_MAP = indexMelodyByStep(DAY_MELODY);
const NIGHT_MELODY_MAP = indexMelodyByStep(NIGHT_MELODY);
const MINI_MELODY_MAP = indexMelodyByStep(MINI_MELODY);

export function createAudio(store) {
  let ctx = null;
  let noiseBuffer = null;

  // Master audio graph nodes
  let masterCompressor = null;
  let bgmLowPass = null;
  let bgmGain = null;
  let duckGain = null;
  let sfxGain = null;
  let reverbNode = null;
  let bgmReverbSend = null;
  let sfxReverbSend = null;

  // Active BGM engine state
  let currentMood = 'night';
  let activeChannelGain = null;
  let inMinigameMood = false;
  let unlocked = false;
  let schedulerTimer = null;
  let nextNoteTime = 0;
  let currentStep = 0;
  let isPlaying = false;
  let pausedByHidden = false;

  function getStoreState() {
    try {
      if (store && typeof store.getState === 'function') {
        return store.getState();
      }
    } catch {
      // Ignore store read issues.
    }
    return null;
  }

  function isSfxEnabled() {
    const st = getStoreState();
    return st ? st.soundEnabled !== false : true;
  }

  function isMusicEnabled() {
    const st = getStoreState();
    return st ? st.musicEnabled !== false : true;
  }

  function deriveMoodFromState(st) {
    if (!st) return 'day';
    if (st.stage === 0 || st.sleeping) return 'night';
    if (st.timeTheme === 'night') return 'night';
    if (st.timeTheme === 'dawn' || st.timeTheme === 'day' || st.timeTheme === 'dusk') return 'day';
    // 'auto' based on local clock
    const hour = new Date().getHours();
    return hour >= 20 || hour < 6 ? 'night' : 'day';
  }

  // Initialize starting mood cleanly from store even before AudioContext exists.
  currentMood = deriveMoodFromState(getStoreState());

  function getAudioCtor() {
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function buildMarshImpulseResponse(ac, durationSec = 1.8) {
    const sampleRate = ac.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ac.createBuffer(2, length, sampleRate);

    // Warm stereo marsh reverb tail: smooth exponential decay with simple 1-pole lowpass damping.
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      const alpha = ch === 0 ? 0.22 : 0.2;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Soft 18ms pre-swell to prevent harsh metallic early spikes
        const preSwell = Math.min(1, i / (sampleRate * 0.018));
        const decay = Math.pow(1 - t, 2.75) * preSwell;
        const white = Math.random() * 2 - 1;
        lp += alpha * (white - lp);
        data[i] = lp * decay * 0.85;
      }
    }
    return impulse;
  }

  function ensureContext() {
    try {
      const AudioCtor = getAudioCtor();
      if (!AudioCtor) return null;

      if (!ctx) {
        ctx = new AudioCtor();

        // Master compressor -> destination
        masterCompressor = ctx.createDynamicsCompressor();
        masterCompressor.threshold.setValueAtTime(-14, ctx.currentTime);
        masterCompressor.knee.setValueAtTime(18, ctx.currentTime);
        masterCompressor.ratio.setValueAtTime(3.5, ctx.currentTime);
        masterCompressor.attack.setValueAtTime(0.008, ctx.currentTime);
        masterCompressor.release.setValueAtTime(0.18, ctx.currentTime);
        masterCompressor.connect(ctx.destination);

        // Warm marsh stereo ConvolverNode reverb
        reverbNode = ctx.createConvolver();
        reverbNode.buffer = buildMarshImpulseResponse(ctx, 1.8);
        const reverbReturn = ctx.createGain();
        reverbReturn.gain.setValueAtTime(0.85, ctx.currentTime);
        reverbNode.connect(reverbReturn);
        reverbReturn.connect(masterCompressor);

        // BGM chain: activeChannelGain -> bgmLowPass (~4200Hz) -> duckGain -> bgmGain -> dry + wet reverb -> compressor
        bgmLowPass = ctx.createBiquadFilter();
        bgmLowPass.type = 'lowpass';
        bgmLowPass.frequency.setValueAtTime(4200, ctx.currentTime);
        bgmLowPass.Q.setValueAtTime(0.55, ctx.currentTime);

        duckGain = ctx.createGain();
        duckGain.gain.setValueAtTime(1, ctx.currentTime);

        bgmGain = ctx.createGain();
        bgmGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        const bgmDry = ctx.createGain();
        bgmDry.gain.setValueAtTime(0.78, ctx.currentTime);

        bgmReverbSend = ctx.createGain();
        bgmReverbSend.gain.setValueAtTime(0.28, ctx.currentTime);

        bgmLowPass.connect(duckGain);
        duckGain.connect(bgmGain);
        bgmGain.connect(bgmDry);
        bgmDry.connect(masterCompressor);
        bgmGain.connect(bgmReverbSend);
        bgmReverbSend.connect(reverbNode);

        // SFX chain: sfxGain -> compressor (+ subtle reverb send for spaciousness)
        sfxGain = ctx.createGain();
        sfxGain.gain.setValueAtTime(0.92, ctx.currentTime);
        sfxGain.connect(masterCompressor);

        sfxReverbSend = ctx.createGain();
        sfxReverbSend.gain.setValueAtTime(0.14, ctx.currentTime);
        sfxGain.connect(sfxReverbSend);
        sfxReverbSend.connect(reverbNode);

        // Cached white noise buffer for percussion & shoebill bill-clatter
        const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.25));
        noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
        const ch = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
      }

      if (ctx.state === 'suspended') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }

      return ctx;
    } catch {
      return null;
    }
  }

  function withSfx(fn) {
    if (!isSfxEnabled()) return;
    const ac = ensureContext();
    if (!ac || !sfxGain) return;
    try {
      fn(ac, ac.currentTime);
    } catch {
      // Never throw on audio synthesis issues.
    }
  }

  // --- 16-bit Polyphonic Instrument Voices ---

  function playCelesta(ac, dest, midi, start, dur, vel = 0.7) {
    const freq = midiToFreq(midi);
    const out = ac.createGain();
    const peak = Math.max(0.001, vel * 0.16);
    const releaseEnd = start + Math.max(0.18, dur + 0.35);

    out.gain.setValueAtTime(0.0001, start);
    out.gain.linearRampToValueAtTime(peak, start + 0.008);
    out.gain.exponentialRampToValueAtTime(peak * 0.38, start + 0.14);
    out.gain.exponentialRampToValueAtTime(0.0001, releaseEnd);
    out.connect(dest);

    const osc1 = ac.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);
    osc1.connect(out);

    // Subtle shimmer detune + music-box 2nd harmonic bell
    const osc2 = ac.createOscillator();
    const g2 = ac.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, start);
    osc2.detune.setValueAtTime(4, start);
    g2.gain.setValueAtTime(0.28, start);
    g2.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    osc2.connect(g2);
    g2.connect(out);

    // Tiny 4th harmonic sparkle ping
    const osc3 = ac.createOscillator();
    const g3 = ac.createGain();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(freq * 4, start);
    g3.gain.setValueAtTime(0.08, start);
    g3.gain.exponentialRampToValueAtTime(0.0005, start + 0.045);
    osc3.connect(g3);
    g3.connect(out);

    osc1.start(start);
    osc2.start(start);
    osc3.start(start);
    osc1.stop(releaseEnd + 0.02);
    osc2.stop(start + 0.2);
    osc3.stop(start + 0.07);
  }

  function playRhodes(ac, dest, midi, start, dur, vel = 0.65) {
    const freq = midiToFreq(midi);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 5.2), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.9), start + Math.max(0.2, dur));
    filter.Q.setValueAtTime(0.8, start);

    const out = ac.createGain();
    const peak = Math.max(0.001, vel * 0.14);
    const attackEnd = start + 0.01;
    const midEnd = Math.max(attackEnd + 0.02, start + Math.min(0.18, dur * 0.6));
    const end = Math.max(midEnd + 0.04, start + Math.max(0.22, dur + 0.22));

    out.gain.setValueAtTime(0.0001, start);
    out.gain.linearRampToValueAtTime(peak, attackEnd);
    out.gain.exponentialRampToValueAtTime(peak * 0.45, midEnd);
    out.gain.exponentialRampToValueAtTime(0.0001, end);

    filter.connect(out);
    out.connect(dest);

    const body = ac.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, start);
    body.connect(filter);

    const tine = ac.createOscillator();
    const tineGain = ac.createGain();
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * 2, start);
    tine.detune.setValueAtTime(-3, start);
    tineGain.gain.setValueAtTime(0.22, start);
    tineGain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
    tine.connect(tineGain);
    tineGain.connect(filter);

    body.start(start);
    tine.start(start);
    body.stop(end + 0.02);
    tine.stop(start + 0.16);
  }

  function playFlute(ac, dest, midi, start, dur, vel = 0.72) {
    const freq = midiToFreq(midi);
    const hold = Math.max(0.16, dur);
    const end = start + hold + 0.14;
    const peak = Math.max(0.001, vel * 0.145);

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3600, freq * 3.4), start);

    const out = ac.createGain();
    const attackEnd = start + Math.min(0.055, hold * 0.35);
    const sustainEnd = Math.max(attackEnd + 0.02, start + hold * 0.82);
    out.gain.setValueAtTime(0.0001, start);
    out.gain.linearRampToValueAtTime(peak, attackEnd);
    out.gain.setValueAtTime(peak * 0.88, sustainEnd);
    out.gain.exponentialRampToValueAtTime(0.0001, Math.max(sustainEnd + 0.04, end));

    filter.connect(out);
    out.connect(dest);

    const mainOsc = ac.createOscillator();
    mainOsc.type = 'sine';
    mainOsc.frequency.setValueAtTime(freq, start);
    mainOsc.connect(filter);

    // Subtle breathy 2nd harmonic
    const overtone = ac.createOscillator();
    const overtoneGain = ac.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);
    overtoneGain.gain.setValueAtTime(0.11, start);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);

    // Delayed warm vibrato LFO for SNES ocarina/flute expressiveness
    if (hold >= 0.3) {
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.3, start);
      lfoGain.gain.setValueAtTime(0.0001, start);
      lfoGain.gain.linearRampToValueAtTime(0.0001, start + 0.16);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.0085, start + Math.min(0.42, hold));
      lfo.connect(lfoGain);
      lfoGain.connect(mainOsc.frequency);
      lfo.start(start);
      lfo.stop(end + 0.02);
    }

    mainOsc.start(start);
    overtone.start(start);
    mainOsc.stop(end + 0.02);
    overtone.stop(end + 0.02);
  }

  function playPad(ac, dest, midiNotes, start, dur, vel = 0.5) {
    const hold = Math.max(0.6, dur);
    const end = start + hold + 0.45;
    const peak = Math.max(0.001, (vel * 0.075) / Math.max(1, Math.sqrt(midiNotes.length)));

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, start);
    filter.Q.setValueAtTime(0.5, start);

    const out = ac.createGain();
    out.gain.setValueAtTime(0.0001, start);
    out.gain.linearRampToValueAtTime(peak, start + 0.24);
    out.gain.setValueAtTime(peak * 0.9, start + hold * 0.78);
    out.gain.exponentialRampToValueAtTime(0.0001, end);

    filter.connect(out);
    out.connect(dest);

    for (const midi of midiNotes) {
      const freq = midiToFreq(midi);
      for (const detune of [-5, 5]) {
        const osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, start);
        osc.detune.setValueAtTime(detune, start);
        osc.connect(filter);
        osc.start(start);
        osc.stop(end + 0.02);
      }
    }
  }

  function playBass(ac, dest, midi, start, dur, vel = 0.75) {
    const freq = midiToFreq(midi);
    const end = start + Math.max(0.16, dur + 0.08);
    const peak = Math.max(0.001, vel * 0.2);

    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, start);
    filter.Q.setValueAtTime(0.7, start);

    const out = ac.createGain();
    const attackEnd = start + 0.014;
    const midEnd = Math.max(attackEnd + 0.02, start + Math.min(0.18, dur * 0.5));
    const safeEnd = Math.max(midEnd + 0.04, end);
    out.gain.setValueAtTime(0.0001, start);
    out.gain.linearRampToValueAtTime(peak, attackEnd);
    out.gain.exponentialRampToValueAtTime(peak * 0.65, midEnd);
    out.gain.exponentialRampToValueAtTime(0.0001, safeEnd);

    filter.connect(out);
    out.connect(dest);

    const tri = ac.createOscillator();
    tri.type = 'triangle';
    tri.frequency.setValueAtTime(freq, start);
    tri.connect(filter);

    const sub = ac.createOscillator();
    const subGain = ac.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, start);
    subGain.gain.setValueAtTime(0.45, start);
    sub.connect(subGain);
    subGain.connect(filter);

    tri.start(start);
    sub.start(start);
    tri.stop(end + 0.02);
    sub.stop(end + 0.02);
  }

  function playMarimba(ac, dest, midi, start, dur, vel = 0.78) {
    const freq = midiToFreq(midi);
    const decay = Math.min(0.42, Math.max(0.14, dur * 0.85));
    const end = start + decay;
    const peak = Math.max(0.001, vel * 0.17);

    const out = ac.createGain();
    out.gain.setValueAtTime(0.0001, start);
    out.gain.linearRampToValueAtTime(peak, start + 0.005);
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(dest);

    const body = ac.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(freq, start);
    body.connect(out);

    // Classic marimba 4th harmonic bar overtone
    const bar = ac.createOscillator();
    const barGain = ac.createGain();
    bar.type = 'sine';
    bar.frequency.setValueAtTime(freq * 3.98, start);
    barGain.gain.setValueAtTime(0.24, start);
    barGain.gain.exponentialRampToValueAtTime(0.0008, start + 0.036);
    bar.connect(barGain);
    barGain.connect(out);

    body.start(start);
    bar.start(start);
    body.stop(end + 0.02);
    bar.stop(start + 0.055);

    // Subtle soft wood mallet tap
    if (noiseBuffer) {
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(2800, freq * 2.6), start);
      bp.Q.setValueAtTime(3.2, start);
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.0001, start);
      nGain.gain.linearRampToValueAtTime(peak * 0.22, start + 0.002);
      nGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.014);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(start);
      src.stop(start + 0.024);
    }
  }

  function playBrush(ac, dest, kind, start, vel = 0.55) {
    if (kind === 'kick') {
      const osc = ac.createOscillator();
      const env = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(112, start);
      osc.frequency.exponentialRampToValueAtTime(48, start + 0.09);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(vel * 0.18, start + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      osc.connect(env);
      env.connect(dest);
      osc.start(start);
      osc.stop(start + 0.13);
      return;
    }

    if (kind === 'wood') {
      const osc = ac.createOscillator();
      const env = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, start);
      osc.frequency.exponentialRampToValueAtTime(520, start + 0.024);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(vel * 0.08, start + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.032);
      osc.connect(env);
      env.connect(dest);
      osc.start(start);
      osc.stop(start + 0.045);
      return;
    }

    // Soft snare/hi-hat brush
    if (!noiseBuffer) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4400, start);
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(vel * 0.065, start + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
    src.connect(hp);
    hp.connect(env);
    env.connect(dest);
    src.start(start);
    src.stop(start + 0.075);
  }

  // --- Sequencer Step Scheduler ---

  function getMoodConfig(mood) {
    if (mood === 'night') {
      return { bpm: 70, stepsPerBar: 6, totalSteps: 96 };
    }
    if (mood === 'minigame') {
      return { bpm: 114, stepsPerBar: 8, totalSteps: 128 };
    }
    return { bpm: 86, stepsPerBar: 6, totalSteps: 96 };
  }

  function scheduleStep(ac, dest, mood, stepIdx, time, stepDur) {
    if (mood === 'day') {
      const bar = Math.floor(stepIdx / 6);
      const beatInBar = stepIdx % 6;
      const chord = DAY_CHORDS[bar];
      const bassNote = DAY_BASS[bar];

      if (beatInBar === 0) {
        playBass(ac, dest, bassNote, time, stepDur * 3.8, 0.72);
        playRhodes(ac, dest, chord[0], time, stepDur * 2.4, 0.48);
        if (bar % 2 === 0) {
          playPad(ac, dest, [chord[0], chord[2]], time, stepDur * 11.4, 0.45);
        }
      } else if (beatInBar === 2) {
        playRhodes(ac, dest, chord[1], time, stepDur * 1.8, 0.42);
        playRhodes(ac, dest, chord[2], time + 0.015, stepDur * 1.8, 0.38);
      } else if (beatInBar === 3) {
        playRhodes(ac, dest, chord[3], time, stepDur * 1.6, 0.34);
      } else if (beatInBar === 4) {
        playRhodes(ac, dest, chord[1], time, stepDur * 1.7, 0.38);
        playRhodes(ac, dest, chord[2], time + 0.012, stepDur * 1.7, 0.35);
      }

      const melList = DAY_MELODY_MAP.get(stepIdx);
      if (melList) {
        for (const [, midi, durSteps, voice, vel] of melList) {
          if (voice === 'celesta') {
            playCelesta(ac, dest, midi, time, durSteps * stepDur, vel);
          } else {
            playFlute(ac, dest, midi, time, durSteps * stepDur, vel);
          }
        }
      }
      return;
    }

    if (mood === 'night') {
      const bar = Math.floor(stepIdx / 6);
      const beatInBar = stepIdx % 6;
      const chord = NIGHT_CHORDS[bar];
      const bassNote = NIGHT_BASS[bar];

      if (beatInBar === 0) {
        playBass(ac, dest, bassNote, time, stepDur * 4.5, 0.56);
        playRhodes(ac, dest, chord[0], time, stepDur * 3.2, 0.34);
        if (bar % 2 === 0) {
          playPad(ac, dest, [chord[0], chord[2]], time, stepDur * 11.5, 0.42);
        }
      } else if (beatInBar === 2) {
        playRhodes(ac, dest, chord[2], time, stepDur * 2.5, 0.3);
      } else if (beatInBar === 4) {
        playRhodes(ac, dest, chord[3], time, stepDur * 2.4, 0.28);
      }

      const melList = NIGHT_MELODY_MAP.get(stepIdx);
      if (melList) {
        for (const [, midi, durSteps, voice, vel] of melList) {
          if (voice === 'flute') {
            playFlute(ac, dest, midi, time, durSteps * stepDur, vel);
          } else {
            playCelesta(ac, dest, midi, time, durSteps * stepDur, vel);
          }
        }
      }
      return;
    }

    // mood === 'minigame' ("Danza del Pico")
    const bar = Math.floor(stepIdx / 8);
    const beatInBar = stepIdx % 8;
    const chord = MINI_CHORDS[bar];
    const [b1, b2] = MINI_BASS[bar];

    if (beatInBar === 0) {
      playBass(ac, dest, b1, time, stepDur * 2.4, 0.8);
      playBrush(ac, dest, 'kick', time, 0.6);
      if (bar % 2 === 0) {
        playPad(ac, dest, [chord[0], chord[2]], time, stepDur * 14, 0.28);
      }
    } else if (beatInBar === 2) {
      playBrush(ac, dest, 'brush', time, 0.55);
      playRhodes(ac, dest, chord[1], time, stepDur * 1.4, 0.42);
      playRhodes(ac, dest, chord[2], time + 0.01, stepDur * 1.4, 0.4);
    } else if (beatInBar === 3) {
      playRhodes(ac, dest, chord[3], time, stepDur * 1.2, 0.35);
    } else if (beatInBar === 4) {
      playBass(ac, dest, b2, time, stepDur * 2.4, 0.74);
      playBrush(ac, dest, 'kick', time, 0.5);
    } else if (beatInBar === 5) {
      playBrush(ac, dest, 'wood', time, 0.45);
    } else if (beatInBar === 6) {
      playBrush(ac, dest, 'brush', time, 0.58);
      playRhodes(ac, dest, chord[1], time, stepDur * 1.3, 0.4);
      playRhodes(ac, dest, chord[2], time + 0.01, stepDur * 1.3, 0.38);
    } else if (beatInBar === 7 && bar % 2 === 1) {
      playBass(ac, dest, b2 - 2, time, stepDur * 0.9, 0.55);
    }

    const melList = MINI_MELODY_MAP.get(stepIdx);
    if (melList) {
      for (const [, midi, durSteps, voice, vel] of melList) {
        if (voice === 'flute') {
          playFlute(ac, dest, midi, time, durSteps * stepDur, vel * 0.92);
        } else if (voice === 'celesta') {
          playCelesta(ac, dest, midi, time, durSteps * stepDur, vel * 0.85);
        } else {
          playMarimba(ac, dest, midi, time, durSteps * stepDur, vel);
        }
      }
    }
  }

  function runSchedulerTick() {
    if (!isPlaying || !ctx || !activeChannelGain) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (ctx.state !== 'running') return;

    const cfg = getMoodConfig(currentMood);
    const stepDur = 60 / cfg.bpm / 2; // 8th-note grid

    // Clamp drift if tab woke up from sleep
    if (nextNoteTime < ctx.currentTime - 0.25) {
      nextNoteTime = ctx.currentTime + 0.05;
    }

    while (nextNoteTime < ctx.currentTime + LOOKAHEAD_SEC) {
      scheduleStep(ctx, activeChannelGain, currentMood, currentStep, nextNoteTime, stepDur);
      nextNoteTime += stepDur;
      currentStep = (currentStep + 1) % cfg.totalSteps;
    }
  }

  function createChannelGain(ac, initialGain = 0.0001) {
    const ch = ac.createGain();
    ch.gain.setValueAtTime(initialGain, ac.currentTime);
    ch.connect(bgmLowPass);
    return ch;
  }

  function fadeOutAndDropChannel(ac, ch, fadeSec = CROSSFADE_SEC) {
    if (!ch || !ac) return;
    try {
      const now = ac.currentTime;
      ch.gain.cancelScheduledValues(now);
      ch.gain.setValueAtTime(Math.max(0.0001, ch.gain.value || 1), now);
      ch.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      const cleanupTimer = setTimeout(() => {
        try {
          ch.disconnect();
        } catch {
          // Already disconnected.
        }
      }, Math.ceil((fadeSec + 0.25) * 1000));
      if (cleanupTimer && typeof cleanupTimer.unref === 'function') cleanupTimer.unref();
    } catch {
      // Ignore cleanup errors.
    }
  }

  function startBgm(fadeSec = 0.45) {
    if (!isMusicEnabled()) return;
    if (typeof document !== 'undefined' && document.hidden) {
      pausedByHidden = true;
      return;
    }
    const ac = ensureContext();
    if (!ac || !bgmGain || !bgmLowPass) return;

    const now = ac.currentTime;
    if (!activeChannelGain) {
      activeChannelGain = createChannelGain(ac, 1);
    }

    bgmGain.gain.cancelScheduledValues(now);
    bgmGain.gain.setValueAtTime(Math.max(0.0001, bgmGain.gain.value || 0.0001), now);
    bgmGain.gain.linearRampToValueAtTime(BGM_TARGET_GAIN, now + fadeSec);

    if (!isPlaying) {
      isPlaying = true;
      nextNoteTime = now + 0.06;
      if (schedulerTimer) clearInterval(schedulerTimer);
      schedulerTimer = setInterval(runSchedulerTick, SCHEDULER_INTERVAL_MS);
      if (schedulerTimer && typeof schedulerTimer.unref === 'function') schedulerTimer.unref();
    }
  }

  function stopBgm(fadeSec = 0.35) {
    isPlaying = false;
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (ctx && bgmGain) {
      try {
        const now = ctx.currentTime;
        bgmGain.gain.cancelScheduledValues(now);
        bgmGain.gain.setValueAtTime(Math.max(0.0001, bgmGain.gain.value || 0.0001), now);
        bgmGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        // Ignore fade-out errors.
      }
    }
  }

  function duckBgm(depth = 0.25, holdSec = 0.9, recoverSec = 0.7) {
    if (!ctx || !duckGain || !isPlaying) return;
    try {
      const now = ctx.currentTime;
      duckGain.gain.cancelScheduledValues(now);
      duckGain.gain.setValueAtTime(Math.max(0.05, duckGain.gain.value || 1), now);
      duckGain.gain.linearRampToValueAtTime(depth, now + 0.08);
      duckGain.gain.setValueAtTime(depth, now + 0.08 + holdSec);
      duckGain.gain.linearRampToValueAtTime(1, now + 0.08 + holdSec + recoverSec);
    } catch {
      // Ignore ducking errors.
    }
  }

  function switchMoodInternal(nextMood) {
    if (!VALID_MOODS.has(nextMood)) return;
    if (nextMood === currentMood) return;

    currentMood = nextMood;
    currentStep = 0;

    if (!ctx || !bgmLowPass) return;

    const oldChannel = activeChannelGain;
    const now = ctx.currentTime;
    const nextChannel = createChannelGain(ctx, 0.0001);
    nextChannel.gain.linearRampToValueAtTime(1, now + CROSSFADE_SEC);
    activeChannelGain = nextChannel;

    if (oldChannel) {
      fadeOutAndDropChannel(ctx, oldChannel, CROSSFADE_SEC);
    }
    nextNoteTime = now + 0.05;
  }

  // --- Public Music Controls ---

  function setMusicMood(mood) {
    if (!VALID_MOODS.has(mood)) return;
    inMinigameMood = mood === 'minigame';
    switchMoodInternal(mood);
    if (unlocked && isMusicEnabled() && !isPlaying) {
      startBgm(CROSSFADE_SEC);
    }
  }

  function syncWithState() {
    inMinigameMood = false;
    const st = getStoreState();
    const derived = deriveMoodFromState(st);
    switchMoodInternal(derived);

    if (!isMusicEnabled()) {
      stopBgm(0.3);
    } else if (unlocked) {
      startBgm(0.45);
    }
  }

  function getMusicTrackInfo() {
    return {
      mood: currentMood,
      title: TRACK_TITLES[currentMood] || TRACK_TITLES.day,
      playing: Boolean(isPlaying && isMusicEnabled()),
    };
  }

  // Subscribe to store so theme/sleep/stage/musicEnabled stay smoothly synced.
  if (store && typeof store.subscribe === 'function') {
    store.subscribe((nextState) => {
      if (!inMinigameMood) {
        const derived = deriveMoodFromState(nextState);
        switchMoodInternal(derived);
      }
      if (nextState.musicEnabled === false) {
        stopBgm(0.3);
      } else if (unlocked && !isPlaying) {
        startBgm(0.45);
      }
    });
  }

  // Auto-pause scheduler when browser tab is hidden to save battery & prevent burst notes.
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (isPlaying) {
          pausedByHidden = true;
          stopBgm(0.18);
        }
      } else if (pausedByHidden) {
        pausedByHidden = false;
        if (unlocked && isMusicEnabled()) {
          startBgm(0.5);
        }
      }
    });
  }

  // --- SFX Helpers (Warm 16-bit Harmonic Palette) ---

  function sfxNoiseBurst(ac, {
    start = 0,
    duration = 0.032,
    filterType = 'bandpass',
    freq = 1100,
    q = 4.2,
    gain = 0.16,
  }) {
    if (!noiseBuffer || !sfxGain) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.setValueAtTime(q, start);

    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(sfxGain);
    src.start(start);
    src.stop(start + duration + 0.015);
  }

  function sfxTone(ac, {
    type = 'triangle',
    freq = 440,
    endFreq = null,
    start = 0,
    duration = 0.09,
    gain = 0.1,
    attack = 0.005,
  }) {
    if (!sfxGain) return;
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), start + duration);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + Math.min(attack, duration * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.015);
  }

  // --- Public API (all 13 existing SFX + new music controls) ---

  function unlock() {
    unlocked = true;
    const ac = ensureContext();
    if (!ac) return;
    if (isMusicEnabled() && !isPlaying) {
      startBgm(0.6);
    }
  }

  function playTap() {
    withSfx((ac, now) => {
      // Warm soft woody UI marimba click
      playMarimba(ac, sfxGain, 77, now, 0.08, 0.42);
    });
  }

  function playClatter() {
    withSfx((ac, now) => {
      // Layered wooden 16-bit Shoebill machine-gun bill-clatter (~16 Hz)
      const clicks = 7;
      let cursor = now;
      for (let i = 0; i < clicks; i++) {
        const pitchJitter = 0.94 + ((i * 37) % 13) * 0.01;
        const accent = i === 0 || i === clicks - 1 ? 1.15 : 0.92 + (i % 2) * 0.14;

        // Layer 1: Woody band-passed mandible snap
        sfxNoiseBurst(ac, {
          start: cursor,
          duration: 0.03,
          filterType: 'bandpass',
          freq: 1080 * pitchJitter,
          q: 4.8,
          gain: 0.22 * accent,
        });

        // Layer 2: Hollow wooden beak knock formant
        sfxTone(ac, {
          type: 'triangle',
          freq: 440 * pitchJitter,
          endFreq: 165 * pitchJitter,
          start: cursor,
          duration: 0.028,
          gain: 0.14 * accent,
          attack: 0.002,
        });

        // Layer 3: Deep hollow chamber body resonance
        sfxTone(ac, {
          type: 'sine',
          freq: 168 * pitchJitter,
          endFreq: 88 * pitchJitter,
          start: cursor,
          duration: 0.034,
          gain: 0.1 * accent,
          attack: 0.002,
        });

        const step = 0.06 + ((i % 3) - 1) * 0.004;
        cursor += step;
      }
    });
  }

  function playBow() {
    withSfx((ac, now) => {
      // Warm Maj7 greeting chime (F4 -> A4 -> C5 -> E5)
      const chord = [65, 69, 72, 76];
      chord.forEach((midi, idx) => {
        const t = now + idx * 0.065;
        playRhodes(ac, sfxGain, midi, t, 0.28, 0.72);
        if (idx >= 2) {
          playCelesta(ac, sfxGain, midi + 12, t + 0.02, 0.25, 0.42);
        }
      });
    });
  }

  function playEat() {
    withSfx((ac, now) => {
      const nibbles = [
        { midi: 62, offset: 0 },
        { midi: 65, offset: 0.095 },
        { midi: 69, offset: 0.19 },
      ];
      for (const n of nibbles) {
        playMarimba(ac, sfxGain, n.midi, now + n.offset, 0.12, 0.65);
        sfxNoiseBurst(ac, {
          start: now + n.offset,
          duration: 0.024,
          filterType: 'bandpass',
          freq: 860,
          q: 2.8,
          gain: 0.09,
        });
      }
      playCelesta(ac, sfxGain, 77, now + 0.26, 0.2, 0.45);
    });
  }

  function playClean() {
    withSfx((ac, now) => {
      // Sparkling pentatonic water droplets
      const drops = [74, 77, 81, 84, 89];
      drops.forEach((midi, idx) => {
        playCelesta(ac, sfxGain, midi, now + idx * 0.055, 0.18, 0.58);
      });
    });
  }

  function playSleep() {
    withSfx((ac, now) => {
      // Cozy descending lullaby triad
      const notes = [76, 73, 69];
      notes.forEach((midi, idx) => {
        playCelesta(ac, sfxGain, midi, now + idx * 0.14, 0.34, 0.6);
      });
      playPad(ac, sfxGain, [57, 61, 64], now, 0.7, 0.35);
    });
  }

  function playHatch() {
    withSfx((ac, now) => {
      duckBgm(0.24, 1.15, 0.75);
      // Shell cracks
      sfxNoiseBurst(ac, { start: now, duration: 0.032, freq: 1850, q: 2.5, gain: 0.16 });
      sfxNoiseBurst(ac, { start: now + 0.11, duration: 0.036, freq: 2150, q: 2.6, gain: 0.18 });
      // Joyful 16-bit birth fanfare
      const melody = [72, 77, 79, 81, 84];
      melody.forEach((midi, idx) => {
        const t = now + 0.22 + idx * 0.095;
        const isLast = idx === melody.length - 1;
        playFlute(ac, sfxGain, midi, t, isLast ? 0.48 : 0.16, 0.85);
        playCelesta(ac, sfxGain, midi, t, isLast ? 0.55 : 0.2, 0.62);
      });
      playRhodes(ac, sfxGain, 65, now + 0.6, 0.65, 0.6);
      playRhodes(ac, sfxGain, 69, now + 0.62, 0.65, 0.55);
    });
  }

  function playEvolve(stage) {
    withSfx((ac, now) => {
      if (stage === 4) {
        // Extra-majestic royal fanfare for Stage 4 Soberano ascension
        duckBgm(0.18, 1.8, 0.95);
        playBass(ac, sfxGain, 41, now, 1.6, 0.85);
        playPad(ac, sfxGain, [53, 57, 60, 64, 67], now + 0.08, 1.55, 0.62);
        const royalNotes = [65, 69, 72, 76, 79, 81, 84, 88, 89];
        royalNotes.forEach((midi, idx) => {
          const t = now + idx * 0.082;
          const isLast = idx === royalNotes.length - 1;
          playRhodes(ac, sfxGain, midi, t, isLast ? 0.95 : 0.28, 0.82);
          playCelesta(ac, sfxGain, midi + 12, t + 0.015, isLast ? 1.1 : 0.28, 0.62);
        });
        playFlute(ac, sfxGain, 84, now + 0.52, 0.36, 0.82);
        playFlute(ac, sfxGain, 89, now + 0.72, 0.9, 0.9);
        return;
      }

      duckBgm(0.22, 1.35, 0.85);
      // Heroic warm SNES RPG evolution fanfare
      const notes = [65, 69, 72, 76, 79, 81, 84];
      notes.forEach((midi, idx) => {
        const t = now + idx * 0.085;
        const isLast = idx === notes.length - 1;
        playRhodes(ac, sfxGain, midi, t, isLast ? 0.7 : 0.24, 0.78);
        playCelesta(ac, sfxGain, midi + 12, t + 0.015, isLast ? 0.8 : 0.22, 0.55);
      });
      playFlute(ac, sfxGain, 84, now + 0.52, 0.65, 0.85);
      playPad(ac, sfxGain, [53, 57, 60, 64], now + 0.48, 0.9, 0.55);
    });
  }

  function playPageUnlock() {
    withSfx((ac, now) => {
      duckBgm(0.55, 0.55, 0.5);
      // Soft parchment flip rustle
      sfxNoiseBurst(ac, {
        start: now,
        duration: 0.06,
        filterType: 'highpass',
        freq: 2300,
        q: 1.2,
        gain: 0.08,
      });
      // Dreamy ascending harp sweep + celesta sparkle
      const sweep = [65, 69, 72, 76, 79, 84];
      sweep.forEach((midi, idx) => {
        playRhodes(ac, sfxGain, midi, now + 0.04 + idx * 0.048, 0.34, 0.68);
      });
      playCelesta(ac, sfxGain, 89, now + 0.32, 0.45, 0.68);
    });
  }

  function playCatch() {
    withSfx((ac, now) => {
      // Water splash + warm marimba/celesta reward double-chime
      sfxNoiseBurst(ac, {
        start: now,
        duration: 0.055,
        filterType: 'bandpass',
        freq: 1450,
        q: 1.5,
        gain: 0.11,
      });
      playMarimba(ac, sfxGain, 76, now + 0.025, 0.14, 0.8);
      playCelesta(ac, sfxGain, 84, now + 0.095, 0.28, 0.78);
    });
  }

  function playMiss() {
    withSfx((ac, now) => {
      // Warm muted downward wood-boing (gentle, non-harsh)
      sfxTone(ac, {
        type: 'triangle',
        freq: 230,
        endFreq: 112,
        start: now,
        duration: 0.18,
        gain: 0.12,
      });
      sfxTone(ac, {
        type: 'sine',
        freq: 175,
        endFreq: 96,
        start: now + 0.02,
        duration: 0.16,
        gain: 0.08,
      });
    });
  }

  function playDrum(laneIndex = 0) {
    withSfx((ac, now) => {
      const idx = Math.abs(Math.floor(Number(laneIndex) || 0)) % 3;
      const presets = [
        { midi: 53, freq: 196, end: 94, noiseFreq: 760, gain: 0.15 },   // Left: warm log drum
        { midi: 60, freq: 340, end: 158, noiseFreq: 1120, gain: 0.14 }, // Center: woody beak knock
        { midi: 67, freq: 520, end: 250, noiseFreq: 1680, gain: 0.13 }, // Right: crisp reed rim
      ];
      const p = presets[idx];
      playMarimba(ac, sfxGain, p.midi, now, 0.12, 0.72);
      sfxTone(ac, {
        type: 'triangle',
        freq: p.freq,
        endFreq: p.end,
        start: now,
        duration: 0.08,
        gain: p.gain,
        attack: 0.002,
      });
      sfxNoiseBurst(ac, {
        start: now,
        duration: 0.025,
        filterType: 'bandpass',
        freq: p.noiseFreq,
        q: 4.5,
        gain: 0.15,
      });
    });
  }

  function playWingFlap() {
    withSfx((ac, now) => {
      // Airy filtered noise wingbeat swoosh
      if (noiseBuffer && sfxGain) {
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(380, now);
        bp.frequency.exponentialRampToValueAtTime(980, now + 0.09);
        bp.frequency.exponentialRampToValueAtTime(420, now + 0.21);
        bp.Q.setValueAtTime(1.6, now);

        const env = ac.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.16, now + 0.05);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

        src.connect(bp);
        bp.connect(env);
        env.connect(sfxGain);
        src.start(now);
        src.stop(now + 0.24);
      }

      // Gentle open-fifth harp shimmer (F4 -> C5 -> F5)
      playRhodes(ac, sfxGain, 65, now + 0.02, 0.24, 0.58);
      playRhodes(ac, sfxGain, 72, now + 0.075, 0.26, 0.56);
      playCelesta(ac, sfxGain, 77, now + 0.13, 0.22, 0.36);
    });
  }

  function playPreen() {
    withSfx((ac, now) => {
      // Soft cozy double feather rustle + delicate celesta grace
      sfxNoiseBurst(ac, {
        start: now,
        duration: 0.055,
        filterType: 'bandpass',
        freq: 2150,
        q: 2.2,
        gain: 0.065,
      });
      sfxNoiseBurst(ac, {
        start: now + 0.095,
        duration: 0.06,
        filterType: 'bandpass',
        freq: 2550,
        q: 2.4,
        gain: 0.055,
      });
      playCelesta(ac, sfxGain, 81, now + 0.05, 0.14, 0.28);
      playCelesta(ac, sfxGain, 84, now + 0.13, 0.16, 0.26);
    });
  }

  function playPerfect() {
    withSfx((ac, now) => {
      // Sparkling Maj9 bell chime (F5 -> A5 -> C6 -> E6 -> G6)
      const sparkle = [77, 81, 84, 88, 91];
      sparkle.forEach((midi, idx) => {
        const t = now + idx * 0.04;
        playCelesta(ac, sfxGain, midi, t, 0.32, 0.72);
        if (idx === 0 || idx === 2) {
          playRhodes(ac, sfxGain, midi - 12, t, 0.28, 0.5);
        }
      });
    });
  }

  return {
    unlock,
    playTap,
    playClatter,
    playBow,
    playEat,
    playClean,
    playSleep,
    playHatch,
    playEvolve,
    playPageUnlock,
    playCatch,
    playMiss,
    playDrum,
    playWingFlap,
    playPreen,
    playPerfect,
    setMusicMood,
    syncWithState,
    getMusicTrackInfo,
  };
}
