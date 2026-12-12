// Snowglobe Water-Ring Toss simulation & Canvas 2D renderer
// Supports modular challenges: Countdown Rush, 3rd Golden Top-Hat Pole, Hard Mode, Santa, Grinch, Gifts, Endless Waves, Boss Waves, & Themes

import { getThemeById } from './progression';

export const RING_COUNT = 8;
const DESKTOP_FLAKE_COUNT = 140;
const MOBILE_FLAKE_COUNT = 55;
const COMBO_WINDOW_MS = 4500;
const RING_BONUS_MS = 4000;
const COMBO_BONUS_MS = 1000;

export const POWERUP_TYPES = ['freeze', 'magnet', 'mega'];
export const POWERUP_META = {
  freeze: {
    label: '❄️ Time Freeze',
    shortLabel: 'TIME FREEZE!',
    color: '#74c0fc',
    boxColor: '#228be6',
    ribbonColor: '#e7f5ff',
    durationMs: 6500,
  },
  magnet: {
    label: '🧲 Candy Magnet',
    shortLabel: 'CANDY MAGNET!',
    color: '#ffd43b',
    boxColor: '#d9122b',
    ribbonColor: '#ffd43b',
    durationMs: 7000,
  },
  mega: {
    label: '🫧 Mega Jets',
    shortLabel: 'MEGA JETS!',
    color: '#63e6be',
    boxColor: '#0ca678',
    ribbonColor: '#fff3bf',
    durationMs: 7000,
  },
};

const SNOW_BUCKET_STYLES = [
  'rgba(235, 245, 255, 0.42)',
  'rgba(235, 245, 255, 0.62)',
  'rgba(235, 245, 255, 0.80)',
  'rgba(235, 245, 255, 0.96)',
];

function detectMobileViewport(width) {
  if (width < 768) return true;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(pointer: coarse)').matches;
  }
  return false;
}

const REGULAR_PALETTE = [
  { main: '#ff5c77', light: '#ffb3c1', dark: '#a81f3a' },
  { main: '#38d9a9', light: '#a6f7de', dark: '#117a5c' },
  { main: '#4dabf7', light: '#b5e0ff', dark: '#185ea1' },
  { main: '#ff924c', light: '#ffd0b0', dark: '#b54c0b' },
  { main: '#b197fc', light: '#e2d7ff', dark: '#5e3fb8' },
  { main: '#f783ac', light: '#fcc2d7', dark: '#a62b5a' },
  { main: '#63e6be', light: '#c3fae8', dark: '#1d8a68' },
  { main: '#74c0fc', light: '#d0ebff', dark: '#1c7ed6' },
];

const GOLDEN_PALETTE = {
  main: '#ffd43b',
  light: '#fff9db',
  dark: '#9e6b00',
};

export function getCountdownDurationMs(challenges) {
  if (challenges?.endless) return 40000;
  return challenges?.thirdPole ? 40000 : 35000;
}

export function getEndlessWaveConfig(wave) {
  return {
    endless: true,
    countdown: true,
    thirdPole: wave >= 2,
    grinch: wave >= 3,
    wind: wave >= 4,
    hardMode: wave >= 5,
    boss: wave % 5 === 0,
    santa: true,
    gifts: true,
  };
}

export function getWaveUnlockBanner(wave) {
  if (wave % 5 === 0) return '👑 BOSS: Bonk Grinch Sleigh ×3!';
  if (wave === 2) return '+🎩 3rd Golden Pole!';
  if (wave === 3) return '+😈 Sneaky Grinch!';
  if (wave === 4) return '+🌬️ Blizzard Crosswinds!';
  if (wave === 6) return '⚡ Faster Blizzard!';
  return '⚡ Blizzard Speed Up!';
}

export function computeLayout(width, height, gameEnabled, challenges) {
  const thirdPole = Boolean(challenges?.thirdPole);
  const isCompact = width < 520;
  const maxChamberWidth = Math.min(width, Math.max(340, Math.min(height * 0.98, 660)));
  const playWidth = gameEnabled ? maxChamberWidth : width;
  const leftWall = (width - playWidth) / 2;
  const rightWall = leftWall + playWidth;
  const centerX = width / 2;

  const bottomReserve = gameEnabled ? Math.max(88, Math.min(116, height * 0.145)) : 0;
  const floorY = height - bottomReserve;
  const topWall = gameEnabled ? (isCompact ? 114 : 92) : 0;

  const snowmanSize = gameEnabled
    ? Math.max(92, Math.min(162, playWidth * 0.31, (floorY - topWall) * 0.29))
    : Math.min(180, width * 0.4);

  const snowmanX = centerX - snowmanSize / 2;
  const snowmanY = floorY - snowmanSize + (gameEnabled ? 6 : 0);

  const ringOuterR = Math.max(15.5, Math.min(21.5, playWidth * 0.043));
  const ringTube = Math.max(5.0, ringOuterR * 0.29);
  const ringInnerR = ringOuterR - ringTube;
  const ringStackStep = ringTube * 1.85;

  const pegOffset = Math.min(
    playWidth * 0.31,
    Math.max(snowmanSize * 0.58 + ringOuterR * 0.55, playWidth * 0.255)
  );
  const pegHeight = Math.max(94, Math.min(152, floorY * 0.265));
  const pegRadius = Math.max(5.5, Math.min(7.6, playWidth * 0.0135));
  const pegBaseY = floorY - 6;
  const pegTipY = pegBaseY - pegHeight;

  const sideMaxRings = thirdPole ? 4 : 5;

  const pegs = [
    {
      index: 0,
      side: 'left',
      x: centerX - pegOffset,
      baseY: pegBaseY,
      tipY: pegTipY,
      height: pegHeight,
      radius: pegRadius,
      isGolden: false,
      maxRings: sideMaxRings,
    },
    {
      index: 1,
      side: 'right',
      x: centerX + pegOffset,
      baseY: pegBaseY,
      tipY: pegTipY,
      height: pegHeight,
      radius: pegRadius,
      isGolden: false,
      maxRings: sideMaxRings,
    },
  ];

  if (thirdPole) {
    // 3rd Pole: Golden Crown Peg perched cleanly atop the snowman's top hat!
    const topPegBaseY = snowmanY + snowmanSize * 0.06;
    const topPegHeight = Math.max(60, Math.min(86, (floorY - topWall) * 0.17));
    pegs.push({
      index: 2,
      side: 'top',
      x: centerX,
      baseY: topPegBaseY,
      tipY: topPegBaseY - topPegHeight,
      height: topPegHeight,
      radius: pegRadius * 0.86,
      isGolden: true,
      maxRings: 2,
    });
  }

  const nozzleInset = Math.max(36, playWidth * 0.13);
  const nozzles = {
    left: { x: leftWall + nozzleInset, y: floorY - 4 },
    right: { x: rightWall - nozzleInset, y: floorY - 4 },
  };

  return {
    width,
    height,
    isCompact,
    playWidth,
    leftWall,
    rightWall,
    centerX,
    floorY,
    topWall,
    snowmanSize,
    snowmanX,
    snowmanY,
    ringOuterR,
    ringTube,
    ringInnerR,
    ringStackStep,
    pegs,
    nozzles,
  };
}

export function createSnowflakes(width, height, count = DESKTOP_FLAKE_COUNT) {
  return Array.from({ length: count }, () => {
    const z = Math.random();
    const size = 1.2 + z * 3.2;
    const opacityBucket = Math.min(3, Math.floor(z * 4));
    return {
      x: Math.random() * width,
      y: height - size - Math.random() * 14,
      vx: 0,
      vy: 0,
      size,
      z,
      opacityBucket,
      sinkSpeed: 0.005 + z * 0.012,
      drag: 0.91 + z * 0.02,
      turbulence: 0.5 + Math.random() * 1.1,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.025,
    };
  });
}

export function createRings(layout, challenges) {
  const thirdPole = Boolean(challenges?.thirdPole);
  const rings = [];
  const { leftWall, rightWall, centerX, floorY, ringOuterR, playWidth } = layout;

  for (let i = 0; i < RING_COUNT; i++) {
    // In 3-pole mode, 2 shimmering Golden Rings go on the Top-Hat Golden Peg
    const isGolden = thirdPole && i >= RING_COUNT - 2;
    const palette = isGolden
      ? GOLDEN_PALETTE
      : REGULAR_PALETTE[i % REGULAR_PALETTE.length];

    const side = i % 2 === 0 ? -1 : 1;
    const slotInSide = Math.floor(i / 2);
    const spread = playWidth * 0.13 + slotInSide * (ringOuterR * 1.1);
    const rawX = centerX + side * spread + (Math.random() - 0.5) * 18;
    const x = Math.max(leftWall + ringOuterR + 8, Math.min(rightWall - ringOuterR - 8, rawX));
    const y = floorY - ringOuterR - 4 - (slotInSide % 2) * (ringOuterR * 0.72);

    rings.push({
      id: i,
      isGolden,
      x,
      y,
      vx: (Math.random() - 0.5) * 0.6,
      vy: -Math.random() * 0.8,
      angle: (Math.random() - 0.5) * 0.5,
      angularVelocity: (Math.random() - 0.5) * 0.04,
      tilt3D: 0.45 + Math.random() * 0.35,
      flutterPhase: Math.random() * Math.PI * 2,
      color: palette.main,
      lightColor: palette.light,
      darkColor: palette.dark,
      state: 'free', // 'free' | 'hooked'
      pegIndex: -1,
      stackIndex: 0,
      liftOffset: 0,
      liftVelocity: 0,
      popCooldown: 0,
      hookGlow: 0,
    });
  }
  return rings;
}

export class RingTossSimulation {
  constructor(canvas, challenges = {}, callbacks = {}, themeId = 'midnight') {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    this.callbacks = callbacks;
    this.theme = getThemeById(themeId);

    this.gameEnabled = true;
    const isEndless = Boolean(challenges.endless);
    this.challenges = isEndless
      ? getEndlessWaveConfig(1)
      : {
          endless: false,
          countdown: Boolean(challenges.countdown),
          thirdPole: Boolean(challenges.thirdPole),
          hardMode: Boolean(challenges.hardMode),
          santa: challenges.santa !== undefined ? Boolean(challenges.santa) : true,
          grinch: challenges.grinch !== undefined ? Boolean(challenges.grinch) : true,
          gifts: challenges.gifts !== undefined ? Boolean(challenges.gifts) : true,
          wind: Boolean(challenges.wind),
          boss: Boolean(challenges.boss),
        };

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile = detectMobileViewport(this.width);
    this.dpr = this.isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.maxBubbles = this.isMobile ? 24 : 50;
    this.maxSparkles = this.isMobile ? 30 : 65;

    this.layout = computeLayout(this.width, this.height, this.gameEnabled, this.challenges);
    this.snowflakes = createSnowflakes(
      this.width,
      this.height,
      this.isMobile ? MOBILE_FLAKE_COUNT : DESKTOP_FLAKE_COUNT
    );
    this.rings = createRings(this.layout, this.challenges);
    this.bubbles = [];
    this.sparkles = [];
    this.popups = [];

    // Offscreen static caches (eliminates per-frame SVG, clip, ellipse, and gradient overhead)
    this.backdropCanvas = null;
    this.poleSprites = [];
    this.ringSprites = new Map();
    this.giftSprites = new Map();
    this.coalSprite = null;
    this.bubbleSprite = null;
    this._hookedByPeg = [[], [], []];
    this._freeRings = [];

    this.snowmanImg = new Image();
    this.snowmanImg.src = '/snowglobe_character/snowman-without-snow-svgrepo-com.svg';
    this.snowmanLoaded = false;
    this.snowmanImg.onload = () => {
      this.snowmanLoaded = true;
      this.rebuildStaticCaches();
    };

    this.lastScreenX = window.screenX;
    this.lastScreenY = window.screenY;
    this.waterTurbulence = 0;
    this.time = 0;
    this.jetPulse = { left: 0, right: 0 };

    // Round state
    this.wave = 1;
    this.wavesCleared = 0;
    this.totalRingsStacked = 0;
    this.goldenRingsHooked = 0;
    this.doubleSantaAchieved = false;
    this.coalsCleared = 0;
    this.waveTransitionMs = 0;
    this.waveBanner = null;
    this.hookedCount = 0;
    this.highWaterHooked = 0;
    this.score = 0;
    this.santaCatches = 0;
    this.grinchesFoiled = 0;
    this.grinchSteals = 0;
    this.started = false;
    this.elapsedMs = 0;
    this.remainingMs = getCountdownDurationMs(this.challenges);
    this.lastTickSecond = null;
    this.lastHookElapsedMs = -99999;
    this.combo = 0;
    this.bestCombo = 0;
    this.won = false;
    this.lost = false;
    this.jetCount = 0;
    this.poppedCount = 0;
    this.lastMismatchHintTime = -9999;
    this.hudSyncAccum = 0;

    this.santa = this.createSantaState();
    this.grinch = this.createGrinchState();
    this.wind = this.createWindState();
    this.boss = this.createBossState();
    this.coals = [];
    this.bossesDefeated = 0;
    this.gift = null;
    this.nextGiftSpawnMs = 10000 + Math.random() * 4500;
    this.activePowerUp = null;
    this.giftsCollected = 0;

    this.resize(window.innerWidth, window.innerHeight);
  }

  setGameEnabled(enabled) {
    if (this.gameEnabled === enabled) return;
    this.gameEnabled = enabled;
    this.layout = computeLayout(this.width, this.height, this.gameEnabled, this.challenges);
    this.rebuildStaticCaches();
    if (enabled) {
      this.resetGame();
    }
  }

  setTheme(themeId) {
    const nextTheme = getThemeById(themeId);
    if (this.theme.id === nextTheme.id) return;
    this.theme = nextTheme;
    this.rebuildStaticCaches();
  }

  setChallenges(nextChallenges) {
    const isEndless = Boolean(nextChallenges.endless);
    this.challenges = isEndless
      ? getEndlessWaveConfig(1)
      : {
          endless: false,
          countdown: Boolean(nextChallenges.countdown),
          thirdPole: Boolean(nextChallenges.thirdPole),
          hardMode: Boolean(nextChallenges.hardMode),
          santa: nextChallenges.santa !== undefined ? Boolean(nextChallenges.santa) : true,
          grinch: nextChallenges.grinch !== undefined ? Boolean(nextChallenges.grinch) : true,
          gifts: nextChallenges.gifts !== undefined ? Boolean(nextChallenges.gifts) : true,
          wind: Boolean(nextChallenges.wind),
          boss: Boolean(nextChallenges.boss),
        };
    this.resetGame();
  }

  createBossState() {
    return {
      phase: 'idle', // 'idle' | 'entering' | 'patrolling' | 'defeated'
      hp: 3,
      maxHp: 3,
      x: 0,
      y: 0,
      baseY: 150,
      dir: 1,
      speed: 1.55,
      flightPhase: 0,
      hitFlash: 0,
      hitCooldown: 0,
      spinAngle: 0,
      dropCooldownMs: 3000,
      nextDropPegIndex: -1,
      spawnDelayMs: 900,
    };
  }

  createWindState() {
    return {
      phase: 'calm', // 'calm' | 'gusting'
      timerMs: 5500 + Math.random() * 3500,
      durationMs: 4200,
      dir: 1,
      strength: 0,
      streakOffset: 0,
    };
  }

  createGrinchState() {
    return {
      phase: 'idle', // 'idle' | 'peeking' | 'sneaking' | 'stealing' | 'fleeing'
      nextSpawnMs: 6500 + Math.random() * 3500,
      timerMs: 0,
      targetPegIndex: -1,
      entrySide: 'left', // 'left' | 'right'
      dir: 1, // 1 = moving right, -1 = moving left
      x: 0,
      y: 0,
      baseY: 0,
      repelProgress: 0,
      stunFlash: 0,
      foiled: false,
      spinAngle: 0,
      walkPhase: 0,
    };
  }

  createSantaState() {
    return {
      phase: 'idle', // 'idle' | 'warning' | 'flying'
      nextSpawnMs: 5500 + Math.random() * 3500,
      warningMs: 0,
      dir: 1,
      x: 0,
      y: 0,
      baseY: 160,
      vx: 0,
      flightPhase: 0,
      caughtRings: [],
      droppedGift: false,
      trailAccum: 0,
    };
  }

  resize(width, height) {
    const prevLayout = this.layout;
    this.width = width;
    this.height = height;
    this.isMobile = detectMobileViewport(width);
    this.dpr = this.isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.maxBubbles = this.isMobile ? 24 : 50;
    this.maxSparkles = this.isMobile ? 30 : 65;

    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    this.layout = computeLayout(width, height, this.gameEnabled, this.challenges);
    this.rebuildStaticCaches();

    if (this.rings && prevLayout && prevLayout.playWidth > 0) {
      for (const ring of this.rings) {
        if (ring.state === 'hooked') {
          const peg = this.layout.pegs[ring.pegIndex];
          if (peg) {
            ring.x = peg.x;
            ring.y = peg.baseY - 10 - ring.stackIndex * this.layout.ringStackStep;
          }
        } else if (ring.state === 'free') {
          const relX = (ring.x - prevLayout.leftWall) / prevLayout.playWidth;
          const relY = ring.y / Math.max(1, prevLayout.floorY);
          ring.x =
            this.layout.leftWall +
            Math.max(0.05, Math.min(0.95, relX)) * this.layout.playWidth;
          ring.y = Math.min(
            this.layout.floorY - this.layout.ringOuterR - 2,
            Math.max(this.layout.topWall + this.layout.ringOuterR, relY * this.layout.floorY)
          );
        }
      }
    }
  }

