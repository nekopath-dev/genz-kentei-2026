import { DiagnosisResult } from './scoring';

export type PlayMode = 'standard' | 'hard' | 'top30';

export interface ModeRecord {
  bestPurity: number;
  bestGrade: string;
  plays: number;
  lastPlayedAt: string;
}

export type MasteryBook = Partial<Record<PlayMode, ModeRecord>>;

export interface CollectionState {
  ownedIds: string[];
  zPoints: number;
  totalPulls: number;
  equippedCardId: string | null;
}

const KEY_NICKNAME = 'genz2026_nickname';
const KEY_MUTED = 'genz2026_sound_muted';
const KEY_RELAXED = 'genz2026_relaxed_mode';
const KEY_MASTERY = 'genz2026_mastery_v1';
const KEY_COLLECTION = 'genz2026_collection_v1';
const KEY_LAST_RESULT = 'genz2026_last_result_v1';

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
    // Ignore storage quota / private mode errors
  }
}

export function loadNickname(): string {
  return safeLocalGet(KEY_NICKNAME) ?? '';
}

export function saveNickname(name: string): void {
  safeLocalSet(KEY_NICKNAME, name.slice(0, 14));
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

export function loadMasteryBook(): MasteryBook {
  const raw = safeLocalGet(KEY_MASTERY);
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

export function loadCollection(): CollectionState {
  const raw = safeLocalGet(KEY_COLLECTION);
  if (!raw) return { ownedIds: [], zPoints: 100, totalPulls: 0, equippedCardId: null };
  try {
    const parsed = JSON.parse(raw);
    return {
      ownedIds: Array.isArray(parsed?.ownedIds) ? parsed.ownedIds : [],
      zPoints: typeof parsed?.zPoints === 'number' ? parsed.zPoints : 100,
      totalPulls: typeof parsed?.totalPulls === 'number' ? parsed.totalPulls : 0,
      equippedCardId: typeof parsed?.equippedCardId === 'string' ? parsed.equippedCardId : null,
    };
  } catch {
    return { ownedIds: [], zPoints: 100, totalPulls: 0, equippedCardId: null };
  }
}

export function saveCollection(state: CollectionState): void {
  safeLocalSet(KEY_COLLECTION, JSON.stringify(state));
}

export function saveLastResult(result: DiagnosisResult): void {
  try {
    window.sessionStorage.setItem(KEY_LAST_RESULT, JSON.stringify(result));
  } catch {
    // Ignore
  }
}

export function loadLastResult(): DiagnosisResult | null {
  try {
    const raw = window.sessionStorage.getItem(KEY_LAST_RESULT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DiagnosisResult;
    if (!parsed || !parsed.archetype || !parsed.archetype.code || typeof parsed.passed !== 'boolean') return null;
    return parsed;
  } catch {
    return null;
  }
}
