export type MazeAudio = {
  unlock: () => void;
  step: () => void;
  pickup: () => void;
  bump: () => void;
  win: () => void;
};

export function createAudio(): MazeAudio {
  let ctx: AudioContext | null = null;

  function ac() {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }

  function tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0) {
    if (!ctx) return;
    const c = ctx;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock: () => {
      ac();
    },
    step: () => tone(90 + Math.random() * 30, 0.045, "triangle", 0.018),
    pickup: () => {
      tone(540, 0.1, "sine", 0.05);
      tone(810, 0.14, "sine", 0.04, 0.07);
    },
    bump: () => tone(70, 0.07, "square", 0.012),
    win: () => {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.22, "triangle", 0.05, i * 0.11));
    },
  };
}
