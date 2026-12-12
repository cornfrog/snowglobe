// Lightweight Web Audio API sound effects for the Snowglobe Water-Ring Toss

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playJetSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140 + Math.random() * 35, now);
  osc.frequency.exponentialRampToValueAtTime(340 + Math.random() * 60, now + 0.14);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.085, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.17);

  const pop = ctx.createOscillator();
  const popGain = ctx.createGain();
  pop.type = 'sine';
  pop.frequency.setValueAtTime(420 + Math.random() * 120, now + 0.05);
  pop.frequency.exponentialRampToValueAtTime(780 + Math.random() * 140, now + 0.12);

  popGain.gain.setValueAtTime(0.001, now + 0.05);
  popGain.gain.linearRampToValueAtTime(0.038, now + 0.07);
  popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

  pop.connect(popGain);
  popGain.connect(ctx.destination);
  pop.start(now + 0.05);
  pop.stop(now + 0.14);
}

// Cozy major pentatonic frequencies climbing as rings land
const PENTATONIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function playHookSound(hookedCount, muted, isGolden = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const noteIdx = Math.max(0, Math.min(PENTATONIC_NOTES.length - 1, hookedCount - 1));
  const freq = PENTATONIC_NOTES[noteIdx] * (isGolden ? 1.25 : 1);

  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(isGolden ? 0.075 : 0.045, now);
  harmonicGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

  osc.connect(gain);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + 0.42);
  harmonic.stop(now + 0.3);
}

export function playPopOffSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(155, now + 0.22);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

export function playBounceTinkSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function playTickSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(880, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.05, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);
}

export function playTimeUpSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [440, 392, 329.63, 261.63];

  notes.forEach((freq, i) => {
    const start = now + i * 0.11;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}

export function playVictorySound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];

  notes.forEach((freq, i) => {
    const start = now + i * 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.58);
  });
}

// Sparkling sleigh-bell jingle when Santa approaches!
export function playSleighBellsSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Crisp high metallic jingle pattern ("jingle-jingle-jingle!")
  const jingles = [
    { t: 0.0, f: 2637 },
    { t: 0.09, f: 3136 },
    { t: 0.18, f: 2637 },
    { t: 0.34, f: 3520 },
    { t: 0.43, f: 3136 },
  ];

  for (const j of jingles) {
    const start = now + j.t;
    const osc = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(j.f, start);
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(j.f * 1.498, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.045, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

    osc.connect(gain);
    shimmer.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    shimmer.start(start);
    osc.stop(start + 0.2);
    shimmer.stop(start + 0.2);
  }
}

// Festive triumphant chime when a ring lands on Santa's sleigh!
export function playSantaBonusSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [659.25, 783.99, 1046.5, 1318.51, 1567.98];

  notes.forEach((freq, i) => {
    const start = now + i * 0.055;
    const osc = ctx.createOscillator();
    const bell = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    bell.type = 'sine';
    bell.frequency.setValueAtTime(freq * 2, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.05, start);
    bellGain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

    osc.connect(gain);
    bell.connect(bellGain);
    bellGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    bell.start(start);
    osc.stop(start + 0.45);
    bell.stop(start + 0.26);
  });
}

// Sneaky low tiptoe motif when the Grinch peeks in!
export function playGrinchSneakSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [
    { t: 0.0, f: 164.81 }, // E3
    { t: 0.14, f: 174.61 }, // F3
    { t: 0.28, f: 185.0 }, // F#3
    { t: 0.44, f: 146.83 }, // D3
  ];

  for (const n of notes) {
    const start = now + n.t;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(n.f, start);

    // Mellow low-pass filter so it sounds like a playful cartoon bassoon
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.14);
  }
}

