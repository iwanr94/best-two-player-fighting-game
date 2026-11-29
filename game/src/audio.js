// Twin Sparks — sound effects, synthesized live with WebAudio.
// One job only: short bleeps and thumps. No audio files, no network.
// Everything is guarded: no AudioContext, no sound, no crash.

const SoundFX = (() => {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.15, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch (e) {
      /* sound is decoration; a failure never stops the game */
    }
  }

  function noise(dur, vol, lowFreq) {
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') c.resume();
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq || 900;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol || 0.2, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      src.start();
    } catch (e) {
      /* sound is decoration; a failure never stops the game */
    }
  }

  return {
    unlock() {
      ensure();
    },
    jab() {
      noise(0.07, 0.22, 1400);
      tone(160, 0.08, 'sine', 0.18, 70);
    },
    kick() {
      noise(0.11, 0.28, 800);
      tone(110, 0.12, 'sine', 0.24, 45);
    },
    block() {
      tone(880, 0.06, 'square', 0.08, 660);
      tone(1320, 0.05, 'square', 0.05, 990);
    },
    bolt() {
      tone(520, 0.22, 'sawtooth', 0.1, 180);
    },
    ko() {
      tone(90, 0.5, 'sine', 0.3, 30);
      noise(0.4, 0.25, 400);
    },
    round() {
      tone(660, 0.09, 'square', 0.1);
      tone(880, 0.14, 'square', 0.1);
    },
  };
})();
