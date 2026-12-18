// Tiny kitchen-sea sounds, synthesised live: a card slap, a bubble, a
// pearl chime and Grandma's disapproving hum. No files, no network.

let ctx = null;
function tone(freq, at, length, type = "sine", gain = 0.12) {
  ctx ??= new AudioContext();
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at); osc.stop(ctx.currentTime + at + length + 0.05);
}

export const soundCardSlap = () => { tone(180, 0, 0.12, "triangle", 0.18); tone(720, 0.02, 0.08, "sine", 0.06); };
export const soundBubble = () => tone(520 + Math.random() * 300, 0, 0.16, "sine", 0.07);
export const soundPearl = () => [880, 1174, 1568].forEach((f, i) => tone(f, i * 0.09, 0.35, "sine", 0.1));
export const soundGrandmaHum = () => { tone(98, 0, 0.5, "sawtooth", 0.05); tone(92, 0.12, 0.5, "sawtooth", 0.04); };
export const soundFeast = () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.6, "triangle", 0.12));
