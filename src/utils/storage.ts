import { DiagnosisResult } from './scoring';
import { getTodayDateKey } from '../data/questions';

export type PlayMode = 'standard' | 'hard' | 'daily' | 'survival' | 'news';
export type ThemeMode = 'light' | 'dark';
export type AvatarStyleMode = 'auto' | 'cute' | 'cool';

export const DAILY_FREE_PULL_LIMIT = 3;
export const DAILY_SURVIVAL_PT_CAP = 200;
export const GACHA_PITY_LIMIT = 20;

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
  totalPulls: number;
  pityCounter: number;
  equippedCardId: string | null;
  unlockedThemes: string[];
  equippedThemeId: string;
  unlockedStamps: string[];
  equippedStampId: string;
  dailyFreeDate: string;
  dailyFreeUsed: number;
  lastLoginDate: string;
  loginStreak: number;
  dailyQuizCompletedDate: string;
  dailyQuizCompletedDates: string[];
  maxDailyQuizDate: string;
  survivalEarnedDate: string;
  survivalEarnedToday: number;
  bestSurvivalStreak: number;
}

const KEY_NICKNAME = 'genz2026_nickname';
const KEY_MUTED = 'genz2026_sound_muted';
const KEY_RELAXED = 'genz2026_relaxed_mode';
const KEY_THEME = 'genz2026_theme_mode';
const KEY_AVATAR_STYLE = 'genz2026_avatar_style';
export const KEY_MASTERY = 'genz2026_mastery_v2';
export const KEY_COLLECTION = 'genz2026_collection_v2';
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

export function loadAvatarStyle(): AvatarStyleMode {
  const raw = safeLocalGet(KEY_AVATAR_STYLE);
  if (raw === 'cute' || raw === 'cool') return raw;
  return 'auto';
}

export function saveAvatarStyle(style: AvatarStyleMode): void {
  safeLocalSet(KEY_AVATAR_STYLE, style);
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
  return Boolean(book.standard && book.hard && book.survival);
}

