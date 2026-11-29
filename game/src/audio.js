// Tumbleworks — all sound is synthesized with WebAudio: no audio files, no
// network. A short noise burst is a thud, a quick sweep is a pop, a little
// arpeggio is a win.

export function makeAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = lowpass || 900;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock,
    click() { tone(660, 0.07, 'square', 0.12); },
    place() { tone(320, 0.09, 'triangle', 0.2, 520); },
    erase() { tone(300, 0.12, 'sawtooth', 0.12, 120); },
    thud(strength) {
      const s = Math.min(1, strength || 0.4);
      if (s < 0.12) return;
      noise(0.09 + 0.06 * s, 0.1 + 0.25 * s, 500 + 600 * s);
    },
    pop() { tone(180, 0.16, 'sine', 0.25, 900); noise(0.05, 0.15, 2400); },
    boom() {
      noise(0.7, 0.5, 420);
      tone(90, 0.6, 'sine', 0.4, 32);
    },
    squeak() { tone(900, 0.08, 'sine', 0.08, 1400); },
    star() { tone(523, 0.12, 'triangle', 0.2); setTimeout(() => tone(659, 0.12, 'triangle', 0.2), 90); setTimeout(() => tone(784, 0.2, 'triangle', 0.22), 180); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.22), i * 110));
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
  };
}