// Bubbly splash + triumphant chime when you wash the Grinch away!
export function playGrinchFoiledSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Comical upward slip-whistle yelp
  const yelp = ctx.createOscillator();
  const yelpGain = ctx.createGain();
  yelp.type = 'sine';
  yelp.frequency.setValueAtTime(280, now);
  yelp.frequency.exponentialRampToValueAtTime(760, now + 0.16);
  yelpGain.gain.setValueAtTime(0.001, now);
  yelpGain.gain.linearRampToValueAtTime(0.09, now + 0.02);
  yelpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
  yelp.connect(yelpGain);
  yelpGain.connect(ctx.destination);
  yelp.start(now);
  yelp.stop(now + 0.2);

  // Bonus sparkle chord
  [659.25, 880, 1174.66].forEach((freq, i) => {
    const start = now + 0.1 + i * 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.1, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  });
}

// Mischievous cackle stagger when the Grinch swipes a ring!
export function playGrinchStealSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const cackle = [466.16, 415.3, 369.99, 311.13];

  cackle.forEach((freq, i) => {
    const start = now + i * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, start + 0.07);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.1);
  });
}

// Magical gift unwrap + power-up activation chime!
export function playPowerUpSound(type, muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const palettes = {
    freeze: [1046.5, 1318.51, 1567.98, 2093.0], // icy crystalline shimmer
    magnet: [587.33, 739.99, 880.0, 1174.66], // warm heroic D-major lift
    mega: [523.25, 659.25, 783.99, 1046.5, 1318.51], // energetic ascending burst
  };
  const notes = palettes[type] || palettes.mega;

  notes.forEach((freq, i) => {
    const start = now + i * 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'freeze' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.34);
  });
}

// Energetic ascending fanfare when clearing an Endless Wave!
export function playWaveClearSound(wave, muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const pitchBoost = Math.min(1.25, 1 + (wave - 1) * 0.04);
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];

  notes.forEach((baseFreq, i) => {
    const start = now + i * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * pitchBoost, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.45);
  });
}

// Soft airy blizzard wind gust cue
export function playWindGustSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const bufferSize = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(320, now);
  filter.frequency.exponentialRampToValueAtTime(720, now + 0.22);
  filter.frequency.exponentialRampToValueAtTime(280, now + 0.44);
  filter.Q.setValueAtTime(2.5, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.45);
}

// Dramatic playful villain entrance for Grinch & Max Boss Wave!
export function playBossIntroSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const motif = [
    { t: 0.0, f: 146.83, d: 0.16 }, // D3
    { t: 0.18, f: 146.83, d: 0.12 }, // D3
    { t: 0.32, f: 138.59, d: 0.18 }, // C#3
    { t: 0.52, f: 110.0, d: 0.34 }, // A2
  ];

  for (const n of motif) {
    const start = now + n.t;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(n.f, start);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.095, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + n.d);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + n.d + 0.02);
  }
}

// Punchy cartoon bonk when a ring hits the Grinch's Boss Sleigh!
export function playBossHitSound(remainingHp, muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Punchy impact thud-boing
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(520 + (3 - remainingHp) * 90, now + 0.14);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.15, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);

  // Crisp metallic hit confirm ding
  const ding = ctx.createOscillator();
  const dingGain = ctx.createGain();
  ding.type = 'sine';
  ding.frequency.setValueAtTime(880 + (3 - remainingHp) * 160, now + 0.04);
  dingGain.gain.setValueAtTime(0.001, now + 0.04);
  dingGain.gain.linearRampToValueAtTime(0.09, now + 0.055);
  dingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  ding.connect(dingGain);
  dingGain.connect(ctx.destination);
  ding.start(now + 0.04);
  ding.stop(now + 0.28);
}

// Huge triumphant fanfare when Grinch & Max's Boss Sleigh is defeated!
export function playBossDefeatSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
  notes.forEach((freq, i) => {
    const start = now + i * 0.06;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.52);
  });
}

// Crisp pop/shatter when splashing a Lump of Coal off a candy cane
export function playCoalClearSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(540, now);
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.085, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

// Sparkling trophy-unlock chime when a Milestone is completed!
export function playMilestoneSound(muted) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [783.99, 1046.5, 1318.51, 1567.98];
  notes.forEach((freq, i) => {
    const start = now + i * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.095, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}
