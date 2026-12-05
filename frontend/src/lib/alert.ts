let audio: AudioContext | null = null;

/** Two short beeps. Plays only once the page has had a user gesture, as browsers require. */
export function beep(): void {
  audio ??= new AudioContext();
  const ctx = audio;
  void ctx.resume();
  [0, 0.3].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.value = 0.2;
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + offset);
    osc.stop(ctx.currentTime + offset + 0.2);
  });
}

export function vibrate(): void {
  // Not available on iOS Safari; the tablet is the backstop there.
  navigator.vibrate?.([300, 150, 300]);
}
