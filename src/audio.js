/**
 * Zero-dependency Web Audio API retro 8-bit/pixel sound synthesizer for Picozapato.
 * Features the Shoebill Stork's signature woody machine-gun bill-clatter (~16 Hz),
 * care feedback jingles, and rhythm/fishing minigame audio.
 */

export function createAudio(store) {
  let ctx = null;
  let noiseBuffer = null;

  function isEnabled() {
    try {
      if (!store || typeof store.getState !== 'function') return true;
      return store.getState().soundEnabled !== false;
    } catch {
      return true;
    }
  }

  function getAudioCtor() {
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function ensureContext() {
    try {
      const AudioCtor = getAudioCtor();
      if (!AudioCtor) return null;
      if (!ctx) {
        ctx = new AudioCtor();
      }
      if (ctx.state === 'suspended') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
      if (!noiseBuffer && ctx) {
        const length = Math.max(1, Math.floor(ctx.sampleRate * 0.2));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        noiseBuffer = buffer;
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function withAudio(fn) {
    if (!isEnabled()) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      fn(ac, ac.currentTime);
    } catch {
      // Never throw on audio synthesis issues.
    }
  }

  function tone(ac, {
    type = 'square',
    freq = 440,
    endFreq = null,
    start = 0,
    duration = 0.08,
    gain = 0.08,
    attack = 0.004,
  }) {
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + Math.min(attack, duration * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  function noiseBurst(ac, {
    start = 0,
    duration = 0.035,
    filterType = 'bandpass',
    freq = 1100,
    q = 4.2,
    gain = 0.16,
  }) {
    if (!noiseBuffer) return;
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
    env.connect(ac.destination);
    src.start(start);
    src.stop(start + duration + 0.01);
  }

  function unlock() {
    ensureContext();
  }

  function playTap() {
    withAudio((ac, now) => {
      tone(ac, { type: 'square', freq: 520, endFreq: 680, start: now, duration: 0.045, gain: 0.05 });
    });
  }

  function playClatter() {
    withAudio((ac, now) => {
      // 7 crisp woody hollow mandible clicks around ~16 Hz (~62 ms spacing).
      const clicks = 7;
      let cursor = now;
      for (let i = 0; i < clicks; i++) {
        const pitchJitter = 0.94 + ((i * 37) % 13) * 0.01;
        const accent = i === 0 || i === clicks - 1 ? 1.15 : 0.92 + (i % 2) * 0.14;

        // Woody band-passed snap
        noiseBurst(ac, {
          start: cursor,
          duration: 0.028,
          filterType: 'bandpass',
          freq: 1080 * pitchJitter,
          q: 4.8,
          gain: 0.2 * accent,
        });

        // Hollow beak body resonance knock
        tone(ac, {
          type: 'triangle',
          freq: 430 * pitchJitter,
          endFreq: 165 * pitchJitter,
          start: cursor,
          duration: 0.026,
          gain: 0.11 * accent,
          attack: 0.002,
        });

        const step = 0.06 + ((i % 3) - 1) * 0.004; // ~16 Hz organic rattle
        cursor += step;
      }
    });
  }

  function playBow() {
    withAudio((ac, now) => {
      const notes = [392, 493.88, 587.33]; // G4 -> B4 -> D5 warm greeting
      notes.forEach((freq, idx) => {
        tone(ac, {
          type: 'triangle',
          freq,
          start: now + idx * 0.085,
          duration: 0.14,
          gain: 0.09,
        });
      });
    });
  }

  function playEat() {
    withAudio((ac, now) => {
      const chomps = [
        { freq: 280, end: 180, offset: 0 },
        { freq: 340, end: 210, offset: 0.095 },
        { freq: 440, end: 560, offset: 0.19 },
      ];
      for (const chomp of chomps) {
        tone(ac, {
          type: 'square',
          freq: chomp.freq,
          endFreq: chomp.end,
          start: now + chomp.offset,
          duration: 0.07,
          gain: 0.065,
        });
        noiseBurst(ac, {
          start: now + chomp.offset,
          duration: 0.022,
          filterType: 'bandpass',
          freq: 850,
          q: 3,
          gain: 0.07,
        });
      }
    });
  }

  function playClean() {
    withAudio((ac, now) => {
      const drops = [587.33, 783.99, 987.77, 1174.66];
      drops.forEach((freq, idx) => {
        tone(ac, {
          type: 'sine',
          freq,
          endFreq: freq * 1.12,
          start: now + idx * 0.06,
          duration: 0.09,
          gain: 0.07,
        });
      });
    });
  }

  function playSleep() {
    withAudio((ac, now) => {
      const lullaby = [440, 392, 329.63];
      lullaby.forEach((freq, idx) => {
        tone(ac, {
          type: 'sine',
          freq,
          start: now + idx * 0.14,
          duration: 0.22,
          gain: 0.07,
          attack: 0.02,
        });
      });
    });
  }

  function playHatch() {
    withAudio((ac, now) => {
      // Egg shell cracks
      noiseBurst(ac, { start: now, duration: 0.03, freq: 1800, q: 2.5, gain: 0.14 });
      noiseBurst(ac, { start: now + 0.11, duration: 0.035, freq: 2100, q: 2.5, gain: 0.16 });
      // Celebratory 8-bit melody
      const melody = [523.25, 659.25, 783.99, 1046.5];
      melody.forEach((freq, idx) => {
        tone(ac, {
          type: 'square',
          freq,
          start: now + 0.22 + idx * 0.095,
          duration: idx === melody.length - 1 ? 0.28 : 0.1,
          gain: 0.075,
        });
      });
    });
  }

  function playEvolve() {
    withAudio((ac, now) => {
      const fanfare = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
      fanfare.forEach((freq, idx) => {
        const isLast = idx === fanfare.length - 1;
        tone(ac, {
          type: idx % 2 === 0 ? 'square' : 'triangle',
          freq,
          start: now + idx * 0.085,
          duration: isLast ? 0.36 : 0.11,
          gain: isLast ? 0.09 : 0.07,
        });
      });
    });
  }

  function playPageUnlock() {
    withAudio((ac, now) => {
      // Soft page turn rustle
      noiseBurst(ac, { start: now, duration: 0.055, filterType: 'highpass', freq: 2200, q: 1.2, gain: 0.07 });
      // Magical discovery chime
      const chime = [659.25, 880, 1174.66, 1318.51];
      chime.forEach((freq, idx) => {
        tone(ac, {
          type: 'triangle',
          freq,
          start: now + 0.05 + idx * 0.07,
          duration: idx === chime.length - 1 ? 0.24 : 0.1,
          gain: 0.085,
        });
      });
    });
  }

  function playCatch() {
    withAudio((ac, now) => {
      // Splash + retro coin/catch double ding
      noiseBurst(ac, { start: now, duration: 0.05, filterType: 'bandpass', freq: 1400, q: 1.6, gain: 0.1 });
      tone(ac, { type: 'square', freq: 659.25, start: now + 0.03, duration: 0.075, gain: 0.075 });
      tone(ac, { type: 'square', freq: 987.77, start: now + 0.1, duration: 0.14, gain: 0.08 });
    });
  }

  function playMiss() {
    withAudio((ac, now) => {
      tone(ac, {
        type: 'sawtooth',
        freq: 220,
        endFreq: 95,
        start: now,
        duration: 0.17,
        gain: 0.07,
      });
    });
  }

  function playDrum(laneIndex = 0) {
    withAudio((ac, now) => {
      const idx = Math.abs(Math.floor(Number(laneIndex) || 0)) % 3;
      const presets = [
        { freq: 195, end: 92, noiseFreq: 760, gain: 0.13 },   // Left: low marsh log drum
        { freq: 340, end: 155, noiseFreq: 1120, gain: 0.12 }, // Center: woody beak knock
        { freq: 520, end: 245, noiseFreq: 1650, gain: 0.11 }, // Right: crisp reed rim click
      ];
      const p = presets[idx];
      tone(ac, {
        type: 'triangle',
        freq: p.freq,
        endFreq: p.end,
        start: now,
        duration: 0.085,
        gain: p.gain,
        attack: 0.002,
      });
      noiseBurst(ac, {
        start: now,
        duration: 0.025,
        filterType: 'bandpass',
        freq: p.noiseFreq,
        q: 4.5,
        gain: 0.14,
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
  };
}