function getYesterdayKey(): string {
  const jstYesterdayMs = Date.now() + 9 * 60 * 60 * 1000 - 86400000;
  const d = new Date(jstYesterdayMs);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function isDailyQuizDoneForDate(
  state: CollectionState,
  dateKey = getTodayDateKey()
): boolean {
  if (state.dailyQuizCompletedDate === dateKey) return true;
  if (state.dailyQuizCompletedDates?.includes(dateKey)) return true;
  // Clock-rollback guard: if user already cleared a newer date, turning clock backward cannot farm rewards!
  if (state.maxDailyQuizDate && dateKey <= state.maxDailyQuizDate) return true;
  return false;
}

export function getRemainingSurvivalPtsToday(
  state: CollectionState,
  dateKey = getTodayDateKey()
): number {
  const used = state.survivalEarnedDate === dateKey ? state.survivalEarnedToday : 0;
  return Math.max(0, DAILY_SURVIVAL_PT_CAP - used);
}

function parseCollectionRaw(raw: string | null, today: string): CollectionState {
  const base: CollectionState = {
    ownedIds: [],
    cardCounts: {},
    zPoints: 60,
    totalPulls: 0,
    pityCounter: 0,
    equippedCardId: null,
    unlockedThemes: ['classic'],
    equippedThemeId: 'classic',
    unlockedStamps: ['default'],
    equippedStampId: 'default',
    dailyFreeDate: today,
    dailyFreeUsed: 0,
    lastLoginDate: '',
    loginStreak: 0,
    dailyQuizCompletedDate: '',
    dailyQuizCompletedDates: [],
    maxDailyQuizDate: '',
    survivalEarnedDate: today,
    survivalEarnedToday: 0,
    bestSurvivalStreak: 0,
  };
  if (!raw) return base;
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

    const parsedThemes: string[] = Array.isArray(parsed?.unlockedThemes)
      ? parsed.unlockedThemes.filter((x: unknown): x is string => typeof x === 'string')
      : ['classic'];
    if (!parsedThemes.includes('classic')) parsedThemes.unshift('classic');

    const parsedStamps: string[] = Array.isArray(parsed?.unlockedStamps)
      ? parsed.unlockedStamps.filter((x: unknown): x is string => typeof x === 'string')
      : ['default'];
    if (!parsedStamps.includes('default')) parsedStamps.unshift('default');

    const completedDate =
      typeof parsed?.dailyQuizCompletedDate === 'string' ? parsed.dailyQuizCompletedDate : '';
    const parsedDates: string[] = Array.isArray(parsed?.dailyQuizCompletedDates)
      ? parsed.dailyQuizCompletedDates.filter((x: unknown): x is string => typeof x === 'string')
      : completedDate
        ? [completedDate]
        : [];
    if (completedDate && !parsedDates.includes(completedDate)) {
      parsedDates.push(completedDate);
    }
    const maxDaily =
      typeof parsed?.maxDailyQuizDate === 'string' && parsed.maxDailyQuizDate
        ? parsed.maxDailyQuizDate
        : parsedDates.reduce((max, cur) => (cur > max ? cur : max), '');

    return {
      ownedIds,
      cardCounts,
      zPoints: typeof parsed?.zPoints === 'number' && Number.isFinite(parsed.zPoints) ? Math.max(0, parsed.zPoints) : 60,
      totalPulls: typeof parsed?.totalPulls === 'number' ? Math.max(0, parsed.totalPulls) : 0,
      pityCounter: typeof parsed?.pityCounter === 'number' ? Math.max(0, parsed.pityCounter) : 0,
      equippedCardId: typeof parsed?.equippedCardId === 'string' ? parsed.equippedCardId : null,
      unlockedThemes: parsedThemes,
      equippedThemeId: typeof parsed?.equippedThemeId === 'string' ? parsed.equippedThemeId : 'classic',
      unlockedStamps: parsedStamps,
      equippedStampId: typeof parsed?.equippedStampId === 'string' ? parsed.equippedStampId : 'default',
      dailyFreeDate: typeof parsed?.dailyFreeDate === 'string' ? parsed.dailyFreeDate : today,
      dailyFreeUsed: typeof parsed?.dailyFreeUsed === 'number' ? Math.max(0, parsed.dailyFreeUsed) : 0,
      lastLoginDate: typeof parsed?.lastLoginDate === 'string' ? parsed.lastLoginDate : '',
      loginStreak: typeof parsed?.loginStreak === 'number' ? Math.max(0, parsed.loginStreak) : 0,
      dailyQuizCompletedDate: completedDate,
      dailyQuizCompletedDates: parsedDates.slice(-60),
      maxDailyQuizDate: maxDaily,
      survivalEarnedDate: typeof parsed?.survivalEarnedDate === 'string' ? parsed.survivalEarnedDate : today,
      survivalEarnedToday: typeof parsed?.survivalEarnedToday === 'number' ? Math.max(0, parsed.survivalEarnedToday) : 0,
      bestSurvivalStreak: typeof parsed?.bestSurvivalStreak === 'number' ? Math.max(0, parsed.bestSurvivalStreak) : 0,
    };
  } catch {
    return base;
  }
}

export function readLatestCollection(): CollectionState {
  const today = getTodayDateKey();
  const raw = safeLocalGet(KEY_COLLECTION) ?? safeLocalGet('genz2026_collection_v1');
  const parsed = parseCollectionRaw(raw, today);
  if (parsed.dailyFreeDate !== today) {
    parsed.dailyFreeDate = today;
    parsed.dailyFreeUsed = 0;
  }
  if (parsed.survivalEarnedDate !== today) {
    parsed.survivalEarnedDate = today;
    parsed.survivalEarnedToday = 0;
  }
  return parsed;
}

