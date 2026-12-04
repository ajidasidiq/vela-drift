// Sound, synthesized live with WebAudio — no audio files, nothing to fetch.
// A low thrust hum, a scan ping, a discovery chime and a soft collision thud.

export function makeSound() {
  return { ctx: null, thrustGain: null, thrustOsc: null, muted: false };
}

function ensureContext(sound) {
  if (sound.ctx) {
    if (sound.ctx.state === 'suspended') void sound.ctx.resume();
    return sound.ctx;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  sound.ctx = ctx;
  return ctx;
}

export function unlockSound(sound) {
  ensureContext(sound);
}

function blip(sound, freq, duration, type, volume, slideTo) {
  const ctx = ensureContext(sound);
  if (!ctx || sound.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playScanPing(sound) {
  blip(sound, 880, 0.7, 'sine', 0.12, 440);
  blip(sound, 1320, 0.5, 'sine', 0.06, 660);
}

export function playDiscoveryChime(sound) {
  blip(sound, 523, 0.5, 'triangle', 0.14);
  setTimeout(() => blip(sound, 659, 0.5, 'triangle', 0.14), 110);
  setTimeout(() => blip(sound, 784, 0.9, 'triangle', 0.16), 220);
}

export function playThud(sound) {
  blip(sound, 120, 0.25, 'square', 0.12, 60);
}

export function playClick(sound) {
  blip(sound, 660, 0.08, 'sine', 0.08);
}

export function setThrustHum(sound, on) {
  const ctx = ensureContext(sound);
  if (!ctx || sound.muted) return;
  if (on && !sound.thrustOsc) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, ctx.currentTime);
    gain.gain.setValueAtTime(0.0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    sound.thrustOsc = osc;
    sound.thrustGain = gain;
  } else if (!on && sound.thrustOsc) {
    const osc = sound.thrustOsc;
    const gain = sound.thrustGain;
    gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.12);
    setTimeout(() => {
      try { osc.stop(); } catch { /* already stopped */ }
    }, 160);
    sound.thrustOsc = null;
    sound.thrustGain = null;
  }
}
