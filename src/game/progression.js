// Milestones (Trophies) & Unlockable Pre-Baked Snowglobe Themes

const MILESTONES_STORAGE_KEY = 'snowglobe_milestones_v1';
const THEME_STORAGE_KEY = 'snowglobe_theme_v1';

export const MILESTONES = [
  {
    id: 'first_wave',
    icon: '❄️',
    title: 'Warm-Up',
    desc: 'Clear Wave 1 or stack all 8 rings',
    check: (s) => s.wavesCleared >= 1 || s.won,
  },
  {
    id: 'golden_ring',
    icon: '🎩',
    title: 'Golden Touch',
    desc: 'Land a Golden Ring on the 3rd Pole',
    check: (s) => s.goldenRingsHooked >= 1,
  },
  {
    id: 'sleigh_sniper',
    icon: '🎅',
    title: 'Sleigh Sniper',
    desc: "Land a ring on Santa's Sleigh",
    check: (s) => s.santaCatches >= 1,
  },
  {
    id: 'double_santa',
    icon: '🌟',
    title: 'Double Delivery',
    desc: 'Land 2 rings on the same Santa fly-by',
    check: (s) => s.doubleSantaAchieved,
  },
  {
    id: 'grinch_buster',
    icon: '😈',
    title: 'Grinch Buster',
    desc: 'Foil 3 sneaky Grinches in one run',
    check: (s) => s.grinchesFoiled >= 3,
  },
  {
    id: 'gift_hunter',
    icon: '🎁',
    title: 'Gift Hunter',
    desc: 'Unwrap 3 Gift Power-Ups in one run',
    check: (s) => s.giftsCollected >= 3,
  },
  {
    id: 'combo_master',
    icon: '⚡',
    title: 'Combo Master',
    desc: 'Hit a 4× Combo streak',
    check: (s) => s.bestCombo >= 4,
  },
  {
    id: 'coal_crusher',
    icon: '🪨',
    title: 'Coal Crusher',
    desc: 'Shatter 3 Lumps of Coal in one run',
    check: (s) => s.coalsCleared >= 3,
  },
  {
    id: 'boss_slayer',
    icon: '👑',
    title: 'Boss Slayer',
    desc: 'Defeat the Grinch & Max Boss Sleigh',
    check: (s) => s.bossesDefeated >= 1,
  },
  {
    id: 'blizzard_legend',
    icon: '🏆',
    title: 'Blizzard Legend',
    desc: 'Reach Wave 6 or score 5,000+ pts',
    check: (s) => s.wave >= 6 || s.score >= 5000,
  },
];