  getSnapshot() {
    return {
      wave: this.wave,
      wavesCleared: this.wavesCleared,
      endless: this.challenges.endless,
      totalRingsStacked: this.totalRingsStacked,
      goldenRingsHooked: this.goldenRingsHooked,
      doubleSantaAchieved: this.doubleSantaAchieved,
      coalsCleared: this.coalsCleared,
      hookedCount: this.hookedCount,
      totalRings: RING_COUNT,
      score: this.score,
      santaCatches: this.santaCatches,
      grinchesFoiled: this.grinchesFoiled,
      grinchSteals: this.grinchSteals,
      giftsCollected: this.giftsCollected,
      bossesDefeated: this.bossesDefeated,
      bossActive: this.boss.phase === 'entering' || this.boss.phase === 'patrolling',
      started: this.started,
      elapsedMs: this.elapsedMs,
      remainingMs: this.remainingMs,
      combo: this.combo,
      bestCombo: this.bestCombo,
      won: this.won,
      lost: this.lost,
      jetCount: this.jetCount,
      poppedCount: this.poppedCount,
    };
  }

  resetGame() {
    this.wave = 1;
    this.wavesCleared = 0;
    this.totalRingsStacked = 0;
    this.goldenRingsHooked = 0;
    this.doubleSantaAchieved = false;
    this.coalsCleared = 0;
    this.waveTransitionMs = 0;
    this.waveBanner = null;
    if (this.challenges.endless) {
      this.challenges = getEndlessWaveConfig(1);
    }
    this.layout = computeLayout(this.width, this.height, this.gameEnabled, this.challenges);
    this.rebuildStaticCaches();
    this.rings = createRings(this.layout, this.challenges);
    this.bubbles = [];
    this.sparkles = [];
    this.popups = [];
    this.hookedCount = 0;
    this.highWaterHooked = 0;
    this.score = 0;
    this.santaCatches = 0;
    this.grinchesFoiled = 0;
    this.grinchSteals = 0;
    this.started = false;
    this.elapsedMs = 0;
    this.remainingMs = getCountdownDurationMs(this.challenges);
    this.lastTickSecond = null;
    this.lastHookElapsedMs = -99999;
    this.combo = 0;
    this.bestCombo = 0;
    this.won = false;
    this.lost = false;
    this.jetCount = 0;
    this.poppedCount = 0;
    this.waterTurbulence = 0.25;
    this.santa = this.createSantaState();
    this.grinch = this.createGrinchState();
    this.wind = this.createWindState();
    this.boss = this.createBossState();
    this.coals = [];
    this.bossesDefeated = 0;
    this.gift = null;
    this.nextGiftSpawnMs = 10000 + Math.random() * 4500;
    this.activePowerUp = null;
    this.giftsCollected = 0;
    this.callbacks.onPowerUpChange?.(null);

    for (const ring of this.rings) {
      ring.vy = -1.5 - Math.random() * 1.5;
      ring.vx = (Math.random() - 0.5) * 1.8;
    }

    this.callbacks.onProgress?.(this.getSnapshot());
  }

  markStarted() {
    if (!this.started && !this.won && !this.lost && this.gameEnabled) {
      this.started = true;
      this.callbacks.onProgress?.(this.getSnapshot());
    }
  }

  spawnPopup(x, y, text, color = '#ffffff', size = 14) {
    this.popups.push({
      x,
      y,
      vy: -0.95,
      text,
      color,
      size,
      life: 1,
      decay: 0.015,
    });
  }

  agitatePegRings(pegIndex, impulse) {
    const hooked = this.rings
      .filter((r) => r.state === 'hooked' && r.pegIndex === pegIndex)
      .sort((a, b) => a.stackIndex - b.stackIndex);
    if (hooked.length === 0) return;

    const topIdx = hooked.length - 1;
    for (let i = 0; i < hooked.length; i++) {
      const ring = hooked[i];
      if (this.challenges.hardMode) {
        // Top rings catch the upward current hardest; higher stacks sit closer to the tip!
        const stackFactor = 0.55 + (i === topIdx ? 0.55 : i * 0.18);
        ring.liftVelocity -= impulse * stackFactor;
      } else {
        // Gentle playful bob in non-hard mode (never pops off)
        ring.liftVelocity -= Math.min(1.1, impulse * 0.22);
      }
    }
  }

