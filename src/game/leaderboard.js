// Lightweight Firebase Realtime Database REST client for the Global Leaderboard
// Zero external SDK dependencies (keeps mobile bundle tiny & fast)

const LOCAL_SCORES_KEY = 'snowglobe_local_leaderboard_v1';
const PLAYER_NAME_KEY = 'snowglobe_player_name';

function getDatabaseUrl() {
  const raw = (import.meta.env.VITE_FIREBASE_DATABASE_URL || '').trim();
  return raw.replace(/\/+$/, '');
}

export function isFirebaseConfigured() {
  return Boolean(getDatabaseUrl());
}

export function readSavedPlayerName() {
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name) {
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Ignore storage errors
  }
}

function readLocalScores() {
  try {
    const raw = window.localStorage.getItem(LOCAL_SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalScores(entries) {
  try {
    window.localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(entries.slice(0, 25)));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchLeaderboard(limit = 15) {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    const local = readLocalScores()
      .sort((a, b) => b.score - a.score || b.wave - a.wave)
      .slice(0, limit);
    return { entries: local, isGlobal: false, error: null };
  }

  const url = `${dbUrl}/leaderboard.json?orderBy=${encodeURIComponent(
    '"score"'
  )}&limitToLast=${limit}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(
        res.status === 401 || res.status === 403
          ? 'Firebase rules blocked read access.'
          : `Firebase error (${res.status})`
      );
    }

    const data = await res.json();
    if (!data || typeof data !== 'object') {
      return { entries: [], isGlobal: true, error: null };
    }

    const entries = Object.entries(data)
      .filter(([, val]) => val && typeof val === 'object')
      .map(([id, val]) => ({
        id,
        name: String(val.name || 'Player'),
        score: Number(val.score) || 0,
        wave: Number(val.wave) || 1,
        rings: Number(val.rings) || 0,
        createdAt: String(val.createdAt || ''),
      }))
      .sort((a, b) => b.score - a.score || b.wave - a.wave)
      .slice(0, limit);

    return { entries, isGlobal: true, error: null };
  } catch (err) {
    return {
      entries: readLocalScores().slice(0, limit),
      isGlobal: true,
      error: err instanceof Error ? err.message : 'Failed to load leaderboard',
    };
  }
}

export async function submitLeaderboardScore({ name, score, wave, rings = 0 }) {
  const cleanName = String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 16);

  if (!cleanName) {
    return { ok: false, error: 'Please enter a name.' };
  }

  const cleanScore = Math.max(0, Math.round(Number(score) || 0));
  const cleanWave = Math.max(1, Math.round(Number(wave) || 1));
  const cleanRings = Math.max(0, Math.round(Number(rings) || 0));
  const createdAt = new Date().toISOString();

  savePlayerName(cleanName);

  const payload = {
    name: cleanName,
    score: cleanScore,
    wave: cleanWave,
    rings: cleanRings,
    createdAt,
  };

  const localEntry = { id: `local_${Date.now()}`, ...payload };
  const updatedLocal = [...readLocalScores(), localEntry]
    .sort((a, b) => b.score - a.score || b.wave - a.wave)
    .slice(0, 25);
  writeLocalScores(updatedLocal);

  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    return { ok: true, isGlobal: false, entry: localEntry, error: null };
  }

  try {
    const res = await fetch(`${dbUrl}/leaderboard.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(
        res.status === 401 || res.status === 403
          ? 'Firebase rules rejected this score.'
          : `Could not save score (${res.status}).`
      );
    }

    const result = await res.json();
    const savedEntry = { id: result?.name || localEntry.id, ...payload };
    return { ok: true, isGlobal: true, entry: savedEntry, error: null };
  } catch (err) {
    return {
      ok: false,
      isGlobal: true,
      entry: localEntry,
      error: err instanceof Error ? err.message : 'Network error saving score.',
    };
  }
}
