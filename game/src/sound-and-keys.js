// Tiny WebAudio synth: stamp thuds, coin chimes, no audio files needed.
let ctx = null;
export let soundOn = true;
export function toggleSound() { soundOn = !soundOn; return soundOn; }

export function blip(kind = 'play') {
  if (!soundOn) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const notes = { play: [392, 587], counter: [659, 880, 1175], foe: [220, 196], win: [523, 659, 784, 1047], lose: [330, 262, 196] }[kind] || [440];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'foe' || kind === 'lose' ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, t + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 0.24);
    });
  } catch { /* sound is decoration, never a blocker */ }
}
