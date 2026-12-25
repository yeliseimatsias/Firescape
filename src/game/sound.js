let context;

function audio() {
  if (!context) context = new AudioContext();
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(frequency, start, duration, type, peak) {
  const ctx = audio();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  oscillator.start(t);
  oscillator.stop(t + duration + 0.02);
}

export function playClick() {
  tone(420, 0, 0.06, "square", 0.04);
}

export function playPreviewEnd() {
  tone(240, 0, 0.12, "triangle", 0.08);
  tone(180, 0.08, 0.16, "triangle", 0.06);
}

export function playHint() {
  tone(660, 0, 0.1, "sine", 0.08);
  tone(880, 0.08, 0.14, "sine", 0.07);
}

export function playVictory() {
  [523, 659, 784].forEach((frequency, index) => {
    tone(frequency, index * 0.14, 0.32, "triangle", 0.18);
  });
}