export function loadCollection(): { state: CollectionState; loginBonusAwarded: number } {
  const today = getTodayDateKey();
  const yesterday = getYesterdayKey();
  const raw = safeLocalGet(KEY_COLLECTION) ?? safeLocalGet('genz2026_collection_v1');
  const base = parseCollectionRaw(raw, today);

  if (base.dailyFreeDate !== today) {
    base.dailyFreeDate = today;
    base.dailyFreeUsed = 0;
  }
  if (base.survivalEarnedDate !== today) {
    base.survivalEarnedDate = today;
    base.survivalEarnedToday = 0;
  }

  // Daily Login Bonus (+30 Z-PT once per day, clock-rollback resistant!)
  let loginBonusAwarded = 0;
  if (base.lastLoginDate !== today && (!base.lastLoginDate || today > base.lastLoginDate)) {
    base.loginStreak = base.lastLoginDate === yesterday ? base.loginStreak + 1 : 1;
    base.lastLoginDate = today;
    if (raw) {
      loginBonusAwarded = 30;
      base.zPoints += loginBonusAwarded;
    }
    saveCollection(base);
  }

  return { state: base, loginBonusAwarded };
}

export function saveCollection(state: CollectionState): void {
  safeLocalSet(KEY_COLLECTION, JSON.stringify(state));
}

/**
 * 複数タブ同時操作での巻き戻り防止：保存直前に必ず最新のlocalStorageを読み直してから差分適用する
 */
export function mutateCollection(
  updater: (latest: CollectionState) => CollectionState
): CollectionState {
  const latest = readLatestCollection();
  const next = updater(latest);
  saveCollection(next);
  return next;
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

const KEY_QUESTION_HISTORY = 'genz2026_q_history_v2';
const KEY_RESULT_HISTORY = 'genz2026_result_history_v1';
const KEY_CUSTOM_AVATAR = 'genz2026_custom_avatar_v1';
const KEY_DISCOVERED_TYPES = 'genz2026_discovered_types_v1';

export function loadDiscoveredArchetypes(history?: ResultHistoryEntry[]): string[] {
  const set = new Set<string>();
  const raw = safeLocalGet(KEY_DISCOVERED_TYPES);
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        arr.forEach((id) => {
          if (typeof id === 'string') set.add(id);
        });
      }
    } catch {
      // Ignore parse errors
    }
  }
  const sourceHistory = history ?? loadResultHistory();
  sourceHistory.forEach((entry) => {
    if (entry.result?.archetype?.id) set.add(entry.result.archetype.id);
  });
  return Array.from(set);
}

export function recordDiscoveredArchetype(
  archetypeId: string,
  existingHistory?: ResultHistoryEntry[]
): { ids: string[]; isNew: boolean } {
  const prev = loadDiscoveredArchetypes(existingHistory);
  const isNew = !prev.includes(archetypeId);
  const next = isNew ? [...prev, archetypeId] : prev;
  safeLocalSet(KEY_DISCOVERED_TYPES, JSON.stringify(next));
  return { ids: next, isNew };
}

export interface ResultHistoryEntry {
  id: string;
  playedAt: string;
  result: DiagnosisResult;
}

export function loadResultHistory(): ResultHistoryEntry[] {
  const raw = safeLocalGet(KEY_RESULT_HISTORY);
  if (!raw) {
    const legacy = loadLastResult();
    if (legacy) {
      return [
        {
          id: 'legacy-latest',
          playedAt: new Date().toISOString(),
          result: legacy,
        },
      ];
    }
    return [];
  }
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (entry): entry is ResultHistoryEntry =>
        Boolean(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.playedAt === 'string' &&
        Boolean(entry.result) &&
        typeof entry.result.purity === 'number' &&
        Boolean(entry.result.archetype?.code)
    );
  } catch {
    return [];
  }
}

