import { DiagnosisResult } from './scoring';
import { getTodayDateKey } from '../data/questions';

export type PlayMode = 'standard' | 'hard' | 'daily' | 'survival' | 'top30';
export type ThemeMode = 'light' | 'dark';

export const DAILY_FREE_PULL_LIMIT = 3;

export interface ModeRecord {
  bestPurity: number;
  bestGrade: string;
  plays: number;
  lastPlayedAt: string;
}

export type MasteryBook = Partial<Record<PlayMode, ModeRecord>>;

export interface CollectionState {
  ownedIds: string[];
  cardCounts: Record<string, number>;
  zPoints: number;
  xp: number;
  totalPulls: number;
  equippedCardId: string | null;
  dailyFreeDate: string;
  dailyFreeUsed: number;
  lastLoginDate: string;
  loginStreak: number;
  dailyQuizCompletedDate: string;
  bestSurvivalStreak: number;
}

const KEY_NICKNAME = 'genz2026_nickname';
const KEY_MUTED = 'genz2026_sound_muted';
const KEY_RELAXED = 'genz2026_relaxed_mode';
const KEY_THEME = 'genz2026_theme_mode';
const KEY_MASTERY = 'genz2026_mastery_v2';
const KEY_COLLECTION = 'genz2026_collection_v2';
const KEY_LAST_RESULT = 'genz2026_last_result_v2';
const KEY_REVEAL_SEEN = 'genz2026_reveal_seen';

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / private mode
  }
}

export function loadNickname(): string {
  return safeLocalGet(KEY_NICKNAME) ?? '';
}

export function saveNickname(name: string): void {
  safeLocalSet(KEY_NICKNAME, name.slice(0, 14));
}

export function hasSoundPreferenceSaved(): boolean {
  return safeLocalGet(KEY_MUTED) !== null;
}

export function loadSoundMuted(): boolean {
  const raw = safeLocalGet(KEY_MUTED);
  if (raw === null) return true;
  return raw === '1';
}

export function saveSoundMuted(muted: boolean): void {
  safeLocalSet(KEY_MUTED, muted ? '1' : '0');
}

export function loadRelaxedMode(): boolean {
  return safeLocalGet(KEY_RELAXED) === '1';
}

export function saveRelaxedMode(relaxed: boolean): void {
  safeLocalSet(KEY_RELAXED, relaxed ? '1' : '0');
}

export function loadThemeMode(): ThemeMode {
  return safeLocalGet(KEY_THEME) === 'dark' ? 'dark' : 'light';
}

export function saveThemeMode(theme: ThemeMode): void {
  safeLocalSet(KEY_THEME, theme);
}

export function hasSeenRevealOnce(): boolean {
  return safeLocalGet(KEY_REVEAL_SEEN) === '1';
}

export function markRevealSeen(): void {
  safeLocalSet(KEY_REVEAL_SEEN, '1');
}