  fireJet(side, power = 1.0) {
    if (!this.gameEnabled) {
      this.waterTurbulence = Math.min(1, this.waterTurbulence + 0.35);
      return;
    }
    if (this.lost) return;

    this.markStarted();
    this.jetCount += 1;
    this.jetPulse[side] = 1.0;
    this.waterTurbulence = Math.min(1, this.waterTurbulence + 0.26 * power);

    const { nozzles, playWidth, floorY, leftWall, rightWall, pegs } = this.layout;
    const nozzle = nozzles[side];
    const inwardDir = side === 'left' ? 1 : -1;

    // Spawn rising translucent air bubbles (capped for smooth mobile FPS)
    const bubbleCount = Math.round((this.isMobile ? 8 : 12) * power);
    for (let i = 0; i < bubbleCount && this.bubbles.length < this.maxBubbles; i++) {
      const spread = (Math.random() - 0.5) * 26;
      this.bubbles.push({
        x: nozzle.x + spread,
        y: nozzle.y - Math.random() * 10,
        vx: inwardDir * (0.4 + Math.random() * 1.4) + (Math.random() - 0.5) * 0.9,
        vy: -(3.2 + Math.random() * 4.4) * power,
        radius: 2 + Math.random() * 4.5,
        life: 1,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    const isMega = this.activePowerUp?.type === 'mega';
    const hardCalm = isMega ? 0.45 : 1.0;

    // Agitate hooked rings on nearby pegs (drives Hard Mode pop-off!)
    for (const peg of pegs) {
      if (peg.side === side) {
        this.agitatePegRings(peg.index, 3.0 * power * hardCalm);
      } else if (peg.side === 'top') {
        this.agitatePegRings(peg.index, 1.35 * power * hardCalm);
      } else {
        this.agitatePegRings(peg.index, 0.45 * power * hardCalm);
      }
    }

    // Blast the Grinch away if he's peeking or sneaking in! (Mega Jets auto-washes him in 1 pump!)
    if (
      this.challenges.grinch &&
      (this.grinch.phase === 'peeking' || this.grinch.phase === 'sneaking')
    ) {
      const sameSide = side === this.grinch.entrySide;
      this.repelGrinch(isMega ? 1.0 : (sameSide ? 0.56 : 0.22) * power);
    }

    // Slightly extra vertical lift when 3rd Pole or Mega Jets is active
    const topPoleBoost = (this.challenges.thirdPole ? 1.12 : 1.0) * (isMega ? 1.28 : 1.0);

    // Also clear any Lumps of Coal near the fired jet (Mega Jets shatters all coals!)
    if (this.coals.length > 0) {
      for (let i = this.coals.length - 1; i >= 0; i--) {
        const c = this.coals[i];
        const peg = c.pegIndex >= 0 ? pegs[c.pegIndex] : null;
        const sameSide = peg
          ? peg.side === side || peg.side === 'top'
          : (side === 'left' && c.x < this.layout.centerX + 40) ||
            (side === 'right' && c.x > this.layout.centerX - 40);
        if (isMega || sameSide) {
          c.hp -= isMega ? 2 : 0.65 * power;
          c.vy -= 2.2 * power;
          if (c.hp <= 0) {
            this.shatterCoal(i);
          }
        }
      }
    }

    // Also nudge any floating gift box gently if a jet hits underneath it
    if (this.gift) {
      const gdx = this.gift.x - nozzle.x;
      const gdy = nozzle.y - this.gift.y;
      const gDist = Math.hypot(gdx, gdy);
      const gInf = Math.exp(-gDist / (playWidth * 0.55));
      if (gInf > 0.12) {
        this.gift.vy -= 2.4 * gInf * power;
        this.gift.vx += inwardDir * 1.1 * gInf * power;
      }
    }

    // Apply hydro-jet impulse to free rings
    for (const ring of this.rings) {
      if (ring.state !== 'free') continue;

      const dx = ring.x - nozzle.x;
      const dy = nozzle.y - ring.y;
      const dist = Math.hypot(dx, dy);

      const influence = Math.exp(-dist / (playWidth * 0.54));
      const heightBoost = Math.max(0.28, 1 - Math.max(0, dy) / (floorY * 0.98));
      const baseLift = (1.35 + 9.4 * influence * heightBoost) * power * topPoleBoost;

      ring.vy -= baseLift * (0.86 + Math.random() * 0.28);

      const nearWallLeft = ring.x < leftWall + playWidth * 0.16;
      const nearWallRight = ring.x > rightWall - playWidth * 0.16;

      let horizPush = inwardDir * (0.65 + 3.0 * influence) * power;
      if (Math.abs(dx) < playWidth * 0.14) {
        horizPush +=
          (dx * 0.025 + inwardDir * 0.9 + (Math.random() - 0.5) * 1.35) * influence * power;
      } else {
        horizPush += (Math.random() - 0.5) * 0.65 * influence;
      }

      if (nearWallLeft) horizPush += 1.4 * influence;
      if (nearWallRight) horizPush -= 1.4 * influence;

      ring.vx += horizPush;
      ring.angularVelocity += (inwardDir * 0.08 + (Math.random() - 0.5) * 0.14) * (0.4 + influence);
    }

    // Blast nearby snowflakes upward
    for (let i = 0; i < this.snowflakes.length; i++) {
      const flake = this.snowflakes[i];
      const dist = Math.hypot(flake.x - nozzle.x, flake.y - nozzle.y);
      const influence = Math.exp(-dist / (playWidth * 0.65));
      if (influence > 0.08) {
        flake.vy -= (1.5 + 4.5 * influence) * flake.turbulence * power;
        flake.vx += (inwardDir * 1.5 + (Math.random() - 0.5) * 2.2) * influence;
      }
    }
  }

  triggerShakeBurst() {
    if (this.lost) return;
    this.fireJet('left', 0.85);
    this.fireJet('right', 0.85);
  }

  spawnSparkles(x, y, color, count = 18) {
    const capped = this.isMobile ? Math.ceil(count * 0.65) : count;
    for (let i = 0; i < capped && this.sparkles.length < this.maxSparkles; i++) {
      const angle = (Math.PI * 2 * i) / capped + (Math.random() - 0.5) * 0.4;
      const speed = 1.2 + Math.random() * 3.6;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.9,
        size: 2 + Math.random() * 3,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 1,
        decay: 0.018 + Math.random() * 0.016,
      });
    }
  }

  step(dtSeconds, deviceMotion) {
    const clampedSec = Math.min(0.05, Math.max(0.002, dtSeconds));
    const dt = Math.min(2.2, Math.max(0.2, clampedSec * 60));
    this.time += dt;

    // 1. Timers (Count-up, Countdown Rush, Active Power-Up, & Endless Wave Transitions)
    if (this.gameEnabled && this.started && !this.won && !this.lost) {
      const deltaMs = clampedSec * 1000;
      this.elapsedMs += deltaMs;

      // Brief celebratory wave transition pause before dropping the next 8 rings
      if (this.waveTransitionMs > 0) {
        this.waveTransitionMs -= deltaMs;
        if (this.waveTransitionMs <= 0) {
          this.startNextEndlessWave();
        }
      }

      if (this.waveBanner) {
        this.waveBanner.life -= 0.009 * dt;
        if (this.waveBanner.life <= 0) {
          this.waveBanner = null;
        }
      }

      // Active Power-Up countdown
      if (this.activePowerUp) {
        this.activePowerUp.remainingMs -= deltaMs;
        if (this.activePowerUp.remainingMs <= 0) {
          this.activePowerUp = null;
          this.callbacks.onPowerUpChange?.(null);
        }
      }

      const isTimeFrozen =
        this.activePowerUp?.type === 'freeze' || this.waveTransitionMs > 0;

      if (this.challenges.countdown && !isTimeFrozen) {
        this.remainingMs = Math.max(0, this.remainingMs - deltaMs);

        // Final 5-second warning ticks
        const secLeft = Math.ceil(this.remainingMs / 1000);
        if (secLeft <= 5 && secLeft >= 1 && secLeft !== this.lastTickSecond) {
          this.lastTickSecond = secLeft;
          this.callbacks.onCountdownTick?.(secLeft);
        }

        if (this.remainingMs <= 0) {
          this.lost = true;
          this.callbacks.onTimeUp?.(this.getSnapshot());
        }
      }

      this.hudSyncAccum += deltaMs;
      if (this.hudSyncAccum >= 100) {
        this.hudSyncAccum = 0;
        const displayMs = this.challenges.countdown ? this.remainingMs : this.elapsedMs;
        const isUrgent = this.challenges.countdown && !isTimeFrozen && this.remainingMs <= 10000;
        const powerUpRatio = this.activePowerUp
          ? Math.max(0, this.activePowerUp.remainingMs / this.activePowerUp.durationMs)
          : 0;
        this.callbacks.onTimerTick?.(displayMs, isUrgent, powerUpRatio);
      }
    }

    // 2. Detect desktop window shake + mobile accelerometer shake
    const browserMoveX = window.screenX - this.lastScreenX;
    const browserMoveY = window.screenY - this.lastScreenY;
    this.lastScreenX = window.screenX;
    this.lastScreenY = window.screenY;

    const rawMobileMag = Math.hypot(
      deviceMotion.shakenInXDirection || 0,
      deviceMotion.shakenInYDirection || 0,
      (deviceMotion.shakenInZDirection || 0) * 0.7
    );
    const mobileShakeSpeed = rawMobileMag > 3.2 ? rawMobileMag : 0;

    const shakeDecay = Math.pow(0.72, dt);
    deviceMotion.shakenInXDirection *= shakeDecay;
    deviceMotion.shakenInYDirection *= shakeDecay;
    deviceMotion.shakenInZDirection = (deviceMotion.shakenInZDirection || 0) * shakeDecay;

    const browserShakeSpeed = Math.hypot(browserMoveX, browserMoveY);
    const totalShakeSpeed = browserShakeSpeed * 0.4 + mobileShakeSpeed * 4.5;

    if (totalShakeSpeed > 2.5) {
      this.waterTurbulence = Math.min(1, this.waterTurbulence + totalShakeSpeed * 0.008 * dt);
      if (this.gameEnabled && !this.lost && totalShakeSpeed > 6) {
        this.markStarted();
      }
      // Violent shakes agitate all pegs in Hard Mode & repel the sneaky Grinch!
      if (this.gameEnabled && !this.lost && totalShakeSpeed > 13) {
        if (this.challenges.hardMode && totalShakeSpeed > 18) {
          const shakeImpulse = Math.min(3.8, (totalShakeSpeed - 16) * 0.075);
          for (const peg of this.layout.pegs) {
            this.agitatePegRings(peg.index, shakeImpulse);
          }
        }
        if (
          this.challenges.grinch &&
          (this.grinch.phase === 'peeking' || this.grinch.phase === 'sneaking')
        ) {
          this.repelGrinch(Math.min(0.45, (totalShakeSpeed - 12) * 0.035));
        }
        // Strong shakes shatter any Lumps of Coal capping your candy canes!
        if (this.coals.length > 0 && totalShakeSpeed > 15) {
          for (let i = this.coals.length - 1; i >= 0; i--) {
            this.shatterCoal(i);
          }
        }
      }
    }
    this.waterTurbulence *= Math.pow(0.95, dt);

    this.jetPulse.left = Math.max(0, this.jetPulse.left - 0.045 * dt);
    this.jetPulse.right = Math.max(0, this.jetPulse.right - 0.045 * dt);

    // 3. Update entities
    this.updateSnowflakes(
      dt,
      browserMoveX,
      browserMoveY,
      browserShakeSpeed,
      mobileShakeSpeed,
      deviceMotion
    );

    if (this.gameEnabled) {
      this.updateRings(
        dt,
        browserMoveX,
        browserMoveY,
        browserShakeSpeed,
        mobileShakeSpeed,
        deviceMotion
      );
      this.updateSanta(dt, clampedSec * 1000);
      this.updateGrinch(dt, clampedSec * 1000);
      this.updateBossAndCoals(dt, clampedSec * 1000);
      this.updateGift(dt, clampedSec * 1000);
      this.updateWind(dt, clampedSec * 1000);
      this.updateBubbles(dt);
      this.updateSparkles(dt);
      this.updatePopups(dt);
    }

    // 4. Render
    this.render();
  }

  updateSnowflakes(dt, browserMoveX, browserMoveY, browserShakeSpeed, mobileShakeSpeed, deviceMotion) {
    const { width, height } = this;
    const floor = this.gameEnabled ? this.layout.floorY : height;

    for (let i = 0; i < this.snowflakes.length; i++) {
      const f = this.snowflakes[i];

      if (browserShakeSpeed > 3) {
        f.vx += (-browserMoveX * 0.05 + (Math.random() - 0.5) * browserShakeSpeed * 0.1) * f.turbulence;
        f.vy += (-browserMoveY * 0.05 + (Math.random() - 0.5) * browserShakeSpeed * 0.1) * f.turbulence;
      }

      if (mobileShakeSpeed > 3.2) {
        const spreadX = (Math.random() - 0.5) * mobileShakeSpeed * 0.34;
        f.vx += spreadX * f.turbulence;
        f.vy -= mobileShakeSpeed * 0.04 * f.turbulence;
      }

      if (this.waterTurbulence > 0.02) {
        const heightRatio = Math.min(1, f.y / Math.max(1, floor));
        f.vy -= this.waterTurbulence * 0.065 * heightRatio * f.turbulence * dt;
        f.vx += (Math.random() - 0.5) * this.waterTurbulence * 0.22 * f.turbulence * dt;
      }

      f.vy += f.sinkSpeed * dt;
      const windPush =
        this.wind && this.wind.strength > 0.01 ? this.wind.dir * this.wind.strength * 0.24 : 0;
      f.vx +=
        (deviceMotion.tiltedInXDirection * 0.024 +
          windPush +
          Math.sin(this.time * f.swaySpeed + f.swayPhase) * 0.015) *
        dt;

      const drag = Math.pow(f.drag, dt);
      f.vx *= drag;
      f.vy *= drag;

      f.x += f.vx * dt;
      f.y += f.vy * dt;

      const flakeFloor = height - f.size;
      if (f.y >= flakeFloor) {
        f.y = flakeFloor;
        f.vy = 0;
        f.vx *= Math.pow(0.8, dt);
      } else if (f.y < f.size) {
        f.y = f.size;
        f.vy *= -0.15;
      }

      if (f.x >= width - f.size) {
        f.x = width - f.size;
        f.vx *= -0.25;
      } else if (f.x < f.size) {
        f.x = f.size;
        f.vx *= -0.25;
      }
    }
  }

  updateRings(dt, browserMoveX, browserMoveY, browserShakeSpeed, mobileShakeSpeed, deviceMotion) {
    const {
      leftWall,
      rightWall,
      topWall,
      floorY,
      ringOuterR,
      ringInnerR,
      ringStackStep,
      pegs,
      centerX,
      snowmanSize,
      snowmanY,
    } = this.layout;

    // Group hooked rings by peg using reusable arrays (0 per-frame allocations)
    const hookedByPeg = this._hookedByPeg;
    for (let p = 0; p < hookedByPeg.length; p++) {
      hookedByPeg[p].length = 0;
    }
    for (const r of this.rings) {
      if (r.state === 'hooked' && r.pegIndex >= 0 && r.pegIndex < pegs.length) {
        hookedByPeg[r.pegIndex].push(r);
      }
    }
    for (let p = 0; p < pegs.length; p++) {
      const list = hookedByPeg[p];
      if (list.length > 1) {
        list.sort((a, b) => a.stackIndex - b.stackIndex);
      }
      for (let idx = 0; idx < list.length; idx++) {
        list[idx].stackIndex = idx;
      }
    }

    const drag = Math.pow(0.972, dt);
    const rotDrag = Math.pow(0.95, dt);

    for (const ring of this.rings) {
      if (ring.state === 'santa' || ring.state === 'santa_delivered') {
        if (ring.hookGlow > 0) {
          ring.hookGlow = Math.max(0, ring.hookGlow - 0.02 * dt);
        }
        continue;
      }

      if (ring.hookGlow > 0) {
        ring.hookGlow = Math.max(0, ring.hookGlow - 0.025 * dt);
      }
      if (ring.popCooldown > 0) {
        ring.popCooldown = Math.max(0, ring.popCooldown - dt);
      }

      if (ring.state === 'hooked') {
        const peg = pegs[ring.pegIndex];
        if (!peg) continue;

        const targetY = peg.baseY - 10 - ring.stackIndex * ringStackStep;

        // Smoothly slide down onto resting slot
        const diff = targetY - ring.y;
        ring.vy = ring.vy * Math.pow(0.82, dt) + diff * 0.14 * dt;
        ring.y += ring.vy * dt;
        if (ring.y > targetY) {
          ring.y = targetY;
          ring.vy *= -0.15;
        }

        // Lift / bob physics along the peg shaft
        if (this.challenges.hardMode) {
          ring.liftVelocity += 0.23 * dt; // underwater gravity pulling back down the shaft
          ring.liftVelocity *= Math.pow(0.94, dt);
          ring.liftOffset += ring.liftVelocity * dt;
          if (ring.liftOffset > 0) {
            ring.liftOffset = 0;
            ring.liftVelocity *= -0.2;
          }

          // Check if the TOPMOST ring on this peg gets blasted off the tip!
          const pegStack = hookedByPeg[ring.pegIndex];
          const isTopRing = pegStack[pegStack.length - 1] === ring;
          const visualY = ring.y + ring.liftOffset;

          if (
            isTopRing &&
            !this.won &&
            !this.lost &&
            visualY < peg.tipY - ringOuterR * 0.12 &&
            ring.liftVelocity < -0.55
          ) {
            // POP OFF THE PEG!
            ring.state = 'free';
            ring.pegIndex = -1;
            ring.y = peg.tipY - ringOuterR * 0.35;
            ring.liftOffset = 0;
            ring.liftVelocity = 0;
            ring.popCooldown = 44; // ~0.73s grace before re-hooking

            const kickDir =
              peg.side === 'left' ? 1 : peg.side === 'right' ? -1 : Math.random() < 0.5 ? -1 : 1;
            ring.vx = kickDir * (1.8 + Math.random() * 1.4);
            ring.vy = -3.8 - Math.random() * 1.4;
            ring.angularVelocity = kickDir * (0.14 + Math.random() * 0.1);

            pegStack.pop();
            this.hookedCount = Math.max(0, this.hookedCount - 1);
            this.poppedCount += 1;
            this.combo = 0;

            this.spawnPopup(peg.x, peg.tipY - 12, 'POP!', '#ff8787', 14);
            this.spawnSparkles(peg.x, peg.tipY, '#ff8787', 10);
            this.callbacks.onRingPopped?.(this.getSnapshot());
            continue;
          }

          // Clamp non-top rings beneath the tip so they can't phase through top ring
          const maxUp = peg.tipY - ring.y + 4;
          if (ring.liftOffset < maxUp && !isTopRing) {
            ring.liftOffset = maxUp;
            ring.liftVelocity = Math.max(0, ring.liftVelocity);
          }
        } else {
          // Safe cozy spring bob in normal mode
          ring.liftVelocity += -ring.liftOffset * 0.18 * dt;
          ring.liftVelocity *= Math.pow(0.88, dt);
          ring.liftOffset = Math.max(-8, Math.min(2, ring.liftOffset + ring.liftVelocity * dt));
        }

        ring.x += (peg.x - ring.x) * Math.min(1, 0.28 * dt);
        ring.angle += (0 - ring.angle) * Math.min(1, 0.2 * dt);
        ring.tilt3D += (0.36 - ring.tilt3D) * Math.min(1, 0.18 * dt);
        continue;
      }

      // --- Free floating underwater ring physics ---

      if (browserShakeSpeed > 4) {
        ring.vx += -browserMoveX * 0.09 + (Math.random() - 0.5) * browserShakeSpeed * 0.12;
        ring.vy += -browserMoveY * 0.09 - browserShakeSpeed * 0.08;
        ring.angularVelocity += (Math.random() - 0.5) * 0.08;
      }

      if (mobileShakeSpeed > 3.2) {
        const shakeLift = Math.min(6.5, mobileShakeSpeed * 0.34);
        ring.vx +=
          (deviceMotion.shakenInXDirection * 0.14 +
            (Math.random() - 0.5) * mobileShakeSpeed * 0.35);
        ring.vy -= shakeLift * (0.75 + Math.random() * 0.45);
        ring.angularVelocity += (Math.random() - 0.5) * 0.14;
      }

      const isFrozen = this.activePowerUp?.type === 'freeze';
      ring.vy += (isFrozen ? 0.036 : 0.085) * dt;
      const ringWindPush =
        this.wind && this.wind.strength > 0.01 ? this.wind.dir * this.wind.strength * 0.056 : 0;
      ring.vx += (deviceMotion.tiltedInXDirection * 0.24 + ringWindPush) * dt;

      // Candy Magnet power-up gently pulls matching free rings onto nearby peg tips!
      if (this.activePowerUp?.type === 'magnet' && ring.popCooldown <= 0 && !this.lost) {
        for (const peg of pegs) {
          if (ring.isGolden !== peg.isGolden) continue;
          if (hookedByPeg[peg.index].length >= peg.maxRings) continue;
          const mdx = peg.x - ring.x;
          const mdy = peg.tipY - 2 - ring.y;
          if (
            Math.abs(mdx) < ringOuterR * 3.5 &&
            ring.y >= peg.tipY - ringOuterR * 3.2 &&
            ring.y <= peg.tipY + ringOuterR * 1.4
          ) {
            ring.vx += mdx * 0.012 * dt;
            ring.vy += mdy * 0.008 * dt;
            break;
          }
        }
      }

      if (ring.vy > 0.15) {
        const flutter = Math.sin(this.time * 0.055 + ring.flutterPhase);
        ring.vx += flutter * 0.022 * dt;
        ring.angularVelocity += (flutter * 0.008 - ring.angle * 0.006) * dt;
      }

      if (this.waterTurbulence > 0.05) {
        ring.vx += (Math.random() - 0.5) * this.waterTurbulence * 0.14 * dt;
        ring.vy -= this.waterTurbulence * 0.04 * dt;
      }

      ring.vx *= drag;
      ring.vy *= drag;
      const speed = Math.hypot(ring.vx, ring.vy);
      if (speed > 13.5) {
        ring.vx = (ring.vx / speed) * 13.5;
        ring.vy = (ring.vy / speed) * 13.5;
      }

      ring.x += ring.vx * dt;
      ring.y += ring.vy * dt;

      ring.angularVelocity *= rotDrag;
      ring.angle += ring.angularVelocity * dt;
      ring.tilt3D = 0.44 + 0.36 * Math.abs(Math.cos(ring.angle * 1.3 + ring.flutterPhase * 0.5));

      // Chamber walls
      if (ring.x < leftWall + ringOuterR) {
        ring.x = leftWall + ringOuterR;
        ring.vx = Math.abs(ring.vx) * 0.55;
      } else if (ring.x > rightWall - ringOuterR) {
        ring.x = rightWall - ringOuterR;
        ring.vx = -Math.abs(ring.vx) * 0.55;
      }

      if (ring.y < topWall + ringOuterR) {
        ring.y = topWall + ringOuterR;
        ring.vy = Math.abs(ring.vy) * 0.35;
      } else if (ring.y > floorY - ringOuterR) {
        ring.y = floorY - ringOuterR;
        ring.vy = -Math.abs(ring.vy) * 0.25;
        ring.vx *= Math.pow(0.84, dt);
        ring.angularVelocity *= 0.8;
      }

      // Soft deflection off snowman belly
      const bellyX = centerX;
      const bellyY = snowmanY + snowmanSize * 0.68;
      const bellyR = snowmanSize * 0.24;
      const bdx = ring.x - bellyX;
      const bdy = ring.y - bellyY;
      const bDist = Math.hypot(bdx, bdy);
      const minBellyDist = bellyR + ringOuterR * 0.72;
      if (bDist > 0.01 && bDist < minBellyDist) {
        const nx = bdx / bDist;
        const ny = bdy / bDist;
        const overlap = minBellyDist - bDist;
        ring.x += nx * overlap * 0.65;
        ring.y += ny * overlap * 0.65;
        ring.vx += nx * 0.35;
        ring.vy += ny * 0.25;
      }

      // Peg hooking & shaft collisions
      for (const peg of pegs) {
        const dx = ring.x - peg.x;
        const absDx = Math.abs(dx);
        const pegCount = hookedByPeg[peg.index].length;

        const inTipY =
          ring.y >= peg.tipY - ringOuterR * 0.55 && ring.y <= peg.tipY + ringOuterR * 1.05;
        const descending = ring.vy > -1.3;

        if (!this.lost && ring.popCooldown <= 0 && inTipY && descending) {
          const matchesPeg = ring.isGolden === peg.isGolden;
          const cappingCoal = this.coals.find(
            (c) => c.state === 'capping' && c.pegIndex === peg.index
          );

          if (absDx < ringInnerR * 1.18) {
            if (cappingCoal) {
              // Peg is capped by a Lump of Coal—bounce cleanly off the coal lump!
              const pushDir = ring.x >= cappingCoal.x ? 1 : -1;
              ring.vx = pushDir * Math.max(1.8, Math.abs(ring.vx) + 1.0);
              ring.vy = -2.6;
              ring.popCooldown = 18;
              this.callbacks.onBounceMismatch?.();
              if (this.time - this.lastMismatchHintTime > 100) {
                this.lastMismatchHintTime = this.time;
                this.spawnPopup(peg.x, peg.tipY - 18, 'COAL! TAP OR SPLASH!', '#a9e34b', 12);
              }
            } else if (matchesPeg && pegCount < peg.maxRings) {
              // HOOKED!
              ring.state = 'hooked';
              ring.pegIndex = peg.index;
              ring.stackIndex = pegCount;
              hookedByPeg[peg.index].push(ring);
              ring.vx = 0;
              ring.vy = Math.max(0.8, ring.vy * 0.45);
              ring.liftOffset = 0;
              ring.liftVelocity = 0;
              ring.hookGlow = 1.0;

              this.hookedCount += 1;
              this.totalRingsStacked += 1;
              if (ring.isGolden) {
                this.goldenRingsHooked += 1;
              }

              // Combo tracking
              if (this.elapsedMs - this.lastHookElapsedMs <= COMBO_WINDOW_MS) {
                this.combo += 1;
              } else {
                this.combo = 1;
              }
              this.lastHookElapsedMs = this.elapsedMs;
              if (this.combo > this.bestCombo) {
                this.bestCombo = this.combo;
              }

              // Countdown bonus time + score (full points on new milestones to prevent pop-off farming)
              let bonusMs = 0;
              let gainedPts = 25;
              const isNewMilestone = this.hookedCount > this.highWaterHooked;
              if (isNewMilestone) {
                this.highWaterHooked = this.hookedCount;
                const basePts = ring.isGolden ? 250 : 100;
                gainedPts = basePts * Math.max(1, this.combo);
                if (this.challenges.countdown) {
                  bonusMs = RING_BONUS_MS + (this.combo >= 2 ? COMBO_BONUS_MS : 0);
                  this.remainingMs += bonusMs;
                  if (Math.ceil(this.remainingMs / 1000) > 5) {
                    this.lastTickSecond = null;
                  }
                }
              }
              this.score += gainedPts;

              // Floating celebratory popup
              if (bonusMs > 0) {
                const secStr = `+${bonusMs / 1000}s`;
                const label =
                  this.combo >= 2
                    ? `+${gainedPts} · ${secStr} · ${this.combo}x!`
                    : ring.isGolden
                      ? `★ +${gainedPts} · ${secStr}`
                      : `+${gainedPts} · ${secStr}`;
                this.spawnPopup(
                  peg.x,
                  peg.tipY - 12,
                  label,
                  ring.isGolden ? '#ffd43b' : '#69db7c',
                  this.combo >= 2 ? 14.5 : 13.5
                );
              } else if (ring.isGolden) {
                this.spawnPopup(peg.x, peg.tipY - 12, `★ +${gainedPts}`, '#ffd43b', 14.5);
              } else if (this.combo >= 2) {
                this.spawnPopup(
                  peg.x,
                  peg.tipY - 12,
                  `+${gainedPts} · ${this.combo}x!`,
                  '#74c0fc',
                  14
                );
              } else {
                this.spawnPopup(peg.x, peg.tipY - 12, `+${gainedPts}`, '#d0ebff', 13);
              }

              this.spawnSparkles(peg.x, peg.tipY + 4, ring.lightColor, ring.isGolden ? 26 : 18);

              if (this.hookedCount >= RING_COUNT) {
                this.handleGlobeCleared();
              }

              this.callbacks.onRingHooked?.({
                ...this.getSnapshot(),
                isGolden: ring.isGolden,
                bonusMs,
              });
              break;
            } else if (!matchesPeg) {
              // Mismatched peg (e.g. Gold ring on side peg, or regular ring on Top-Hat Gold peg)
              const pushDir = dx >= 0 ? 1 : -1;
              ring.vx = pushDir * Math.max(1.5, Math.abs(ring.vx) + 0.9);
              ring.vy = -2.2;
              ring.angularVelocity += pushDir * 0.12;
              ring.popCooldown = 16;

              this.callbacks.onBounceMismatch?.();
              if (this.time - this.lastMismatchHintTime > 120) {
                this.lastMismatchHintTime = this.time;
                const hint = ring.isGolden ? 'Gold goes up top! ↑' : 'Gold only! ★';
                this.spawnPopup(peg.x, peg.tipY - 14, hint, '#ffd43b', 12);
              }
            }
          } else if (absDx < ringOuterR * 0.96 && ring.y < peg.tipY + 8) {
            // Grazed peg rim
            const pushDir = dx >= 0 ? 1 : -1;
            ring.vx += pushDir * 0.55;
            ring.vy = Math.min(ring.vy, -0.5);
            ring.angularVelocity += pushDir * 0.08;
          }
        }

        // Deflect off peg shaft below the tip
        if (ring.state === 'free' && ring.y > peg.tipY + ringOuterR * 0.8 && ring.y < peg.baseY) {
          const minShaftDist = peg.radius + ringOuterR * 0.72;
          if (absDx < minShaftDist) {
            const pushDir = dx >= 0 ? 1 : -1;
            ring.x = peg.x + pushDir * minShaftDist;
            ring.vx = pushDir * Math.max(0.4, Math.abs(ring.vx) * 0.45);
          }
        }
      }
    }

    // Gentle separation among free rings (reusable array)
    const freeRings = this._freeRings;
    freeRings.length = 0;
    for (let i = 0; i < this.rings.length; i++) {
      if (this.rings[i].state === 'free') freeRings.push(this.rings[i]);
    }
    const minRingDist = ringOuterR * 1.42;
    for (let i = 0; i < freeRings.length; i++) {
      for (let j = i + 1; j < freeRings.length; j++) {
        const a = freeRings[i];
        const b = freeRings[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < minRingDist) {
          const overlap = (minRingDist - dist) * 0.25;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          a.vx -= nx * 0.08;
          a.vy -= ny * 0.08;
          b.vx += nx * 0.08;
          b.vy += ny * 0.08;
        }
      }
    }
  }

  updateBubbles(dt) {
    const { topWall } = this.layout;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.x += (b.vx + Math.sin(this.time * 0.14 + b.wobblePhase) * 0.45) * dt;
      b.y += b.vy * dt;
      b.vx *= Math.pow(0.96, dt);
      b.vy *= Math.pow(0.985, dt);
      b.vy -= 0.04 * dt;
      b.life -= 0.014 * dt;
      if (b.life <= 0 || b.y < topWall - 14) {
        this.bubbles.splice(i, 1);
      }
    }
  }