export function appendResultHistory(
  result: DiagnosisResult,
  maxEntries = 20
): { entries: ResultHistoryEntry[]; entryId: string } {
  // Read strictly from KEY_RESULT_HISTORY without migrating KEY_LAST_RESULT to avoid duplicating the brand-new result
  const raw = safeLocalGet(KEY_RESULT_HISTORY);
  let existing: ResultHistoryEntry[] = [];
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) existing = arr;
    } catch {
      existing = [];
    }
  }
  const entryId = `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const entry: ResultHistoryEntry = {
    id: entryId,
    playedAt: new Date().toISOString(),
    result,
  };
  const next = [entry, ...existing].slice(0, maxEntries);
  safeLocalSet(KEY_RESULT_HISTORY, JSON.stringify(next));
  return { entries: next, entryId };
}

export function updateResultHistoryNickname(
  entryId: string | null,
  nickname: string
): ResultHistoryEntry[] {
  const existing = loadResultHistory();
  if (existing.length === 0) return existing;
  const targetId = entryId ?? existing[0].id;
  const next = existing.map((e) =>
    e.id === targetId ? { ...e, result: { ...e.result, nickname } } : e
  );
  safeLocalSet(KEY_RESULT_HISTORY, JSON.stringify(next));
  return next;
}

export function updateResultHistoryEntry(
  entryId: string | null,
  nextResult: DiagnosisResult
): ResultHistoryEntry[] {
  const existing = loadResultHistory();
  if (existing.length === 0) return existing;
  const targetId = entryId ?? existing[0].id;
  const next = existing.map((e) =>
    e.id === targetId ? { ...e, result: nextResult } : e
  );
  safeLocalSet(KEY_RESULT_HISTORY, JSON.stringify(next));
  return next;
}

export function loadCustomAvatar(): string | null {
  const raw = safeLocalGet(KEY_CUSTOM_AVATAR);
  return raw && raw.startsWith('data:image/') ? raw : null;
}

export function saveCustomAvatar(dataUrl: string | null): void {
  if (!dataUrl) {
    try {
      window.localStorage.removeItem(KEY_CUSTOM_AVATAR);
    } catch {
      // Ignore
    }
    return;
  }
  safeLocalSet(KEY_CUSTOM_AVATAR, dataUrl);
}

/**
 * 全モード横断の出題履歴（古い順 → 新しい順の配列）を保存・読み込み
 * - どのモードで解いた問題も記録し、連続プレイや別モード切替での問題被りを最小化
 */
export function loadQuestionHistory(): string[] {
  const raw = safeLocalGet(KEY_QUESTION_HISTORY);
  if (raw) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return arr.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Fallback below
    }
  }
  // Migrate legacy per-mode seen keys if present
  const migrated: string[] = [];
  for (const legacyKey of ['genz2026_seen_q_standard_v1', 'genz2026_seen_q_hard_v1']) {
    const legacyRaw = safeLocalGet(legacyKey);
    if (!legacyRaw) continue;
    try {
      const arr = JSON.parse(legacyRaw);
      if (Array.isArray(arr)) {
        arr.forEach((id) => {
          if (typeof id === 'string' && !migrated.includes(id)) migrated.push(id);
        });
      }
    } catch {
      // Ignore
    }
  }
  return migrated;
}

export function recordQuestionHistory(ids: string[], maxEntries = 240): string[] {
  const existing = loadQuestionHistory();
  const newlySet = new Set(ids);
  // Keep older items first, move newly seen IDs to the tail (most-recently-seen)
  const kept = existing.filter((id) => !newlySet.has(id));
  const merged = [...kept, ...ids].slice(-maxEntries);
  safeLocalSet(KEY_QUESTION_HISTORY, JSON.stringify(merged));
  return merged;
}

export function loadSeenQuestionIds(mode: 'standard' | 'hard'): Set<string> {
  void mode;
  return new Set(loadQuestionHistory());
}
