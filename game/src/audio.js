// Emberfall — sound. One job: tiny synthesized effects, no audio files.
export function makeSfx() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  return {
    play(name) {
      if (muted) return;
      switch (name) {
        case 'pickup': tone(660, 0.09, 'triangle', 0.1, 990); break;
        case 'eat': tone(420, 0.12, 'sine', 0.12, 300); break;
        case 'craft': tone(330, 0.12, 'square', 0.06, 520); setTimeout(() => tone(520, 0.14, 'square', 0.06, 780), 90); break;
        case 'swing': tone(300, 0.12, 'sawtooth', 0.05, 140); break;
        case 'hit': tone(180, 0.15, 'square', 0.1, 90); break;
        case 'hurt': tone(220, 0.2, 'sawtooth', 0.12, 110); break;
        case 'howl': tone(520, 0.7, 'sine', 0.07, 780); setTimeout(() => tone(780, 0.5, 'sine', 0.05, 520), 350); break;
        case 'dawn': tone(392, 0.2, 'triangle', 0.09, 523); setTimeout(() => tone(523, 0.3, 'triangle', 0.09, 659), 180); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.1), i * 160)); break;
        default: break;
      }
    },
    toggleMute() { muted = !muted; return muted; },
  };
}