  updateSparkles(dt) {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 0.03 * dt;
      s.vx *= Math.pow(0.97, dt);
      s.life -= s.decay * dt;
      if (s.life <= 0) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  applyVictoryBonus() {
    if (this.challenges.countdown) {
      this.score += Math.round(this.remainingMs / 100) * 5;
    } else {
      this.score += Math.max(0, Math.round((60000 - this.elapsedMs) / 100) * 3);
    }
  }

  handleGlobeCleared(viaBossDefeat = false) {
    const { centerX, snowmanY, snowmanSize, pegs } = this.layout;
    this.spawnSparkles(centerX, snowmanY + snowmanSize * 0.2, '#ffd43b', 32);
    if (pegs[0]) this.spawnSparkles(pegs[0].x, pegs[0].tipY, '#38d9a9', 20);
    if (pegs[1]) this.spawnSparkles(pegs[1].x, pegs[1].tipY, '#ff5c77', 20);

    // Clear any leftover coals & send boss packing if wave cleared via 8 rings
    this.coals.length = 0;
    if (!viaBossDefeat && (this.boss.phase === 'entering' || this.boss.phase === 'patrolling')) {
      this.boss.phase = 'defeated';
    }

    if (this.challenges.endless) {
      if (this.waveTransitionMs > 0) return;
      const clearedWave = this.wave;
      this.wavesCleared += 1;
      const waveBonusPts = viaBossDefeat ? 2000 : 500 * clearedWave;
      const waveBonusMs = viaBossDefeat
        ? 18000
        : Math.max(10000, 15000 - clearedWave * 1000);
      this.score += waveBonusPts;
      this.remainingMs += waveBonusMs;
      this.lastTickSecond = null;

      this.wave += 1;
      this.waveTransitionMs = 1250;
      this.waveBanner = {
        title: this.wave % 5 === 0 ? `BOSS WAVE ${this.wave}!` : `WAVE ${this.wave}!`,
        subtitle: getWaveUnlockBanner(this.wave),
        bonusText: viaBossDefeat
          ? `👑 BOSS CLEAR! +${waveBonusPts} · +18s`
          : `+${waveBonusPts} pts · +${waveBonusMs / 1000}s`,
        life: 1.0,
      };
      this.callbacks.onWaveClear?.(this.getSnapshot());
    } else if (!this.won) {
      this.won = true;
      this.applyVictoryBonus();
    }
  }

  startNextEndlessWave() {
    const prevThirdPole = this.challenges.thirdPole;
    this.challenges = getEndlessWaveConfig(this.wave);

    this.hookedCount = 0;
    this.highWaterHooked = 0;
    this.waterTurbulence = 0.35;
    this.coals.length = 0;
    this.boss = this.createBossState();

    if (prevThirdPole !== this.challenges.thirdPole) {
      this.layout = computeLayout(this.width, this.height, this.gameEnabled, this.challenges);
      this.rebuildStaticCaches();
    }

    // Drop 8 fresh rings splashing gently from the upper half of the snowglobe!
    const { leftWall, rightWall, topWall, playWidth, ringOuterR } = this.layout;
    const freshRings = createRings(this.layout, this.challenges);
    for (let i = 0; i < freshRings.length; i++) {
      const r = freshRings[i];
      const frac = (i + 0.5) / freshRings.length;
      r.x = Math.max(
        leftWall + ringOuterR + 10,
        Math.min(
          rightWall - ringOuterR - 10,
          leftWall + frac * playWidth + (Math.random() - 0.5) * 24
        )
      );
      r.y = topWall + ringOuterR + 14 + (i % 3) * 18;
      r.vx = (Math.random() - 0.5) * 2.2;
      r.vy = 0.6 + Math.random() * 1.4;
    }
    this.rings = freshRings;

    // Reset Grinch gently if he was mid-sneak on the cleared globe
    if (this.grinch.phase !== 'idle') {
      this.grinch.phase = 'fleeing';
      this.grinch.foiled = false;
    }

    this.callbacks.onProgress?.(this.getSnapshot());
  }

  updateWind(dt, deltaMs) {
    if (!this.challenges.wind) {
      this.wind.strength = 0;
      this.wind.phase = 'calm';
      return;
    }
    const w = this.wind;
    if (!this.started || this.won || this.lost) {
      w.strength = Math.max(0, w.strength - 0.04 * dt);
      return;
    }

    if (w.phase === 'calm') {
      w.strength = Math.max(0, w.strength - 0.04 * dt);
      w.timerMs -= deltaMs;
      if (w.timerMs <= 0) {
        w.phase = 'gusting';
        w.dir = Math.random() < 0.5 ? 1 : -1;
        w.durationMs = 3800 + Math.random() * 1400;
        w.timerMs = w.durationMs;
        this.callbacks.onWindGust?.();
      }
      return;
    }

    // Gusting phase
    w.timerMs -= deltaMs;
    w.streakOffset = (w.streakOffset + w.dir * 5.5 * dt) % 160;
    const peakStrength = 1.0 + Math.min(0.45, Math.max(0, this.wave - 4) * 0.08);
    if (w.timerMs < 800) {
      w.strength = Math.max(0, (w.timerMs / 800) * peakStrength);
    } else {
      w.strength = Math.min(peakStrength, w.strength + 0.035 * dt);
    }

    if (w.timerMs <= 0) {
      w.phase = 'calm';
      const calmBase = Math.max(4800, 9200 - Math.max(0, this.wave - 4) * 700);
      w.timerMs = calmBase + Math.random() * 2800;
    }
  }

  updateSanta(dt, deltaMs) {
    if (!this.challenges.santa) return;
    const s = this.santa;
    const { leftWall, rightWall, topWall, floorY, ringOuterR, pegs, centerX } = this.layout;

    // Determine safe upper sky cruising band above the highest peg
    const highestPegTip = pegs.reduce((minY, p) => Math.min(minY, p.tipY), floorY * 0.6);
    const skyTop = topWall + 46;
    const skyBottom = Math.max(skyTop + 24, highestPegTip - 36);

    if (s.phase === 'idle') {
      if (!this.started || this.won || this.lost) return;
      if (this.boss.phase === 'entering' || this.boss.phase === 'patrolling') return;
      s.nextSpawnMs -= deltaMs;
      if (s.nextSpawnMs <= 0) {
        s.phase = 'warning';
        s.warningMs = 1150;
        s.dir = Math.random() < 0.5 ? 1 : -1;
        s.baseY = skyTop + Math.random() * Math.max(10, skyBottom - skyTop);
        s.y = s.baseY;
        s.caughtRings = [];
        this.callbacks.onSantaApproach?.();
      }
      return;
    }

    if (s.phase === 'warning') {
      s.warningMs -= deltaMs;
      if (s.warningMs <= 0) {
        s.phase = 'flying';
        s.x = s.dir === 1 ? leftWall - 115 : rightWall + 115;
        s.vx = s.dir * (1.28 + Math.random() * 0.34);
        s.flightPhase = 0;
        s.droppedGift = false;
        s.trailAccum = 0;
      }
      return;
    }

    if (s.phase === 'flying') {
      s.x += s.vx * dt;
      s.flightPhase += 0.055 * dt;
      s.y = s.baseY + Math.sin(s.flightPhase) * 14;

      const catchX = s.x + s.dir * -18;
      const catchY = s.y - 16;

      // Santa drops a floating Gift-Box Power-Up near the middle of the globe!
      if (
        this.challenges.gifts &&
        !s.droppedGift &&
        !this.gift &&
        !this.won &&
        !this.lost &&
        Math.abs(s.x - centerX) < 38
      ) {
        s.droppedGift = true;
        this.spawnGift(catchX, s.y + 8);
      }

      // Twinkling golden stardust trail behind sleigh runners
      s.trailAccum += dt;
      if (s.trailAccum >= 2.2) {
        s.trailAccum = 0;
        this.sparkles.push({
          x: s.x + s.dir * -28 + (Math.random() - 0.5) * 8,
          y: s.y + 4 + (Math.random() - 0.5) * 6,
          vx: -s.dir * (0.4 + Math.random() * 0.7),
          vy: (Math.random() - 0.5) * 0.4,
          size: 1.5 + Math.random() * 2.2,
          color: Math.random() < 0.65 ? '#ffd43b' : '#ffffff',
          life: 0.9,
          decay: 0.025,
        });
      }

      // Move any rings currently riding on Santa's sleigh
      for (const ring of s.caughtRings) {
        ring.x = catchX;
        ring.y = s.y - 7 - ring.santaSlot * 8.5;
        ring.angle = Math.cos(s.flightPhase) * 0.08 * s.dir;
        ring.tilt3D = 0.36;
      }

      // Check if any free ring lands on Santa's sleigh catch post / gift basket!
      if (!this.lost && s.caughtRings.length < 2) {
        for (const ring of this.rings) {
          if (ring.state !== 'free' || ring.popCooldown > 0) continue;

          const dx = Math.abs(ring.x - catchX);
          const dy = Math.abs(ring.y - catchY);

          if (dx < ringOuterR * 1.5 && dy < ringOuterR * 1.25) {
            ring.state = 'santa';
            ring.santaSlot = s.caughtRings.length;
            ring.vx = 0;
            ring.vy = 0;
            ring.liftOffset = 0;
            ring.hookGlow = 1.0;
            s.caughtRings.push(ring);

            this.hookedCount += 1;
            this.totalRingsStacked += 1;
            this.santaCatches += 1;

            // Combo update
            if (this.elapsedMs - this.lastHookElapsedMs <= COMBO_WINDOW_MS) {
              this.combo += 1;
            } else {
              this.combo = 1;
            }
            this.lastHookElapsedMs = this.elapsedMs;
            if (this.combo > this.bestCombo) {
              this.bestCombo = this.combo;
            }

            // Big Santa Bonus Points & Countdown Time Bonus!
            const isDoubleSanta = s.caughtRings.length >= 2;
            if (isDoubleSanta) {
              this.doubleSantaAchieved = true;
            }
            const bonusPts = ring.isGolden || isDoubleSanta ? 750 : 500;
            this.score += bonusPts;

            let bonusMs = 0;
            if (this.hookedCount > this.highWaterHooked) {
              this.highWaterHooked = this.hookedCount;
              if (this.challenges.countdown) {
                bonusMs = 6000;
                this.remainingMs += bonusMs;
                if (Math.ceil(this.remainingMs / 1000) > 5) {
                  this.lastTickSecond = null;
                }
              }
            }

            const label =
              bonusMs > 0
                ? `🎅 HO HO HO! +${bonusPts} · +6s!`
                : isDoubleSanta
                  ? `🎅 DOUBLE SANTA! +${bonusPts}!`
                  : `🎅 SANTA BONUS! +${bonusPts}!`;

            this.spawnPopup(catchX, catchY - 18, label, '#ffd43b', 15);
            this.spawnSparkles(catchX, catchY, '#ffd43b', 26);
            this.spawnSparkles(catchX, catchY, '#ff4d6d', 16);

            if (this.hookedCount >= RING_COUNT) {
              this.handleGlobeCleared();
            }

            this.callbacks.onSantaCatch?.({
              ...this.getSnapshot(),
              bonusPts,
              bonusMs,
              isGolden: ring.isGolden,
            });
            break;
          }
        }
      }

      // Finish fly-by once Santa glides past the far edge
      const exited =
        s.dir === 1 ? s.x > rightWall + 145 : s.x < leftWall - 145;
      if (exited) {
        for (const ring of s.caughtRings) {
          ring.state = 'santa_delivered';
        }
        s.caughtRings = [];
        s.phase = 'idle';
        s.nextSpawnMs = 10500 + Math.random() * 6500;
      }
    }
  }

  repelGrinch(amount) {
    const g = this.grinch;
    if (g.phase !== 'peeking' && g.phase !== 'sneaking') return;

    g.repelProgress = Math.min(1, g.repelProgress + amount);
    g.stunFlash = 1.0;

    // Push him backward slightly + splash bubbles on him!
    if (g.phase === 'sneaking') {
      g.x -= g.dir * (18 * amount + 6);
      const { leftWall, rightWall } = this.layout;
      if (g.dir === 1) g.x = Math.max(leftWall + 8, g.x);
      else g.x = Math.min(rightWall - 8, g.x);
    }

    for (let i = 0; i < 6; i++) {
      this.bubbles.push({
        x: g.x + (Math.random() - 0.5) * 20,
        y: g.y + (Math.random() - 0.5) * 18,
        vx: -g.dir * (1.2 + Math.random() * 1.8),
        vy: -1.8 - Math.random() * 2.2,
        radius: 2 + Math.random() * 3.5,
        life: 0.85,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    if (g.repelProgress >= 1) {
      // FOILED! Wash him away & award bonus!
      g.phase = 'fleeing';
      g.foiled = true;
      this.grinchesFoiled += 1;
      const bonusPts = 250;
      this.score += bonusPts;

      let bonusMs = 0;
      if (this.challenges.countdown) {
        bonusMs = 2000;
        this.remainingMs += bonusMs;
        if (Math.ceil(this.remainingMs / 1000) > 5) {
          this.lastTickSecond = null;
        }
      }

      const label = bonusMs > 0 ? `😈 FOILED! +${bonusPts} · +2s!` : `😈 FOILED! +${bonusPts}!`;
      this.spawnPopup(g.x, g.y - 26, label, '#8ce99a', 14.5);
      this.spawnSparkles(g.x, g.y, '#8ce99a', 20);
      this.spawnSparkles(g.x, g.y, '#ffd43b', 12);
      this.callbacks.onGrinchFoiled?.(this.getSnapshot());
    }
  }

  updateGrinch(dt, deltaMs) {
    if (!this.challenges.grinch) return;
    const g = this.grinch;
    const { leftWall, rightWall, playWidth, pegs } = this.layout;

    if (g.stunFlash > 0) {
      g.stunFlash = Math.max(0, g.stunFlash - 0.06 * dt);
    }

    const getPegHookedRings = (pegIdx) =>
      this.rings
        .filter((r) => r.state === 'hooked' && r.pegIndex === pegIdx)
        .sort((a, b) => a.stackIndex - b.stackIndex);

    if (g.phase === 'idle') {
      if (!this.started || this.won || this.lost) return;
      if (this.santa.phase === 'warning') return;
      if (this.boss.phase === 'entering' || this.boss.phase === 'patrolling') return;

      // Only spawn when the player has at least 1 ring stacked on a peg to steal!
      const candidatePegs = pegs.filter((p) => getPegHookedRings(p.index).length > 0);
      if (candidatePegs.length === 0) return;

      g.nextSpawnMs -= deltaMs;
      if (g.nextSpawnMs <= 0) {
        // Prefer side candy canes; fall back to Top-Hat peg if only that has rings
        const sideCandidates = candidatePegs.filter((p) => !p.isGolden);
        const pool = sideCandidates.length > 0 ? sideCandidates : candidatePegs;
        const chosen = pool[Math.floor(Math.random() * pool.length)];

        g.targetPegIndex = chosen.index;
        g.entrySide =
          chosen.side === 'left'
            ? 'left'
            : chosen.side === 'right'
              ? 'right'
              : Math.random() < 0.5
                ? 'left'
                : 'right';
        g.dir = g.entrySide === 'left' ? 1 : -1;
        g.x = g.entrySide === 'left' ? leftWall + 14 : rightWall - 14;
        g.baseY = chosen.isGolden
          ? chosen.baseY - chosen.height * 0.45
          : chosen.baseY - chosen.height * 0.42;
        g.y = g.baseY;
        g.phase = 'peeking';
        g.timerMs = 1200;
        g.repelProgress = 0;
        g.stunFlash = 0;
        g.foiled = false;
        g.spinAngle = 0;
        g.walkPhase = 0;

        this.callbacks.onGrinchSneak?.();
      }
      return;
    }

    const targetPeg = pegs[g.targetPegIndex];

    if (g.phase === 'peeking') {
      g.timerMs -= deltaMs;
      g.walkPhase += 0.1 * dt;
      g.y = g.baseY + Math.sin(g.walkPhase) * 2.5;
      if (g.timerMs <= 0) {
        g.phase = 'sneaking';
      }
      return;
    }

    if (g.phase === 'sneaking') {
      if (!targetPeg || this.won || this.lost) {
        g.phase = 'fleeing';
        g.foiled = false;
        return;
      }

      const stacked = getPegHookedRings(targetPeg.index);
      if (stacked.length === 0) {
        // Nothing left to steal—scurry away!
        g.phase = 'fleeing';
        g.foiled = false;
        return;
      }

      const topRing = stacked[stacked.length - 1];
      const desiredY = Math.min(targetPeg.baseY - 22, topRing.y);
      g.baseY += (desiredY - g.baseY) * Math.min(1, 0.08 * dt);

      // Slow, readable sneaky creep speed (scales up gently on Endless Wave 6+)
      const waveSpeedMult = this.challenges.endless
        ? 1 + Math.min(0.45, Math.max(0, this.wave - 5) * 0.08)
        : 1;
      const creepSpeed = Math.max(0.65, Math.min(1.05, playWidth * 0.0017)) * waveSpeedMult;
      g.x += g.dir * creepSpeed * dt;
      g.walkPhase += 0.16 * dt;
      g.y = g.baseY + Math.abs(Math.sin(g.walkPhase)) * -5;

      // Gently decay repel progress if player stops splashing him
      g.repelProgress = Math.max(0, g.repelProgress - 0.0018 * dt);

      const grabStopX = targetPeg.x - g.dir * 24;
      const reached = g.dir === 1 ? g.x >= grabStopX : g.x <= grabStopX;
      if (reached) {
        g.x = grabStopX;
        g.phase = 'stealing';
        g.timerMs = 260;
      }
      return;
    }

    if (g.phase === 'stealing') {
      g.timerMs -= deltaMs;
      if (g.timerMs <= 0) {
        if (targetPeg && !this.won && !this.lost) {
          const stacked = getPegHookedRings(targetPeg.index);
          const stolen = stacked[stacked.length - 1];
          if (stolen) {
            stolen.state = 'free';
            stolen.pegIndex = -1;
            stolen.y = targetPeg.tipY - this.layout.ringOuterR * 0.45;
            stolen.liftOffset = 0;
            stolen.liftVelocity = 0;
            stolen.popCooldown = 54;
            stolen.vx = g.dir * (2.2 + Math.random() * 1.2);
            stolen.vy = -4.2 - Math.random() * 1.2;
            stolen.angularVelocity = g.dir * 0.16;

            this.hookedCount = Math.max(0, this.hookedCount - 1);
            this.grinchSteals += 1;
            this.combo = 0;

            this.spawnPopup(targetPeg.x, targetPeg.tipY - 14, 'SWIPED! 😈', '#94d82d', 14.5);
            this.spawnSparkles(targetPeg.x, targetPeg.tipY, '#94d82d', 14);
            this.callbacks.onGrinchSteal?.(this.getSnapshot());
          }
        }
        g.phase = 'fleeing';
        g.foiled = false;
      }
      return;
    }

    if (g.phase === 'fleeing') {
      const speed = g.foiled ? 5.2 : 3.6;
      g.x -= g.dir * speed * dt;
      if (g.foiled) {
        g.y -= 0.7 * dt;
        g.spinAngle -= g.dir * 0.24 * dt;
        if (Math.random() < 0.45) {
          this.bubbles.push({
            x: g.x + (Math.random() - 0.5) * 14,
            y: g.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 1.2,
            vy: -1.6 - Math.random() * 1.5,
            radius: 2 + Math.random() * 3,
            life: 0.75,
            wobblePhase: Math.random() * Math.PI * 2,
          });
        }
      } else {
        g.walkPhase += 0.35 * dt;
        g.y = g.baseY + Math.abs(Math.sin(g.walkPhase)) * -6;
      }

      const exited = g.dir === 1 ? g.x < leftWall - 44 : g.x > rightWall + 44;
      if (exited) {
        g.phase = 'idle';
        g.nextSpawnMs = 11000 + Math.random() * 5500;
      }
    }
  }

  spawnGift(x, y) {
    if (!this.challenges.gifts || this.gift || this.won || this.lost) return;
    // Prefer a power-up type different from the currently active one
    const pool = this.activePowerUp
      ? POWERUP_TYPES.filter((t) => t !== this.activePowerUp.type)
      : POWERUP_TYPES;
    const type = pool[Math.floor(Math.random() * pool.length)];
    this.gift = {
      type,
      x,
      y,
      vx: (Math.random() - 0.5) * 0.5,
      vy: 0.35,
      swayPhase: Math.random() * Math.PI * 2,
      floorTimerMs: 0,
      onFloor: false,
    };
  }

  collectGift() {
    if (!this.gift || this.won || this.lost) return false;
    const { x, y, type } = this.gift;
    const meta = POWERUP_META[type];
    this.gift = null;
    this.nextGiftSpawnMs = 13500 + Math.random() * 5500;

    this.giftsCollected += 1;
    this.score += 150;
    this.activePowerUp = {
      type,
      remainingMs: meta.durationMs,
      durationMs: meta.durationMs,
    };

    this.spawnPopup(x, y - 16, `${meta.shortLabel} +150`, meta.color, 14.5);
    this.spawnSparkles(x, y, meta.color, 20);
    this.spawnSparkles(x, y, '#ffffff', 10);

    this.callbacks.onPowerUpChange?.({
      type,
      label: meta.label,
      color: meta.color,
      durationMs: meta.durationMs,
    });
    this.callbacks.onGiftCollected?.({
      ...this.getSnapshot(),
      powerUpType: type,
    });
    return true;
  }

  tryCollectGiftAt(clientX, clientY) {
    if (!this.gameEnabled || this.won || this.lost) return false;
    // Check floating Gift Box first
    if (this.gift && Math.hypot(clientX - this.gift.x, clientY - this.gift.y) <= 44) {
      this.markStarted();
      return this.collectGift();
    }
    // Check Lumps of Coal (generous touch radius centered accurately on each coal lump)
    let closestIdx = -1;
    let closestDist = 44;
    for (let i = 0; i < this.coals.length; i++) {
      const c = this.coals[i];
      const d = Math.hypot(clientX - c.x, clientY - c.y);
      if (d <= closestDist) {
        closestDist = d;
        closestIdx = i;
      }
    }
    if (closestIdx >= 0) {
      this.markStarted();
      this.shatterCoal(closestIdx);
      return true;
    }
    return false;
  }

  shatterCoal(index) {
    const c = this.coals[index];
    if (!c) return;
    this.coals.splice(index, 1);
    this.coalsCleared += 1;
    this.score += 75;
    this.spawnSparkles(c.x, c.y, '#94d82d', 10);
    this.spawnSparkles(c.x, c.y, '#adb5bd', 8);
    this.spawnPopup(c.x, c.y - 12, 'COAL CLEARED +75', '#a9e34b', 12);
    this.callbacks.onCoalClear?.(this.getSnapshot());
  }

  updateBossAndCoals(dt, deltaMs) {
    const b = this.boss;
    const { leftWall, rightWall, topWall, floorY, ringOuterR, pegs } = this.layout;

    // 1. Update active Lumps of Coal
    for (let i = this.coals.length - 1; i >= 0; i--) {
      const c = this.coals[i];
      c.wobblePhase += 0.14 * dt;

      if (c.state === 'capping') {
        const peg = pegs[c.pegIndex];
        if (!peg) {
          this.coals.splice(i, 1);
          continue;
        }
        c.x = peg.x + Math.sin(c.wobblePhase) * 1.2;
        c.y = peg.tipY - 2;
        continue;
      }

      // Falling coal: gently tracks straight down onto its target pole tip!
      c.vy += 0.06 * dt;
      if (c.vy > 2.6) c.vy = 2.6;
      const aimPeg = c.targetPegIndex >= 0 ? pegs[c.targetPegIndex] : null;
      if (aimPeg) {
        c.vx += (aimPeg.x - c.x) * 0.014 * dt;
      }
      c.vx *= Math.pow(0.9, dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.angle += 0.06 * dt;

      // Check if coal lands squarely on an uncapped peg tip
      for (const peg of pegs) {
        const alreadyCapped = this.coals.some(
          (other) => other.state === 'capping' && other.pegIndex === peg.index
        );
        if (alreadyCapped) continue;

        if (Math.abs(c.x - peg.x) < 16 && c.y >= peg.tipY - 12 && c.y <= peg.tipY + 14 && c.vy > 0) {
          c.state = 'capping';
          c.pegIndex = peg.index;
          c.x = peg.x;
          c.y = peg.tipY - 2;
          c.vx = 0;
          c.vy = 0;
          c.angle = 0;
          this.spawnPopup(peg.x, peg.tipY - 18, 'COAL CAPPED!', '#94d82d', 12);
          break;
        }
      }

      if (c.state === 'falling' && c.y > floorY - 10) {
        this.spawnSparkles(c.x, floorY - 12, '#868e96', 6);
        this.coals.splice(i, 1);
      }
    }

    // 2. Boss Sleigh State Machine
    if (!this.challenges.boss) return;

    const highestPegTip = pegs.reduce((minY, p) => Math.min(minY, p.tipY), floorY * 0.6);
    const bossSkyY = Math.max(topWall + 56, Math.min(highestPegTip - 52, topWall + 82));

    if (b.phase === 'idle') {
      if (!this.started || this.won || this.lost || this.waveTransitionMs > 0) return;
      b.spawnDelayMs -= deltaMs;
      if (b.spawnDelayMs <= 0) {
        const tier = this.challenges.endless ? Math.floor(this.wave / 5) : 1;
        b.maxHp = Math.min(5, 2 + tier); // 3 HP on Wave 5 / Custom, 4 on Wave 10, 5 on Wave 15+
        b.hp = b.maxHp;
        b.dir = Math.random() < 0.5 ? 1 : -1;
        b.x = b.dir === 1 ? leftWall - 95 : rightWall + 95;
        b.baseY = bossSkyY;
        b.y = b.baseY;
        b.speed = 1.45 + Math.min(0.65, (tier - 1) * 0.18);
        b.flightPhase = 0;
        b.hitFlash = 0;
        b.hitCooldown = 0;
        b.spinAngle = 0;
        b.dropCooldownMs = 3400;
        b.phase = 'entering';

        this.spawnPopup(
          this.layout.centerX,
          bossSkyY + 28,
          '👑 BONK GRINCH SLEIGH!',
          '#ffd43b',
          15
        );
        this.callbacks.onBossIntro?.(this.getSnapshot());
      }
      return;
    }

    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - 0.06 * dt);
    if (b.hitCooldown > 0) b.hitCooldown = Math.max(0, b.hitCooldown - dt);

    if (b.phase === 'entering') {
      b.x += b.dir * (b.speed * 1.35) * dt;
      b.flightPhase += 0.065 * dt;
      b.y = b.baseY + Math.sin(b.flightPhase) * 10;

      const entered =
        b.dir === 1 ? b.x >= leftWall + 78 : b.x <= rightWall - 78;
      if (entered) {
        b.phase = 'patrolling';
      }
      return;
    }

    if (b.phase === 'patrolling') {
      if (this.won || this.lost) return;

      b.x += b.dir * b.speed * dt;
      b.flightPhase += 0.065 * dt;
      b.y = b.baseY + Math.sin(b.flightPhase) * 12;

      // Turn around cleanly at the chamber edges (wide enough to pass directly over both side poles)
      const leftBound = leftWall + 54;
      const rightBound = rightWall - 54;
      if (b.x <= leftBound) {
        b.x = leftBound;
        b.dir = 1;
      } else if (b.x >= rightBound) {
        b.x = rightBound;
        b.dir = -1;
      }

      // Periodically pick a random uncapped pole and drop a Lump of Coal RIGHT above it!
      b.dropCooldownMs -= deltaMs;
      if (b.dropCooldownMs <= 0 && this.coals.length < 2) {
        const uncappedPegs = pegs.filter(
          (p) =>
            !this.coals.some(
              (c) =>
                (c.state === 'capping' && c.pegIndex === p.index) ||
                (c.state === 'falling' && c.targetPegIndex === p.index)
            )
        );

        if (uncappedPegs.length > 0) {
          // Pick a target pole if we don't have a valid uncapped one queued
          let targetPeg = uncappedPegs.find((p) => p.index === b.nextDropPegIndex);
          if (!targetPeg) {
            targetPeg = uncappedPegs[Math.floor(Math.random() * uncappedPegs.length)];
            b.nextDropPegIndex = targetPeg.index;
          }

          // Drop directly from the sleigh's gift sack as it passes over the target pole!
          const sackX = b.x - b.dir * 16;
          if (Math.abs(sackX - targetPeg.x) <= Math.max(10, b.speed * 5)) {
            this.coals.push({
              x: targetPeg.x,
              y: b.y + 8,
              vx: 0,
              vy: 0.9,
              state: 'falling',
              pegIndex: -1,
              targetPegIndex: targetPeg.index,
              hp: 1.0,
              wobblePhase: Math.random() * Math.PI * 2,
              angle: 0,
            });
            b.nextDropPegIndex = -1;
            b.dropCooldownMs = 4200 + Math.random() * 2200;
          }
        }
      }

      // Check if any free flying ring BONKS the Grinch & Max Boss Sleigh!
      if (b.hitCooldown <= 0) {
        for (let i = 0; i < this.rings.length; i++) {
          const ring = this.rings[i];
          if (ring.state !== 'free' || ring.popCooldown > 0) continue;

          if (
            Math.abs(ring.x - b.x) < 42 + ringOuterR * 0.75 &&
            Math.abs(ring.y - (b.y - 6)) < 26 + ringOuterR * 0.75
          ) {
            // BONK!!
            ring.vy = 2.6;
            ring.vx = (ring.x >= b.x ? 1 : -1) * 2.5;
            ring.angularVelocity = (Math.random() - 0.5) * 0.25;
            ring.popCooldown = 20;

            b.hp -= 1;
            b.hitFlash = 1.0;
            b.hitCooldown = 38;
            this.score += 300;
            this.spawnSparkles(b.x, b.y - 6, '#94d82d', 18);
            this.spawnSparkles(b.x, b.y - 6, '#ffd43b', 14);

            if (b.hp > 0) {
              this.spawnPopup(b.x, b.y - 30, `💥 BONK! +300 (${b.hp} left)`, '#ffd43b', 14.5);
              // Drop a helpful Gift Box out of Grinch's stolen sack when down to 1 HP!
              if (b.hp === 1 && this.challenges.gifts && !this.gift) {
                this.spawnGift(b.x, b.y + 14);
              }
              this.callbacks.onBossHit?.({
                ...this.getSnapshot(),
                bossHp: b.hp,
              });
            } else {
              // BOSS DEFEATED!!
              b.phase = 'defeated';
              this.bossesDefeated += 1;
              this.coals.length = 0;
              this.spawnSparkles(b.x, b.y, '#ffd43b', 30);
              this.spawnSparkles(b.x, b.y, '#ff5c77', 18);

              if (this.challenges.endless) {
                this.callbacks.onBossDefeat?.(this.getSnapshot());
                this.handleGlobeCleared(true);
              } else {
                this.score += 2000;
                if (this.challenges.countdown) {
                  this.remainingMs += 18000;
                  this.lastTickSecond = null;
                }
                this.spawnPopup(
                  b.x,
                  b.y - 24,
                  this.challenges.countdown
                    ? '👑 BOSS DEFEATED! +2000 · +18s!'
                    : '👑 BOSS DEFEATED! +2000!',
                  '#ffd43b',
                  15.5
                );
                this.callbacks.onBossDefeat?.(this.getSnapshot());
              }
            }
            break;
          }
        }
      }
      return;
    }

    if (b.phase === 'defeated') {
      b.x += b.dir * 5.2 * dt;
      b.y -= 1.8 * dt;
      b.spinAngle += b.dir * 0.22 * dt;
      if (Math.random() < 0.4 && this.bubbles.length < this.maxBubbles) {
        this.bubbles.push({
          x: b.x + (Math.random() - 0.5) * 20,
          y: b.y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -1.2 - Math.random() * 1.4,
          radius: 2.5 + Math.random() * 3.5,
          life: 0.75,
          wobblePhase: Math.random() * Math.PI * 2,
        });
      }
      if (b.x < leftWall - 150 || b.x > rightWall + 150 || b.y < topWall - 110) {
        b.phase = 'idle';
        b.spawnDelayMs = 999999; // Stay defeated for the rest of this wave/round
      }
    }
  }

  updateGift(dt, deltaMs) {
    if (!this.challenges.gifts) return;
    const { leftWall, rightWall, topWall, floorY, playWidth, ringOuterR } = this.layout;

    if (!this.gift) {
      if (!this.started || this.won || this.lost) return;
      this.nextGiftSpawnMs -= deltaMs;
      if (this.nextGiftSpawnMs <= 0) {
        const margin = Math.max(46, playWidth * 0.16);
        const gx = leftWall + margin + Math.random() * Math.max(20, playWidth - margin * 2);
        this.spawnGift(gx, topWall + 14);
      }
      return;
    }

    const g = this.gift;
    g.swayPhase += 0.06 * dt;

    // Gentle buoyant parachute-like sink
    g.vy += 0.022 * dt;
    if (g.vy > 0.72) g.vy = 0.72;
    g.vx += Math.sin(g.swayPhase) * 0.018 * dt;
    g.vx *= Math.pow(0.96, dt);
    g.vy *= Math.pow(0.97, dt);

    g.x += g.vx * dt;
    g.y += g.vy * dt;

    const pad = 22;
    if (g.x < leftWall + pad) {
      g.x = leftWall + pad;
      g.vx = Math.abs(g.vx) * 0.5;
    } else if (g.x > rightWall - pad) {
      g.x = rightWall - pad;
      g.vx = -Math.abs(g.vx) * 0.5;
    }

    if (g.y < topWall + pad) {
      g.y = topWall + pad;
      g.vy = Math.abs(g.vy) * 0.4;
    }

    const restY = floorY - 18;
    if (g.y >= restY) {
      g.y = restY;
      g.vy = 0;
      g.vx *= Math.pow(0.86, dt);
      g.onFloor = true;
      g.floorTimerMs += deltaMs;
      if (g.floorTimerMs >= 4600) {
        this.gift = null;
        this.nextGiftSpawnMs = 11000 + Math.random() * 5000;
        return;
      }
    } else {
      g.onFloor = false;
    }

    // Also auto-collect if a free flying ring bumps into the gift box!
    if (!this.won && !this.lost) {
      const hitDist = ringOuterR + 17;
      for (let i = 0; i < this.rings.length; i++) {
        const ring = this.rings[i];
        if (ring.state !== 'free') continue;
        if (Math.hypot(ring.x - g.x, ring.y - g.y) <= hitDist) {
          this.collectGift();
          return;
        }
      }
    }
  }

  updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y += p.vy * dt;
      p.vy *= Math.pow(0.97, dt);
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
      }
    }
  }

  rebuildStaticCaches() {
    if (typeof document === 'undefined') return;
    const {
      width,
      height,
      leftWall,
      rightWall,
      playWidth,
      floorY,
      pegs,
      snowmanX,
      snowmanY,
      snowmanSize,
      ringOuterR,
      ringTube,
    } = this.layout;
    if (width <= 0 || height <= 0) return;

    // 1. Pre-render COMPLETE static background (sky gradient + chamber + snowdrift + snowman + peg collars)
    // Eliminates alpha blending, clearRect, and per-frame SVG re-rasterization on mobile!
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.round(width * this.dpr);
    bgCanvas.height = Math.round(height * this.dpr);
    const bctx = bgCanvas.getContext('2d', { alpha: false }) || bgCanvas.getContext('2d');
    if (bctx) {
      bctx.scale(this.dpr, this.dpr);
      const theme = this.theme;

      // Themed sky radial gradient baked once
      const skyRadius = Math.max(width, height) * 0.74;
      const skyGrad = bctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        10,
        width * 0.5,
        height * 0.42,
        skyRadius
      );
      skyGrad.addColorStop(0, theme.skyStops[0]);
      skyGrad.addColorStop(0.58, theme.skyStops[1]);
      skyGrad.addColorStop(1, theme.skyStops[2]);
      bctx.fillStyle = skyGrad;
      bctx.fillRect(0, 0, width, height);

      // Theme-specific static sky art (pre-baked once into backdropCanvas = 0ms mobile FPS cost!)
      if (theme.accent === 'aurora') {
        const aurora1 = bctx.createLinearGradient(0, height * 0.08, width, height * 0.36);
        aurora1.addColorStop(0, 'rgba(32, 224, 168, 0)');
        aurora1.addColorStop(0.32, 'rgba(32, 224, 168, 0.22)');
        aurora1.addColorStop(0.65, 'rgba(132, 94, 247, 0.2)');
        aurora1.addColorStop(1, 'rgba(32, 224, 168, 0)');
        bctx.fillStyle = aurora1;
        bctx.beginPath();
        bctx.moveTo(0, height * 0.22);
        bctx.bezierCurveTo(width * 0.3, height * 0.05, width * 0.65, height * 0.32, width, height * 0.14);
        bctx.lineTo(width, height * 0.36);
        bctx.bezierCurveTo(width * 0.65, height * 0.5, width * 0.3, height * 0.24, 0, height * 0.38);
        bctx.closePath();
        bctx.fill();
      } else if (theme.accent === 'embers') {
        const hearth = bctx.createRadialGradient(
          width * 0.5,
          floorY,
          12,
          width * 0.5,
          floorY,
          Math.max(width * 0.55, 280)
        );
        hearth.addColorStop(0, 'rgba(255, 140, 50, 0.24)');
        hearth.addColorStop(0.55, 'rgba(255, 90, 30, 0.08)');
        hearth.addColorStop(1, 'rgba(255, 90, 30, 0)');
        bctx.fillStyle = hearth;
        bctx.fillRect(0, 0, width, height);
      } else if (theme.accent === 'palace') {
        // Subtle gilded crystalline dome arch
        bctx.strokeStyle = 'rgba(255, 224, 130, 0.16)';
        bctx.lineWidth = 2;
        bctx.beginPath();
        bctx.arc(width * 0.5, floorY * 0.56, Math.min(playWidth * 0.48, floorY * 0.48), Math.PI, 0);
        bctx.stroke();
      }

      // Deterministic subtle starfield for Aurora, Candyland, & Royal Frost Palace
      if (theme.accent === 'aurora' || theme.accent === 'stars' || theme.accent === 'palace') {
        bctx.fillStyle =
          theme.accent === 'palace' ? 'rgba(255, 240, 185, 0.55)' : 'rgba(255, 255, 255, 0.45)';
        for (let i = 0; i < 32; i++) {
          const sx = ((i * 197 + 53) % 1000) / 1000 * width;
          const sy = ((i * 313 + 29) % 1000) / 1000 * (floorY * 0.68);
          const sr = (i % 3 === 0 ? 1.8 : 1.1);
          bctx.fillRect(sx, sy, sr, sr);
        }
      }

      if (this.gameEnabled) {
        if (width - playWidth > 24) {
          const wallGrad = bctx.createLinearGradient(leftWall, 0, rightWall, 0);
          wallGrad.addColorStop(0, 'rgba(180, 225, 255, 0.06)');
          wallGrad.addColorStop(0.08, 'rgba(180, 225, 255, 0.015)');
          wallGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
          wallGrad.addColorStop(0.92, 'rgba(180, 225, 255, 0.015)');
          wallGrad.addColorStop(1, 'rgba(180, 225, 255, 0.06)');
          bctx.fillStyle = wallGrad;
          bctx.fillRect(leftWall, 0, playWidth, height);

          bctx.strokeStyle = 'rgba(195, 232, 255, 0.14)';
          bctx.lineWidth = 1.5;
          bctx.beginPath();
          bctx.moveTo(leftWall, 0);
          bctx.lineTo(leftWall, floorY + 24);
          bctx.moveTo(rightWall, 0);
          bctx.lineTo(rightWall, floorY + 24);
          bctx.stroke();
        }

        const snowGrad = bctx.createLinearGradient(0, floorY - 14, 0, height);
        snowGrad.addColorStop(0, theme.snowTop);
        snowGrad.addColorStop(0.28, theme.snowMid);
        snowGrad.addColorStop(1, theme.snowBot);

        bctx.beginPath();
        bctx.moveTo(0, height);
        bctx.lineTo(0, floorY + 4);
        bctx.quadraticCurveTo(width * 0.25, floorY - 12, width * 0.5, floorY - 4);
        bctx.quadraticCurveTo(width * 0.75, floorY - 12, width, floorY + 4);
        bctx.lineTo(width, height);
        bctx.closePath();
        bctx.fillStyle = snowGrad;
        bctx.fill();

        bctx.beginPath();
        bctx.moveTo(leftWall, floorY + 2);
        bctx.quadraticCurveTo(
          leftWall + playWidth * 0.25,
          floorY - 9,
          leftWall + playWidth * 0.5,
          floorY - 2
        );
        bctx.quadraticCurveTo(leftWall + playWidth * 0.75, floorY - 9, rightWall, floorY + 2);
        bctx.strokeStyle = theme.snowRim;
        bctx.lineWidth = 2;
        bctx.stroke();
      }

      // Bake rasterized Snowman SVG once into the static backdrop!
      if (this.snowmanLoaded) {
        bctx.drawImage(this.snowmanImg, snowmanX, snowmanY, snowmanSize, snowmanSize);
      }

      // Bake static peg base collars
      if (this.gameEnabled) {
        for (const peg of pegs) {
          bctx.fillStyle = peg.isGolden ? 'rgba(255, 212, 59, 0.55)' : 'rgba(220, 238, 255, 0.35)';
          bctx.beginPath();
          bctx.ellipse(peg.x, peg.baseY + 2, peg.radius * 3.1, peg.radius * 1.15, 0, 0, Math.PI * 2);
          bctx.fill();
        }
      }
    }
    this.backdropCanvas = bgCanvas;

    // 2. Pre-render each candy-cane pole sprite once
    this.poleSprites = pegs.map((peg) => {
      const padX = Math.ceil(peg.radius * 2 + 12);
      const padTop = 18;
      const padBottom = 8;
      const spriteW = padX * 2;
      const spriteH = Math.ceil(peg.height + padTop + padBottom);

      const pCanvas = document.createElement('canvas');
      pCanvas.width = Math.round(spriteW * this.dpr);
      pCanvas.height = Math.round(spriteH * this.dpr);
      const pctx = pCanvas.getContext('2d');
      if (pctx) {
        pctx.scale(this.dpr, this.dpr);
        const cx = padX;
        const tipY = padTop;
        const baseY = padTop + peg.height;
        const topR = peg.radius * 0.84;
        const topCenterY = tipY + topR;

        const buildPolePath = () => {
          pctx.beginPath();
          pctx.arc(cx, topCenterY, topR, Math.PI, 0);
          pctx.lineTo(cx + peg.radius, baseY);
          pctx.lineTo(cx - peg.radius, baseY);
          pctx.closePath();
        };

        buildPolePath();
        pctx.fillStyle = peg.isGolden ? '#fff6d6' : '#ffffff';
        pctx.fill();

        pctx.save();
        buildPolePath();
        pctx.clip();

        if (peg.isGolden) {
          pctx.strokeStyle = '#e6a800';
          pctx.lineWidth = Math.max(5.5, peg.radius * 1.15);
          for (let sy = tipY - 8; sy < baseY + 24; sy += 16) {
            pctx.beginPath();
            pctx.moveTo(cx - peg.radius * 2, sy);
            pctx.lineTo(cx + peg.radius * 2, sy - 11);
            pctx.stroke();
          }
          pctx.strokeStyle = '#d9122b';
          pctx.lineWidth = 1.6;
          for (let sy = tipY; sy < baseY + 24; sy += 16) {
            pctx.beginPath();
            pctx.moveTo(cx - peg.radius * 2, sy);
            pctx.lineTo(cx + peg.radius * 2, sy - 11);
            pctx.stroke();
          }
        } else {
          pctx.strokeStyle = '#e0112b';
          pctx.lineWidth = Math.max(6.2, peg.radius * 1.2);
          for (let sy = tipY - 8; sy < baseY + 26; sy += 18) {
            pctx.beginPath();
            pctx.moveTo(cx - peg.radius * 2, sy);
            pctx.lineTo(cx + peg.radius * 2, sy - 12);
            pctx.stroke();
          }
          pctx.strokeStyle = '#ff2442';
          pctx.lineWidth = 1.8;
          for (let sy = tipY + 1; sy < baseY + 26; sy += 18) {
            pctx.beginPath();
            pctx.moveTo(cx - peg.radius * 2, sy);
            pctx.lineTo(cx + peg.radius * 2, sy - 12);
            pctx.stroke();
          }
        }

        const glossGrad = pctx.createLinearGradient(cx - peg.radius, 0, cx + peg.radius, 0);
        glossGrad.addColorStop(0, 'rgba(35, 10, 18, 0.42)');
        glossGrad.addColorStop(0.22, 'rgba(255, 255, 255, 0.08)');
        glossGrad.addColorStop(0.36, 'rgba(255, 255, 255, 0.52)');
        glossGrad.addColorStop(0.48, 'rgba(255, 255, 255, 0.04)');
        glossGrad.addColorStop(0.78, 'rgba(20, 8, 16, 0.16)');
        glossGrad.addColorStop(1, 'rgba(25, 6, 14, 0.5)');
        pctx.fillStyle = glossGrad;
        pctx.fillRect(cx - peg.radius - 2, tipY - 4, peg.radius * 2 + 4, peg.height + 10);
        pctx.restore();

        buildPolePath();
        pctx.strokeStyle = peg.isGolden
          ? 'rgba(255, 232, 145, 0.55)'
          : 'rgba(255, 255, 255, 0.35)';
        pctx.lineWidth = 1;
        pctx.stroke();

        if (peg.isGolden) {
          this.drawTinyStar(pctx, cx, tipY - 6, 5.5, '#fff5b8');
        }
      }

      return { canvas: pCanvas, width: spriteW, height: spriteH, padX, padTop };
    });

    // 3. Pre-render glossy Ring Sprites (replaces 32 stroked ellipses/frame with 8 fast GPU blits!)
    this.ringSprites.clear();
    const ringSize = Math.ceil((ringOuterR + ringTube + 8) * 2);
    const half = ringSize / 2;

    const makeRingCanvas = (palette, isGolden, mode) => {
      const c = document.createElement('canvas');
      c.width = Math.round(ringSize * this.dpr);
      c.height = Math.round(ringSize * this.dpr);
      const rctx = c.getContext('2d');
      if (!rctx) return c;
      rctx.scale(this.dpr, this.dpr);
      rctx.translate(half, half);
      rctx.lineCap = 'round';

      const start = mode === 'back' ? Math.PI : 0;
      const end = mode === 'front' ? Math.PI : Math.PI * 2;
      const r = mode === 'full' ? ringOuterR : ringOuterR * 0.96;

      if (mode === 'full' && isGolden) {
        rctx.beginPath();
        rctx.arc(0, 0, r, 0, Math.PI * 2);
        rctx.strokeStyle = 'rgba(255, 212, 59, 0.28)';
        rctx.lineWidth = ringTube + 6;
        rctx.stroke();
      }

      if (mode === 'full') {
        rctx.beginPath();
        rctx.arc(1.2, 2.5, r, 0, Math.PI * 2);
        rctx.strokeStyle = 'rgba(4, 10, 20, 0.32)';
        rctx.lineWidth = ringTube + 1;
        rctx.stroke();
      }

      // Depth edge
      rctx.beginPath();
      rctx.arc(0, 1.2, r, start, end);
      rctx.strokeStyle = palette.dark;
      rctx.lineWidth = ringTube + 1.4;
      rctx.stroke();

      // Main ring color
      rctx.beginPath();
      rctx.arc(0, 0, r, start, end);
      rctx.strokeStyle = palette.main;
      rctx.lineWidth = ringTube;
      rctx.stroke();

      // Glossy specular highlight
      rctx.beginPath();
      if (mode === 'full') {
        rctx.arc(0, -ringTube * 0.18, r * 0.96, Math.PI * 1.08, Math.PI * 1.92);
      } else {
        rctx.arc(0, -ringTube * 0.2, r * 0.97, start, end);
      }
      rctx.strokeStyle = palette.light;
      rctx.globalAlpha = mode === 'back' ? 0.35 : isGolden ? 0.9 : 0.72;
      rctx.lineWidth = ringTube * 0.32;
      rctx.stroke();

      return c;
    };

    const allPalettes = [
      ...REGULAR_PALETTE.map((p) => ({ p, isGolden: false })),
      { p: GOLDEN_PALETTE, isGolden: true },
    ];
    for (const { p, isGolden } of allPalettes) {
      if (this.ringSprites.has(p.main)) continue;
      this.ringSprites.set(p.main, {
        full: makeRingCanvas(p, isGolden, 'full'),
        back: makeRingCanvas(p, isGolden, 'back'),
        front: makeRingCanvas(p, isGolden, 'front'),
        size: ringSize,
        half,
      });
    }

    // 4. Pre-render reusable glossy Bubble Sprite
    const bSize = 24;
    const bCanvas = document.createElement('canvas');
    bCanvas.width = Math.round(bSize * this.dpr);
    bCanvas.height = Math.round(bSize * this.dpr);
    const bubCtx = bCanvas.getContext('2d');
    if (bubCtx) {
      bubCtx.scale(this.dpr, this.dpr);
      bubCtx.beginPath();
      bubCtx.arc(12, 12, 9.5, 0, Math.PI * 2);
      bubCtx.fillStyle = 'rgba(180, 235, 255, 0.2)';
      bubCtx.fill();
      bubCtx.strokeStyle = 'rgba(220, 248, 255, 0.78)';
      bubCtx.lineWidth = 1.4;
      bubCtx.stroke();
      bubCtx.beginPath();
      bubCtx.arc(8.8, 8.8, 2.3, 0, Math.PI * 2);
      bubCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      bubCtx.fill();
    }
    this.bubbleSprite = bCanvas;

    // 5. Pre-render 3 festive Wrapped Gift-Box Power-Up Sprites
    this.giftSprites.clear();
    const gSize = 40;
    for (const type of POWERUP_TYPES) {
      const meta = POWERUP_META[type];
      const gc = document.createElement('canvas');
      gc.width = Math.round(gSize * this.dpr);
      gc.height = Math.round(gSize * this.dpr);
      const gctx = gc.getContext('2d');
      if (gctx) {
        gctx.scale(this.dpr, this.dpr);

        // Soft outer glow halo
        gctx.fillStyle = meta.color;
        gctx.globalAlpha = 0.22;
        gctx.beginPath();
        gctx.arc(20, 21, 18, 0, Math.PI * 2);
        gctx.fill();
        gctx.globalAlpha = 1;

        // Gift box body
        gctx.fillStyle = meta.boxColor;
        gctx.beginPath();
        gctx.roundRect(8, 12, 24, 21, 4.5);
        gctx.fill();

        // Gift lid slightly wider
        gctx.beginPath();
        gctx.roundRect(6.5, 10, 27, 6.5, 3);
        gctx.fill();

        // Crisp highlight rim
        gctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        gctx.lineWidth = 1;
        gctx.strokeRect(8.5, 12.5, 23, 20);

        // Vertical & horizontal festive ribbon
        gctx.fillStyle = meta.ribbonColor;
        gctx.fillRect(17.5, 10, 5, 23);
        gctx.fillRect(8, 20, 24, 4.2);

        // Cute ribbon bow loops on top
        gctx.strokeStyle = meta.ribbonColor;
        gctx.lineWidth = 2.4;
        gctx.beginPath();
        gctx.ellipse(15.5, 7.5, 4.2, 2.8, -0.35, 0, Math.PI * 2);
        gctx.ellipse(24.5, 7.5, 4.2, 2.8, 0.35, 0, Math.PI * 2);
        gctx.stroke();

        // Center bow knot
        gctx.fillStyle = meta.ribbonColor;
        gctx.beginPath();
        gctx.arc(20, 9.5, 2.6, 0, Math.PI * 2);
        gctx.fill();
      }
      this.giftSprites.set(type, { canvas: gc, size: gSize, half: gSize / 2 });
    }

    // 6. Pre-render Lump of Coal sprite for Boss Waves
    const cSize = 28;
    const cCanvas = document.createElement('canvas');
    cCanvas.width = Math.round(cSize * this.dpr);
    cCanvas.height = Math.round(cSize * this.dpr);
    const cctx = cCanvas.getContext('2d');
    if (cctx) {
      cctx.scale(this.dpr, this.dpr);
      // Soft grumpy lime aura
      cctx.fillStyle = 'rgba(148, 216, 45, 0.22)';
      cctx.beginPath();
      cctx.arc(14, 14, 13, 0, Math.PI * 2);
      cctx.fill();

      // Jagged charcoal lump
      cctx.fillStyle = '#252932';
      cctx.beginPath();
      cctx.moveTo(6, 10);
      cctx.lineTo(12, 4.5);
      cctx.lineTo(20, 6.5);
      cctx.lineTo(23.5, 14);
      cctx.lineTo(19, 22.5);
      cctx.lineTo(9.5, 22);
      cctx.lineTo(5, 16.5);
      cctx.closePath();
      cctx.fill();

      cctx.strokeStyle = '#5c6678';
      cctx.lineWidth = 1.2;
      cctx.stroke();

      // Facet highlight + sly glowing green crack
      cctx.fillStyle = '#3f4654';
      cctx.beginPath();
      cctx.moveTo(11, 7);
      cctx.lineTo(17.5, 9);
      cctx.lineTo(14.5, 13);
      cctx.lineTo(9.5, 11);
      cctx.closePath();
      cctx.fill();

      cctx.strokeStyle = '#a9e34b';
      cctx.lineWidth = 1.4;
      cctx.beginPath();
      cctx.moveTo(10, 15.5);
      cctx.lineTo(14, 14);
      cctx.lineTo(18, 16.5);
      cctx.stroke();
    }
    this.coalSprite = { canvas: cCanvas, size: cSize, half: cSize / 2 };
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Single opaque blit of static sky + chamber + snowdrift + snowman + peg collars!
    if (this.backdropCanvas) {
      ctx.drawImage(this.backdropCanvas, 0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = '#0d1624';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.gameEnabled) {
      this.drawWind(ctx);
      this.drawNozzles(ctx);
      this.drawPegsAndHookedRings(ctx);
      this.drawGrinch(ctx);
      this.drawSanta(ctx);
      this.drawBossAndCoals(ctx);
      this.drawGift(ctx);
      this.drawFreeRings(ctx);
      this.drawBubbles(ctx);
      this.drawSparkles(ctx);
      this.drawPopups(ctx);
      this.drawWaveBanner(ctx);
    }

    this.drawSnowflakes(ctx);

    ctx.restore();
  }

  drawNozzles(ctx) {
    const { nozzles } = this.layout;

    for (const side of ['left', 'right']) {
      const n = nozzles[side];
      const pulse = this.jetPulse[side];
      const tilt = side === 'left' ? 0.22 : -0.22;

      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(tilt);

      // Lightweight layered plume glow (0 gradient allocations!)
      if (pulse > 0.03) {
        const r = 34 * pulse + 10;
        ctx.fillStyle = 'rgba(140, 230, 255, 0.22)';
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(0, -22, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(180, 242, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(0, -16, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = pulse > 0.05 ? 'rgba(130, 220, 255, 0.85)' : 'rgba(170, 205, 235, 0.45)';
      ctx.beginPath();
      ctx.roundRect(-12, -5, 24, 10, 5);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = pulse > 0.05 ? '#e0faff' : 'rgba(20, 35, 55, 0.7)';
      ctx.beginPath();
      ctx.ellipse(0, -5, 7.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawPegsAndHookedRings(ctx) {
    const { pegs, ringOuterR, ringTube } = this.layout;
    const hookedByPeg = this._hookedByPeg;

    for (const peg of pegs) {
      const stacked = hookedByPeg[peg.index];
      const topRing = stacked[stacked.length - 1];
      let popDanger = 0;
      if (this.challenges.hardMode && topRing) {
        const distToTip = topRing.y + topRing.liftOffset - peg.tipY;
        if (distToTip < peg.height * 0.42) {
          popDanger = Math.max(0, Math.min(1, 1 - distToTip / (peg.height * 0.42)));
        }
      }

      // 1) Back halves of hooked rings
      for (const ring of stacked) {
        this.drawHookedRingHalf(ctx, ring, ringOuterR, ringTube, 'back', 0);
      }

      // 2) Draw cached glossy candy-cane pole sprite (1 fast drawImage call!)
      const sprite = this.poleSprites[peg.index];
      if (sprite) {
        ctx.drawImage(
          sprite.canvas,
          peg.x - sprite.padX,
          peg.tipY - sprite.padTop,
          sprite.width,
          sprite.height
        );
      }

      // Lightweight tip halo (zero gradient allocations)
      const glowRadius = peg.radius * (peg.isGolden ? 3.8 : 2.6) + popDanger * 9;
      if (popDanger > 0.25) {
        ctx.fillStyle = 'rgba(255, 90, 90, 0.28)';
        ctx.beginPath();
        ctx.arc(peg.x, peg.tipY, glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 120, 120, 0.4)';
        ctx.beginPath();
        ctx.arc(peg.x, peg.tipY, glowRadius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.activePowerUp?.type === 'magnet') {
        const magPulse = 0.5 + 0.5 * Math.sin(this.time * 0.22);
        ctx.strokeStyle = 'rgba(255, 212, 59, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(peg.x, peg.tipY, peg.radius * 2.8 + magPulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (peg.isGolden) {
        ctx.fillStyle = 'rgba(255, 224, 102, 0.22)';
        ctx.beginPath();
        ctx.arc(peg.x, peg.tipY, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) Front halves of hooked rings
      for (const ring of stacked) {
        this.drawHookedRingHalf(
          ctx,
          ring,
          ringOuterR,
          ringTube,
          'front',
          ring === topRing ? popDanger : 0
        );
      }
    }
  }

  drawTinyStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.4;
      const a = (Math.PI * i) / 4 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawHookedRingHalf(ctx, ring, outerR, tube, half, popDanger) {
    const spr = this.ringSprites.get(ring.color);
    const y = ring.y + ring.liftOffset;

    ctx.save();
    ctx.translate(ring.x, y);
    if (ring.angle !== 0) ctx.rotate(ring.angle);

    if (half === 'front' && (ring.hookGlow > 0.04 || popDanger > 0.35)) {
      ctx.beginPath();
      ctx.ellipse(0, 0, outerR * 0.96, outerR * ring.tilt3D, 0, 0, Math.PI);
      ctx.strokeStyle = popDanger > 0.35 ? '#ff6b6b' : ring.lightColor;
      ctx.globalAlpha = Math.max(ring.hookGlow * 0.35, popDanger * 0.4);
      ctx.lineWidth = tube + 6;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (spr) {
      const scaleX = outerR / this.layout.ringOuterR;
      ctx.scale(scaleX, ring.tilt3D * scaleX);
      ctx.drawImage(
        half === 'back' ? spr.back : spr.front,
        -spr.half,
        -spr.half,
        spr.size,
        spr.size
      );
    }

    ctx.restore();
  }

  drawSanta(ctx) {
    if (!this.challenges.santa) return;
    const s = this.santa;
    const { leftWall, rightWall, ringOuterR, ringTube } = this.layout;

    // 1. Edge warning telegraph before Santa enters
    if (s.phase === 'warning') {
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 0.35);
      const badgeX = s.dir === 1 ? leftWall + 34 : rightWall - 34;
      const badgeY = s.baseY;

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(224, 17, 43, 0.28)';
      ctx.strokeStyle = 'rgba(255, 212, 59, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(badgeX - 24, badgeY - 14, 48, 28, 14);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff5cc';
      ctx.fillText(s.dir === 1 ? '🎅 →' : '← 🎅', badgeX, badgeY + 1);
      ctx.restore();
      return;
    }

    if (s.phase !== 'flying') return;

    const pitch = Math.cos(s.flightPhase) * 0.06;

    // 2. Back halves of any rings riding on Santa's sleigh catch post
    for (const ring of s.caughtRings) {
      this.drawHookedRingHalf(ctx, ring, ringOuterR * 0.9, ringTube * 0.92, 'back', 0);
    }

    // 3. Draw Santa, Sleigh, Catch Post, and Reindeer Team
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.dir, 1);
    ctx.rotate(pitch);

    // Subtle magical golden moonbeam glow behind sleigh (0 gradient allocations)
    ctx.fillStyle = 'rgba(255, 224, 120, 0.11)';
    ctx.beginPath();
    ctx.arc(8, -6, 56, 0, Math.PI * 2);
    ctx.fill();

    // --- Golden Harness Reins ---
    ctx.strokeStyle = 'rgba(255, 216, 95, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.quadraticCurveTo(28, -4, 42, -9);
    ctx.quadraticCurveTo(58, -5, 72, -10);
    ctx.stroke();

    // --- Two Galloping Reindeer ---
    const drawReindeer = (rx, ry, phaseOffset, isRudolph) => {
      const gallop = Math.sin(this.time * 0.28 + phaseOffset);
      ctx.save();
      ctx.translate(rx, ry);

      // Legs
      ctx.strokeStyle = '#6b4226';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Back legs
      ctx.moveTo(-6, 2);
      ctx.lineTo(-9 - gallop * 4, 10);
      ctx.moveTo(-3, 2);
      ctx.lineTo(-4 + gallop * 3.5, 10);
      // Front legs
      ctx.moveTo(5, 2);
      ctx.lineTo(8 + gallop * 4.5, 10);
      ctx.moveTo(7, 2);
      ctx.lineTo(5 - gallop * 3.5, 10);
      ctx.stroke();

      // Body
      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9.5, 4.6, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Little white tail
      ctx.fillStyle = '#f5ebe0';
      ctx.beginPath();
      ctx.arc(-9.5, -1.5, 2, 0, Math.PI * 2);
      ctx.fill();

      // Neck & Head
      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath();
      ctx.moveTo(5, -2);
      ctx.lineTo(10, -9);
      ctx.lineTo(14.5, -8);
      ctx.lineTo(11, 1);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(13, -9.5, 5, 3.2, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Antlers
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10.5, -12);
      ctx.lineTo(8, -18);
      ctx.moveTo(9.5, -15);
      ctx.lineTo(12.5, -17.5);
      ctx.moveTo(11.5, -12);
      ctx.lineTo(13, -18.5);
      ctx.stroke();

      // Festive red collar with gold bell
      ctx.strokeStyle = '#e0112b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(7.5, -5.5);
      ctx.lineTo(11, -3.5);
      ctx.stroke();

      // Rudolph's glowing red nose! (0 gradient allocations)
      if (isRudolph) {
        ctx.fillStyle = 'rgba(255, 50, 65, 0.32)';
        ctx.beginPath();
        ctx.arc(18, -9, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff2a3c';
        ctx.beginPath();
        ctx.arc(17.8, -9, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    drawReindeer(44, -4, 0, false);
    drawReindeer(74, -6, 1.3, true);

    // --- Back Sleigh Catch Post (the Bonus Ring Target!) ---
    const postX = -18;
    const postTipY = -30;
    const postBaseY = -4;

    if (s.caughtRings.length < 2) {
      const targetPulse = 0.5 + 0.5 * Math.sin(this.time * 0.22);
      ctx.fillStyle = 'rgba(255, 224, 102, 0.25)';
      ctx.beginPath();
      ctx.arc(postX, postTipY + 4, 14 + targetPulse * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mini golden-red candy post sticking up from the back of the sleigh (no clip!)
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(postX - 3, postTipY, 6, postBaseY - postTipY);
    ctx.fillStyle = '#e0112b';
    for (let sy = postTipY + 2; sy < postBaseY - 2; sy += 8) {
      ctx.fillRect(postX - 3, sy, 6, 3.5);
    }

    this.drawTinyStar(ctx, postX, postTipY - 3, 4.5, '#ffd43b');

    // --- Santa sitting inside the sleigh ---
    // Red coat torso
    ctx.fillStyle = '#d9122b';
    ctx.beginPath();
    ctx.ellipse(2, -11, 9, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy head
    ctx.fillStyle = '#ffd8be';
    ctx.beginPath();
    ctx.arc(3, -21, 5.8, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy white beard
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5.5, -18.5, 4.8, 0, Math.PI * 2);
    ctx.arc(2.5, -16.5, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Red Santa hat + white trim + pom-pom
    ctx.fillStyle = '#e0112b';
    ctx.beginPath();
    ctx.moveTo(-2.5, -24);
    ctx.quadraticCurveTo(3, -33, -7, -28);
    ctx.lineTo(-2.5, -24);
    ctx.lineTo(8.5, -24);
    ctx.quadraticCurveTo(4, -32, -2.5, -24);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-3.2, -25.5, 12.2, 3.2, 1.6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-7.5, -27.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // --- Classic Curved Crimson & Gold Sleigh ---
    // Golden curved runner underneath
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 7);
    ctx.lineTo(19, 7);
    ctx.quadraticCurveTo(28, 7, 29, -1);
    ctx.stroke();

    // Runner struts
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.lineTo(-16, 7);
    ctx.moveTo(10, 1);
    ctx.lineTo(10, 7);
    ctx.stroke();

    // Crimson sleigh body (solid rich crimson — 0 gradient allocations)
    ctx.fillStyle = '#d9122b';
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.quadraticCurveTo(-24, 3, -12, 3);
    ctx.lineTo(15, 3);
    ctx.quadraticCurveTo(23, 3, 24, -8);
    ctx.quadraticCurveTo(18, -11, 14, -7);
    ctx.lineTo(-10, -7);
    ctx.quadraticCurveTo(-18, -15, -26, -12);
    ctx.closePath();
    ctx.fill();

    // Gold trim along sleigh top edge
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();

    // 4. Front halves of any rings riding on Santa's sleigh catch post!
    for (const ring of s.caughtRings) {
      this.drawHookedRingHalf(ctx, ring, ringOuterR * 0.9, ringTube * 0.92, 'front', 0);
    }
  }

  drawGrinch(ctx) {
    if (!this.challenges.grinch) return;
    const g = this.grinch;
    if (g.phase === 'idle') return;

    const isStunned = g.stunFlash > 0.1 || g.foiled;

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.spinAngle);
    ctx.scale(g.dir, 1);

    // Subtle mischievous emerald aura (0 gradient allocations)
    ctx.fillStyle = isStunned ? 'rgba(130, 225, 255, 0.22)' : 'rgba(116, 214, 71, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    // Reaching sneaky green arm + grabby fingers (when sneaking or stealing!)
    if (g.phase === 'sneaking' || g.phase === 'stealing') {
      const reach = g.phase === 'stealing' ? 24 : 18 + Math.sin(g.walkPhase * 2) * 3;
      ctx.strokeStyle = '#52b738';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, 3);
      ctx.quadraticCurveTo(reach * 0.55, -2, reach, -4);
      ctx.stroke();

      // Little grabbing fingers
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(reach, -4);
      ctx.lineTo(reach + 4.5, -7);
      ctx.moveTo(reach, -4);
      ctx.lineTo(reach + 5, -3.5);
      ctx.moveTo(reach, -4);
      ctx.lineTo(reach + 4, 0);
      ctx.stroke();
    }

    // Furry green shoulders / stolen red tunic collar
    ctx.fillStyle = '#3f9c28';
    ctx.beginPath();
    ctx.ellipse(-1, 13, 10.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d9122b';
    ctx.beginPath();
    ctx.ellipse(-1, 15, 9.5, 6.2, 0, 0, Math.PI);
    ctx.fill();

    // Classic pear-shaped furry green Grinch head (solid fill — 0 gradient allocations)
    ctx.fillStyle = isStunned ? '#8ce99a' : '#52b738';

    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.quadraticCurveTo(-13, 4, -7, 9);
    ctx.quadraticCurveTo(0, 12, 8, 8);
    ctx.quadraticCurveTo(13, 4, 10, -5);
    ctx.quadraticCurveTo(7, -13, 0, -13);
    ctx.quadraticCurveTo(-7, -13, -9, -6);
    ctx.closePath();
    ctx.fill();

    // Cheek fur tufts
    ctx.fillStyle = '#52b738';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(-14, 4);
    ctx.lineTo(-9, 6);
    ctx.moveTo(10, 2);
    ctx.lineTo(14, 4);
    ctx.lineTo(9, 6);
    ctx.fill();

    // Eyes (slanted yellow mischievous eyes vs. startled wide eyes when splashed!)
    if (isStunned) {
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(1, -2.5, 3.2, 0, Math.PI * 2);
      ctx.arc(7.2, -2.5, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1b2b12';
      ctx.beginPath();
      ctx.arc(1.4, -2.5, 1.3, 0, Math.PI * 2);
      ctx.arc(7.5, -2.5, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Startled "O" mouth
      ctx.fillStyle = '#1e3a12';
      ctx.beginPath();
      ctx.ellipse(4, 4.5, 2.4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.ellipse(1, -2, 3, 2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(7.2, -2, 2.8, 2, -0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e2e10';
      ctx.beginPath();
      ctx.arc(2, -1.8, 1.2, 0, Math.PI * 2);
      ctx.arc(7.8, -1.8, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Furrowed sneaky eyebrows
      ctx.strokeStyle = '#1d4a11';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2.5, -5.5);
      ctx.lineTo(3.5, -3.5);
      ctx.moveTo(10.5, -5.5);
      ctx.lineTo(5.2, -3.5);
      ctx.stroke();

      // Sly crooked Grinch grin!
      ctx.strokeStyle = '#1d4a11';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.quadraticCurveTo(4, 8, 9.5, 2.5);
      ctx.stroke();
    }

    // Stolen floppy red Santa hat
    ctx.fillStyle = '#d9122b';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.quadraticCurveTo(0, -24, -14, -18);
    ctx.lineTo(-8, -10);
    ctx.lineTo(8, -10);
    ctx.quadraticCurveTo(2, -22, -8, -10);
    ctx.fill();

    // White fur hat brim + pom-pom
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-9.5, -12.5, 19, 3.8, 1.9);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-14.5, -17.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Draw upright warning / splash progress bar above the Grinch (not flipped)
    if (g.phase === 'peeking' || g.phase === 'sneaking') {
      ctx.save();
      if (g.repelProgress > 0.02) {
        const barW = 30;
        const barH = 4.5;
        const bx = g.x - barW / 2;
        const by = g.y - 30;
        ctx.fillStyle = 'rgba(10, 20, 32, 0.72)';
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, barH, 2.5);
        ctx.fill();

        ctx.fillStyle = '#74c0fc';
        ctx.beginPath();
        ctx.roundRect(bx, by, barW * g.repelProgress, barH, 2.5);
        ctx.fill();
      } else {
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 0.32);
        ctx.globalAlpha = pulse;
        ctx.font = '800 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        const hint = g.entrySide === 'left' ? 'SPLASH! ←' : 'SPLASH! →';
        ctx.fillStyle = 'rgba(8, 16, 28, 0.88)';
        ctx.fillText(hint, g.x + 1, g.y - 25);
        ctx.fillStyle = '#a9e34b';
        ctx.fillText(hint, g.x, g.y - 26);
      }
      ctx.restore();
    }
  }

  drawWind(ctx) {
    if (!this.challenges.wind || !this.wind || this.wind.strength < 0.05) return;
    const w = this.wind;
    const { leftWall, rightWall, topWall, floorY, playWidth, centerX } = this.layout;
    const alpha = Math.min(0.42, w.strength * 0.34);

    // 4 lightweight wind streaks in 1 batched stroke() call (zero mobile FPS hit)
    ctx.save();
    ctx.strokeStyle = `rgba(185, 232, 255, ${alpha})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const bandH = (floorY - topWall) * 0.65;
    for (let i = 0; i < 4; i++) {
      const sy = topWall + 44 + ((i + 0.5) / 4) * bandH;
      const rawX = ((i * 117 + w.streakOffset * (1 + i * 0.18)) % (playWidth + 80));
      const sx = leftWall - 40 + (rawX < 0 ? rawX + playWidth + 80 : rawX);
      const len = 34 + (i % 2) * 18;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + w.dir * len, sy + 2);
    }
    ctx.stroke();

    // Subtle directional wind badge near top of chamber
    ctx.globalAlpha = Math.min(0.92, w.strength * 0.9);
    ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = w.dir === 1 ? '🌬️ WIND →' : '← WIND 🌬️';
    const bx = Math.max(leftWall + 52, Math.min(rightWall - 52, centerX));
    const by = topWall + 16;
    ctx.fillStyle = 'rgba(8, 16, 28, 0.8)';
    ctx.fillText(label, bx + 1, by + 1);
    ctx.fillStyle = '#a5d8ff';
    ctx.fillText(label, bx, by);
    ctx.restore();
  }

  drawWaveBanner(ctx) {
    if (!this.waveBanner) return;
    const b = this.waveBanner;
    const { centerX, topWall, floorY } = this.layout;
    const cy = topWall + (floorY - topWall) * 0.34;
    const alpha = Math.min(1, b.life * 2.2);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Crisp floating banner card (0 blurs, 0 shadows)
    ctx.fillStyle = 'rgba(10, 20, 36, 0.88)';
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(centerX - 118, cy - 38, 236, 76, 16);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 22px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffd43b';
    ctx.fillText(b.title, centerX, cy - 14);

    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f1f8ff';
    ctx.fillText(b.subtitle, centerX, cy + 8);

    ctx.font = '700 11.5px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#69db7c';
    ctx.fillText(b.bonusText, centerX, cy + 25);
    ctx.restore();
  }

  drawBossAndCoals(ctx) {
    // 1. Draw Lumps of Coal (1 cached sprite blit each!)
    if (this.coalSprite && this.coals.length > 0) {
      const spr = this.coalSprite;
      for (let i = 0; i < this.coals.length; i++) {
        const c = this.coals[i];
        ctx.save();
        ctx.translate(c.x, c.y);
        if (c.angle !== 0) ctx.rotate(c.angle);
        ctx.drawImage(spr.canvas, -spr.half, -spr.half, spr.size, spr.size);
        ctx.restore();
      }
    }

    // 2. Draw Grinch & Max Boss Sleigh
    const b = this.boss;
    if (b.phase === 'idle') return;

    const pitch = Math.cos(b.flightPhase) * 0.07;
    const isFlashing = b.hitFlash > 0.15;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.spinAngle);
    ctx.scale(b.dir, 1);
    ctx.rotate(pitch);

    // Subtle villainous emerald halo (0 gradient allocations)
    ctx.fillStyle = isFlashing ? 'rgba(255, 255, 255, 0.35)' : 'rgba(148, 216, 45, 0.14)';
    ctx.beginPath();
    ctx.arc(4, -6, 56, 0, Math.PI * 2);
    ctx.fill();

    // --- Reins to Max ---
    ctx.strokeStyle = '#d9122b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, -10);
    ctx.quadraticCurveTo(32, -3, 46, -8);
    ctx.stroke();

    // --- Max the Dog (with 1 oversized strapped antler!) ---
    const run = Math.sin(this.time * 0.32);
    ctx.save();
    ctx.translate(50, -3);

    // Running puppy legs
    ctx.strokeStyle = '#8f5d32';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 3);
    ctx.lineTo(-9 - run * 4.5, 11);
    ctx.moveTo(5, 3);
    ctx.lineTo(8 + run * 4.5, 11);
    ctx.stroke();

    // Tan dog body + wagging tail
    ctx.fillStyle = '#b87d4b';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 5.2, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b87d4b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-14, -5 + run * 2.5);
    ctx.stroke();

    // Puppy head + floppy ear + dark nose
    ctx.fillStyle = '#c98e5b';
    ctx.beginPath();
    ctx.arc(10, -5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4b24';
    ctx.beginPath();
    ctx.ellipse(7, -3.5, 2.5, 4.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1d24';
    ctx.beginPath();
    ctx.arc(15, -5.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Single oversized strapped antler + bright red ribbon!
    ctx.strokeStyle = '#e0b07a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(13, -23);
    ctx.moveTo(11.5, -16);
    ctx.lineTo(17, -19.5);
    ctx.moveTo(12, -19);
    ctx.lineTo(8, -22.5);
    ctx.stroke();
    ctx.fillStyle = '#e0112b';
    ctx.fillRect(6.5, -11, 7, 2.5);
    ctx.restore();

    // --- Overflowing Stolen Green Gift Sack in back of sleigh ---
    ctx.fillStyle = isFlashing ? '#ffffff' : '#2f7a1e';
    ctx.beginPath();
    ctx.ellipse(-18, -14, 13, 12, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.lineTo(-12, -21);
    ctx.stroke();

    // --- Grinch Cackling at the Reins ---
    ctx.fillStyle = isFlashing ? '#ffffff' : '#52b738';
    ctx.beginPath();
    ctx.arc(6, -19, 7, 0, Math.PI * 2);
    ctx.fill();
    // Slanted yellow villain eyes
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.ellipse(8.5, -20.5, 2.3, 1.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // Stolen Santa hat
    ctx.fillStyle = '#d9122b';
    ctx.beginPath();
    ctx.moveTo(-1, -23);
    ctx.lineTo(12, -23);
    ctx.lineTo(3, -32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1.5, -24.5, 14, 2.8);
    ctx.beginPath();
    ctx.arc(2.5, -32.5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // --- Rickety Dark-Plum & Iron Grinch Sleigh ---
    ctx.strokeStyle = '#9aa5b4';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 8);
    ctx.lineTo(22, 8);
    ctx.quadraticCurveTo(30, 8, 31, 0);
    ctx.stroke();

    ctx.fillStyle = isFlashing ? '#fff3bf' : '#5f2568';
    ctx.beginPath();
    ctx.moveTo(-30, -11);
    ctx.lineTo(-24, 4);
    ctx.lineTo(18, 4);
    ctx.lineTo(25, -9);
    ctx.lineTo(14, -7);
    ctx.lineTo(-10, -7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#a9e34b';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();

    // 3. Crisp Boss HP Pips floating above sleigh (upright)
    if (b.phase === 'entering' || b.phase === 'patrolling') {
      ctx.save();
      const pipGap = 13;
      const startX = b.x - ((b.maxHp - 1) * pipGap) / 2;
      const pipY = b.y - 40;
      for (let i = 0; i < b.maxHp; i++) {
        const px = startX + i * pipGap;
        ctx.beginPath();
        ctx.arc(px, pipY, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = i < b.hp ? '#ff4d6d' : 'rgba(20, 30, 45, 0.72)';
        ctx.fill();
        ctx.strokeStyle = i < b.hp ? '#ffe066' : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawGift(ctx) {
    if (!this.gift) return;
    const g = this.gift;
    const spr = this.giftSprites.get(g.type);
    if (!spr) return;

    // Gentle fade-blink during its final 1.5s resting on the floor
    let alpha = 1;
    if (g.onFloor && g.floorTimerMs > 3000) {
      alpha = 0.45 + 0.55 * Math.abs(Math.sin(this.time * 0.28));
    }

    const angle = g.onFloor ? Math.sin(g.swayPhase) * 0.06 : Math.sin(g.swayPhase) * 0.16;
    const bobY = g.onFloor ? Math.sin(g.swayPhase * 1.4) * 1.5 : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(g.x, g.y + bobY);
    ctx.rotate(angle);
    ctx.drawImage(spr.canvas, -spr.half, -spr.half, spr.size, spr.size);
    ctx.restore();
  }

  drawFreeRings(ctx) {
    const { ringOuterR } = this.layout;

    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (ring.state !== 'free') continue;
      const spr = this.ringSprites.get(ring.color);
      if (!spr) continue;

      ctx.save();
      ctx.translate(ring.x, ring.y);
      ctx.rotate(ring.angle);
      ctx.scale(1, ring.tilt3D);
      ctx.drawImage(spr.full, -spr.half, -spr.half, spr.size, spr.size);

      // Twinkling star glint on Golden Rings
      if (ring.isGolden) {
        const glintAngle = this.time * 0.05 + ring.id * 2;
        const gx = Math.cos(glintAngle) * ringOuterR;
        const gy = Math.sin(glintAngle) * ringOuterR;
        ctx.scale(1, 1 / ring.tilt3D);
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(this.time * 0.16);
        this.drawTinyStar(ctx, gx, gy * ring.tilt3D, 4.4, '#ffffff');
      }

      ctx.restore();
    }
  }

  drawBubbles(ctx) {
    if (this.bubbles.length === 0 || !this.bubbleSprite) return;
    ctx.save();
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      const d = b.radius * 2.4;
      ctx.globalAlpha = Math.max(0, Math.min(0.75, b.life * 0.7));
      ctx.drawImage(this.bubbleSprite, b.x - d * 0.5, b.y - d * 0.5, d, d);
    }
    ctx.restore();
  }

  drawSparkles(ctx) {
    if (this.sparkles.length === 0) return;
    ctx.save();
    for (let i = 0; i < this.sparkles.length; i++) {
      const s = this.sparkles[i];
      const d = s.size * 1.8;
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size * 0.9, s.y - s.size * 0.9, d, d);
    }
    ctx.restore();
  }

  drawPopups(ctx) {
    if (this.popups.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.popups.length; i++) {
      const p = this.popups[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.35));
      ctx.font = `800 ${p.size}px system-ui, -apple-system, sans-serif`;
      // Fast 1px drop shadow instead of expensive vector strokeText on mobile
      ctx.fillStyle = 'rgba(6, 12, 22, 0.85)';
      ctx.fillText(p.text, p.x + 1, p.y + 1.5);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  drawSnowflakes(ctx) {
    const flakes = this.snowflakes;
    const len = flakes.length;
    const styles = this.theme?.flakeStyles || SNOW_BUCKET_STYLES;
    if (this.isMobile) {
      // Ultra-fast hardware quad blits on mobile (0 arc tessellation, 4 fillStyle changes total!)
      for (let bucket = 0; bucket < 4; bucket++) {
        ctx.fillStyle = styles[bucket];
        for (let i = 0; i < len; i++) {
          const f = flakes[i];
          if (f.opacityBucket !== bucket) continue;
          const d = f.size * 1.8;
          ctx.fillRect(f.x - f.size, f.y - f.size, d, d);
        }
      }
      return;
    }

    for (let bucket = 0; bucket < 4; bucket++) {
      ctx.beginPath();
      let hasAny = false;
      for (let i = 0; i < len; i++) {
        const f = flakes[i];
        if (f.opacityBucket !== bucket) continue;
        ctx.moveTo(f.x + f.size, f.y);
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        hasAny = true;
      }
      if (hasAny) {
        ctx.fillStyle = styles[bucket];
        ctx.fill();
      }
    }
  }
}