export function loadMasteryBook(): MasteryBook {
  const raw = safeLocalGet(KEY_MASTERY) ?? safeLocalGet('genz2026_mastery_v1');
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function recordModeClear(result: DiagnosisResult): MasteryBook {
  const book = loadMasteryBook();
  const prev = book[result.mode];
  const next: MasteryBook = {
    ...book,
    [result.mode]: {
      bestPurity: Math.max(prev?.bestPurity ?? -1, result.purity),
      bestGrade:
        (prev?.bestPurity ?? -1) > result.purity && prev?.bestGrade
          ? prev.bestGrade
          : result.grade,
      plays: (prev?.plays ?? 0) + 1,
      lastPlayedAt: new Date().toISOString(),
    },
  };
  safeLocalSet(KEY_MASTERY, JSON.stringify(next));
  return next;
}

export function isAllModesMastered(book: MasteryBook): boolean {
  return Boolean(book.standard && book.hard && book.top30);
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadCollection(): { state: CollectionState; loginBonusAwarded: number } {
  const today = getTodayDateKey();
  const yesterday = getYesterdayKey();
  const raw = safeLocalGet(KEY_COLLECTION) ?? safeLocalGet('genz2026_collection_v1');

  let base: CollectionState = {
    ownedIds: [],
    cardCounts: {},
    zPoints: 60, // Enough for 1 multi-pull right after clearing a quiz!
    xp: 0,
    totalPulls: 0,
    equippedCardId: null,
    dailyFreeDate: today,
    dailyFreeUsed: 0,
    lastLoginDate: '',
    loginStreak: 0,
    dailyQuizCompletedDate: '',
    bestSurvivalStreak: 0,
  };

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      const ownedIds: string[] = Array.isArray(parsed?.ownedIds) ? parsed.ownedIds : [];
      const cardCounts: Record<string, number> =
        parsed?.cardCounts && typeof parsed.cardCounts === 'object'
          ? parsed.cardCounts
          : ownedIds.reduce<Record<string, number>>((acc, id) => {
              acc[id] = 1;
              return acc;
            }, {});

      base = {
        ownedIds,
        cardCounts,
        zPoints: typeof parsed?.zPoints === 'number' ? parsed.zPoints : 60,
        xp: typeof parsed?.xp === 'number' ? parsed.xp : 0,
        totalPulls: typeof parsed?.totalPulls === 'number' ? parsed.totalPulls : 0,
        equippedCardId: typeof parsed?.equippedCardId === 'string' ? parsed.equippedCardId : null,
        dailyFreeDate: typeof parsed?.dailyFreeDate === 'string' ? parsed.dailyFreeDate : today,
        dailyFreeUsed: typeof parsed?.dailyFreeUsed === 'number' ? parsed.dailyFreeUsed : 0,
        lastLoginDate: typeof parsed?.lastLoginDate === 'string' ? parsed.lastLoginDate : '',
        loginStreak: typeof parsed?.loginStreak === 'number' ? parsed.loginStreak : 0,
        dailyQuizCompletedDate:
          typeof parsed?.dailyQuizCompletedDate === 'string' ? parsed.dailyQuizCompletedDate : '',
        bestSurvivalStreak:
          typeof parsed?.bestSurvivalStreak === 'number' ? parsed.bestSurvivalStreak : 0,
      };
    } catch {
      // Keep default base
    }
  }

  // Reset daily free counter on new day
  if (base.dailyFreeDate !== today) {
    base.dailyFreeDate = today;
    base.dailyFreeUsed = 0;
  }

  // Daily Login Bonus (+30 Z-PT & +40 XP once per day, streak tracking!)
  let loginBonusAwarded = 0;
  if (base.lastLoginDate !== today) {
    base.loginStreak = base.lastLoginDate === yesterday ? base.loginStreak + 1 : 1;
    base.lastLoginDate = today;
    if (raw) {
      // Award login bonus on returning days (first visit already starts with 60 PT)
      loginBonusAwarded = 30;
      base.zPoints += loginBonusAwarded;
      base.xp += 40;
    }
    saveCollection(base);
  }

  return { state: base, loginBonusAwarded };
}

export function saveCollection(state: CollectionState): void {
  safeLocalSet(KEY_COLLECTION, JSON.stringify(state));
}

export function getRemainingFreePulls(state: CollectionState): number {
  const today = getTodayDateKey();
  const used = state.dailyFreeDate === today ? state.dailyFreeUsed : 0;
  return Math.max(0, DAILY_FREE_PULL_LIMIT - used);
}

export function saveLastResult(result: DiagnosisResult): void {
  try {
    window.sessionStorage.setItem(KEY_LAST_RESULT, JSON.stringify(result));
    window.localStorage.setItem(KEY_LAST_RESULT, JSON.stringify(result));
  } catch {
    // Ignore
  }
}

export function loadLastResult(): DiagnosisResult | null {
  try {
    const raw =
      window.sessionStorage.getItem(KEY_LAST_RESULT) ??
      window.localStorage.getItem(KEY_LAST_RESULT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DiagnosisResult;
    if (
      !parsed ||
      !parsed.archetype ||
      !parsed.archetype.code ||
      typeof parsed.passed !== 'boolean' ||
      typeof parsed.trendEraLabel !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function seenKey(mode: 'standard' | 'hard'): string {
  return `genz2026_seen_q_${mode}_v1`;
}

export function loadSeenQuestionIds(mode: 'standard' | 'hard'): Set<string> {
  const raw = safeLocalGet(seenKey(mode));
  if (!raw) return new Set();
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function recordSeenQuestionIds(
  mode: 'standard' | 'hard',
  ids: string[],
  poolSize: number
): Set<string> {
  const current = loadSeenQuestionIds(mode);
  ids.forEach((id) => current.add(id));
  // Reset cleanly once the player has seen virtually the entire pool so the next round stays fresh
  if (current.size >= poolSize) {
    const fresh = new Set(ids);
    safeLocalSet(seenKey(mode), JSON.stringify(Array.from(fresh)));
    return fresh;
  }
  safeLocalSet(seenKey(mode), JSON.stringify(Array.from(current)));
  return current;
}
