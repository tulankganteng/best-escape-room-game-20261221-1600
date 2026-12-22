// Procedural WebAudio for Kamar 13: rain, thunder, clicks, locks, water.
// No audio files, no network. Everything starts after the first user gesture.
(function () {
  'use strict';
  let ctx = null, master = null, muted = false, rainNodes = null, radioNodes = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    startRain();
    return ctx;
  }

  function noiseBuffer(seconds) {
    const buf = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03; // brown-ish
      d[i] = (last * 3.2 + white * 0.24) * 0.55;
    }
    return buf;
  }

  function startRain() {
    if (!ctx || rainNodes) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3.5); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1150;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280;
    const g = ctx.createGain(); g.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.045;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(lp); lp.connect(hp); hp.connect(g); g.connect(master);
    src.start(); lfo.start();
    rainNodes = { src, g };
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noiseHit(dur, filterFreq, vol, type, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(Math.max(0.2, dur));
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  window.KamarAudio = {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.9;
      return muted;
    },
    isMuted() { return muted; },
    click() { tone(1900, 0.05, 'square', 0.05); noiseHit(0.04, 3200, 0.08, 'highpass'); },
    keypad() { tone(880 + Math.random() * 160, 0.09, 'sine', 0.14); },
    denied() { tone(180, 0.22, 'sawtooth', 0.12, 120); tone(150, 0.26, 'sawtooth', 0.1, 100, 0.12); },
    unlockSound() {
      noiseHit(0.08, 2400, 0.16, 'highpass');
      tone(520, 0.16, 'triangle', 0.18, null, 0.07);
      tone(780, 0.24, 'triangle', 0.18, null, 0.16);
      noiseHit(0.14, 900, 0.14, 'lowpass', 0.05);
    },
    pickup() { tone(660, 0.12, 'triangle', 0.16); tone(990, 0.18, 'triangle', 0.14, null, 0.08); },
    combine() { noiseHit(0.07, 1800, 0.14); tone(440, 0.14, 'triangle', 0.15, 880, 0.06); },
    knock(pitch) {
      const base = 150 + (pitch || 0) * 55;
      tone(base, 0.34, 'sine', 0.42, base * 0.55);
      noiseHit(0.09, 700 + (pitch || 0) * 300, 0.2, 'bandpass');
      tone(base * 2.76, 0.2, 'sine', 0.08, base * 1.9);
    },
    water() {
      noiseHit(2.4, 1600, 0.16, 'bandpass');
      noiseHit(2.4, 700, 0.1, 'lowpass', 0.15);
      for (let i = 0; i < 7; i++) tone(900 + Math.random() * 700, 0.09, 'sine', 0.05, 500, 0.25 + i * 0.3);
    },
    thunder(big) {
      noiseHit(big ? 2.8 : 1.6, 110, big ? 0.75 : 0.42, 'lowpass');
      noiseHit(0.5, 2600, big ? 0.2 : 0.1, 'highpass');
      tone(52, big ? 2.4 : 1.4, 'sine', big ? 0.5 : 0.3, 34);
    },
    shock() {
      noiseHit(0.32, 3800, 0.28, 'highpass');
      tone(1400, 0.3, 'sawtooth', 0.1, 180);
    },
    lift() {
      tone(392, 0.5, 'sine', 0.2); tone(523, 0.7, 'sine', 0.2, null, 0.32);
      noiseHit(2.2, 420, 0.12, 'lowpass', 0.5);
      tone(784, 1.1, 'sine', 0.16, null, 0.85);
    },
    radio(on) {
      if (!ensure()) return false;
      if (!on) {
        if (radioNodes) { try { radioNodes.src.stop(); radioNodes.osc.stop(); } catch (e) {} radioNodes = null; }
        return false;
      }
      // Crackly dangdut-ish loop: filtered noise + a wandering pentatonic-ish lead.
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2.5); src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.6;
      const g = ctx.createGain(); g.gain.value = 0.05;
      src.connect(bp); bp.connect(g); g.connect(master); src.start();
      const osc = ctx.createOscillator(); osc.type = 'triangle';
      const og = ctx.createGain(); og.gain.value = 0.035;
      const notes = [523, 587, 659, 784, 659, 587, 523, 440];
      let i = 0;
      osc.frequency.value = notes[0];
      const timer = setInterval(() => {
        if (!radioNodes) { clearInterval(timer); return; }
        i = (i + 1) % notes.length;
        osc.frequency.setTargetAtTime(notes[i], ctx.currentTime, 0.03);
        if (i % 2 === 0) tone(196, 0.16, 'sine', 0.07);
      }, 330);
      osc.connect(og); og.connect(master); osc.start();
      radioNodes = { src, osc, timer };
      return true;
    },
  };
})();
