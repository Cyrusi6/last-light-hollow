// Tiny WebAudio sound effects, synthesised live: no audio files are loaded.
// Pickup blips, axe thuds, wolf howls and a soft fire crackle.

let audioContext = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, duration, type, volume, slideTo) {
  if (muted) return;
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioContext.currentTime + duration);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(); osc.stop(audioContext.currentTime + duration);
  } catch { /* audio is decorative; ignore failures */ }
}

export function playPickupSound() { tone(660, 0.09, "sine", 0.12, 990); }
export function playHitSound() { tone(140, 0.08, "square", 0.1, 70); }
export function playHurtSound() { tone(220, 0.16, "sawtooth", 0.12, 110); }
export function playEatSound() { tone(420, 0.1, "sine", 0.1, 520); }
export function playBuildSound() { tone(300, 0.12, "triangle", 0.14, 210); }
export function playWolfHowl() { tone(520, 0.7, "sine", 0.07, 340); }
export function playDawnChime() { tone(523, 0.3, "sine", 0.1); setTimeout(() => tone(784, 0.4, "sine", 0.1), 140); }
