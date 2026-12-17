// Tiny synthesized noon sounds: no audio files, just WebAudio
// blips whose pitch tells the story — a pebble tick, shade hush,
// the bell every head turns for, and the caught-at-noon sting.

let context = null;
function tone(freq, seconds, type = 'sine', gain = 0.08) {
  try {
    context = context || new (window.AudioContext || window.webkitAudioContext)();
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, context.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
    osc.connect(amp).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + seconds);
  } catch {
    // Audio is garnish; a silent terrace still plays.
  }
}

export const noonAudio = {
  pebble: () => tone(1180, 0.09, 'triangle'),
  shade: () => tone(330, 0.35, 'sine', 0.05),
  bell: () => { tone(880, 0.7, 'sine', 0.12); tone(1320, 0.5, 'sine', 0.06); },
  wary: () => tone(620, 0.22, 'square', 0.04),
  caught: () => tone(160, 0.8, 'sawtooth', 0.1),
  pearl: () => { tone(1046, 0.3); tone(1568, 0.45); },
};