export const SNOWGLOBE_THEMES = [
  {
    id: 'midnight',
    name: 'Midnight Blizzard',
    icon: '🌌',
    requiredMilestones: 0,
    previewGradient: 'linear-gradient(135deg, #1d3047, #070b12)',
    skyStops: ['#1d3047', '#0d1624', '#070b12'],
    snowTop: 'rgba(225, 240, 255, 0.22)',
    snowMid: 'rgba(185, 212, 240, 0.14)',
    snowBot: 'rgba(12, 20, 34, 0.85)',
    snowRim: 'rgba(235, 246, 255, 0.32)',
    flakeStyles: [
      'rgba(235, 245, 255, 0.42)',
      'rgba(235, 245, 255, 0.62)',
      'rgba(235, 245, 255, 0.80)',
      'rgba(235, 245, 255, 0.96)',
    ],
    accent: 'none',
  },
  {
    id: 'aurora',
    name: 'Aurora Borealis',
    icon: '🌠',
    requiredMilestones: 2,
    previewGradient: 'linear-gradient(135deg, #114b46, #261b4d, #060e1a)',
    skyStops: ['#123845', '#131836', '#060a14'],
    snowTop: 'rgba(178, 255, 232, 0.24)',
    snowMid: 'rgba(130, 210, 225, 0.14)',
    snowBot: 'rgba(8, 20, 32, 0.88)',
    snowRim: 'rgba(165, 255, 228, 0.4)',
    flakeStyles: [
      'rgba(205, 255, 242, 0.42)',
      'rgba(205, 255, 242, 0.62)',
      'rgba(220, 255, 248, 0.80)',
      'rgba(238, 255, 252, 0.96)',
    ],
    accent: 'aurora',
  },
  {
    id: 'hearth',
    name: 'Cozy Fireplace',
    icon: '🔥',
    requiredMilestones: 4,
    previewGradient: 'linear-gradient(135deg, #5e2a18, #2b120b, #120706)',
    skyStops: ['#4d2415', '#24100b', '#120706'],
    snowTop: 'rgba(255, 222, 185, 0.24)',
    snowMid: 'rgba(220, 165, 130, 0.15)',
    snowBot: 'rgba(26, 12, 10, 0.88)',
    snowRim: 'rgba(255, 210, 150, 0.38)',
    flakeStyles: [
      'rgba(255, 218, 158, 0.44)',
      'rgba(255, 226, 175, 0.64)',
      'rgba(255, 236, 202, 0.82)',
      'rgba(255, 248, 228, 0.96)',
    ],
    accent: 'embers',
  },
  {
    id: 'candyland',
    name: 'Candyland Twilight',
    icon: '🍬',
    requiredMilestones: 6,
    previewGradient: 'linear-gradient(135deg, #59235c, #271036, #11071a)',
    skyStops: ['#4c2054', '#231033', '#10071a'],
    snowTop: 'rgba(255, 212, 238, 0.25)',
    snowMid: 'rgba(220, 170, 222, 0.15)',
    snowBot: 'rgba(22, 10, 32, 0.88)',
    snowRim: 'rgba(255, 198, 230, 0.42)',
    flakeStyles: [
      'rgba(255, 225, 245, 0.44)',
      'rgba(255, 232, 248, 0.64)',
      'rgba(255, 240, 250, 0.82)',
      'rgba(255, 250, 255, 0.96)',
    ],
    accent: 'stars',
  },
  {
    id: 'palace',
    name: 'Royal Frost Palace',
    icon: '💎',
    requiredMilestones: 8,
    previewGradient: 'linear-gradient(135deg, #1b4d78, #0e2544, #050f1e)',
    skyStops: ['#1b4b75', '#0e2442', '#050e1c'],
    snowTop: 'rgba(220, 245, 255, 0.28)',
    snowMid: 'rgba(175, 220, 255, 0.16)',
    snowBot: 'rgba(8, 20, 38, 0.88)',
    snowRim: 'rgba(255, 230, 150, 0.46)',
    flakeStyles: [
      'rgba(255, 244, 204, 0.44)',
      'rgba(220, 244, 255, 0.64)',
      'rgba(235, 248, 255, 0.84)',
      'rgba(255, 252, 235, 0.98)',
    ],
    accent: 'palace',
  },
];

export function getThemeById(id) {
  return SNOWGLOBE_THEMES.find((t) => t.id === id) || SNOWGLOBE_THEMES[0];
}

export function readUnlockedMilestones() {
  try {
    const raw = window.localStorage.getItem(MILESTONES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUnlockedMilestones(ids) {
  try {
    window.localStorage.setItem(MILESTONES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

export function readSelectedTheme() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) || 'midnight';
  } catch {
    return 'midnight';
  }
}

export function saveSelectedTheme(themeId) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {
    // Ignore storage errors
  }
}

export function findNewlyUnlockedMilestones(snapshot, alreadyUnlockedIds) {
  const unlockedSet = new Set(alreadyUnlockedIds);
  const newlyUnlocked = [];
  for (const m of MILESTONES) {
    if (!unlockedSet.has(m.id) && m.check(snapshot)) {
      newlyUnlocked.push(m);
    }
  }
  return newlyUnlocked;
}
