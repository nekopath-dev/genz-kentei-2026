import { AnswerRecord } from './scoring';
import { PlayMode } from './storage';

export interface LevelMilestone {
  level: number;
  title: string;
  stars: number; // 0..3 stars on license card
  bonusPts: number;
}

export const LEVEL_MILESTONES: LevelMilestone[] = [
  { level: 1, title: '見習いZ民', stars: 0, bonusPts: 0 },
  { level: 2, title: 'トレンド入門者', stars: 0, bonusPts: 20 },
  { level: 3, title: '界隈ウォッチャー', stars: 0, bonusPts: 30 },
  { level: 5, title: 'バズハンター', stars: 1, bonusPts: 50 },
  { level: 8, title: 'SNS最前線', stars: 1, bonusPts: 60 },
  { level: 10, title: 'Z世代マスター', stars: 2, bonusPts: 100 },
  { level: 15, title: 'アルゴリズム支配者', stars: 2, bonusPts: 120 },
  { level: 20, title: '2026伝説のZ民', stars: 3, bonusPts: 150 },
  { level: 25, title: '界隈ゴッド', stars: 3, bonusPts: 200 },
  { level: 30, title: '時代を創る者', stars: 3, bonusPts: 300 },
];

export const MAX_LEVEL = 30;

/**
 * 行動心理学＆ヒットゲーム（Duolingo / RPG / ポケポケ）の成長設計に基づく非線形XPカーブ：
 * - Lv.1→2 (88XP)：初回プレイで0点でも必ず到達（Endowed Progress Effect／初回成功体験で離脱防止）
 * - Lv.2→3 (130XP)：初回高得点なら1回で到達、平均スコアなら「あと少し」で2回目へ誘導（ツァイガルニク効果）
 * - Lv.5 ★ (累計約590XP)：約3回プレイ（1セッション内の明確な中間ゴール）
 * - Lv.10 ★★ (累計約2,350XP)：約10回プレイ（100問体験・中級者帯）
 * - Lv.20 ★★★ (累計約9,100XP)：全200問＋ガチャ図鑑やり込み層
 * - Lv.30 MAX ★★★：現実的にカンストを目指せる上限（旧Lv.99は数千回必要で形骸化していたため見直し）
 */
export function xpNeededForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.round(60 + lv * 28 + Math.pow(lv - 1, 1.48) * 14);
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  remainingXp: number;
  pct: number; // 0..100
  title: string;
  stars: number;
  nextMilestone: LevelMilestone | null;
}

export function getLevelTitleAndStars(level: number): { title: string; stars: number } {
  let active = LEVEL_MILESTONES[0];
  for (const m of LEVEL_MILESTONES) {
    if (level >= m.level) active = m;
  }
  return { title: active.title, stars: active.stars };
}

export function getLevelProgress(totalXpRaw: number): LevelProgress {
  const totalXp = Math.max(0, Math.floor(totalXpRaw || 0));
  let level = 1;
  let spent = 0;

  while (level < MAX_LEVEL) {
    const need = xpNeededForLevel(level);
    if (totalXp < spent + need) {
      const currentLevelXp = totalXp - spent;
      const remainingXp = need - currentLevelXp;
      const pct = Math.min(100, Math.max(0, Math.round((currentLevelXp / need) * 100)));
      const { title, stars } = getLevelTitleAndStars(level);
      const nextMilestone = LEVEL_MILESTONES.find((m) => m.level > level) ?? null;
      return {
        level,
        totalXp,
        currentLevelXp,
        nextLevelXp: need,
        remainingXp,
        pct,
        title,
        stars,
        nextMilestone,
      };
    }
    spent += need;
    level += 1;
  }

  const { title, stars } = getLevelTitleAndStars(MAX_LEVEL);
  return {
    level: MAX_LEVEL,
    totalXp,
    currentLevelXp: 1,
    nextLevelXp: 1,
    remainingXp: 0,
    pct: 100,
    title,
    stars,
    nextMilestone: null,
  };
}

/**
 * レベルアップした分の節目ボーナス Z-PT を計算（通常レベルアップも +15 Z-PT 付与！）
 */
export function calcLevelUpBonusPts(fromLevel: number, toLevel: number): number {
  if (toLevel <= fromLevel) return 0;
  let total = 0;
  for (let lv = fromLevel + 1; lv <= toLevel; lv++) {
    const milestone = LEVEL_MILESTONES.find((m) => m.level === lv);
    total += milestone ? milestone.bonusPts : 15;
  }
  return total;
}

export interface XpGainBreakdown {
  total: number;
  base: number;
  correct: number;
  freshBonus: number;
  speedBonus: number;
  modeBonus: number;
}

export function calcQuizXpGain(
  records: AnswerRecord[],
  mode: PlayMode,
  freshQuestionCount: number
): XpGainBreakdown {
  const correctCount = records.filter((r) => r.isCorrect).length;
  const hasSpeedBonus = records.some(
    (r) => r.isCorrect && r.question.timeLimitSec && typeof r.timeRemaining === 'number' && r.timeRemaining >= 2.5
  );

  if (mode === 'survival') {
    const base = 50;
    const correct = correctCount * 14;
    const freshBonus = Math.min(20, Math.max(0, freshQuestionCount)) * 4;
    const speedBonus = hasSpeedBonus ? 30 : 0;
    const modeBonus = correctCount >= 10 ? 45 : 20;
    return {
      total: base + correct + freshBonus + speedBonus + modeBonus,
      base,
      correct,
      freshBonus,
      speedBonus,
      modeBonus,
    };
  }

  const base = 60;
  const correct = correctCount * 18;
  const freshBonus = Math.min(10, Math.max(0, freshQuestionCount)) * 5;
  const speedBonus = hasSpeedBonus ? 30 : 0;
  const modeBonus = mode === 'hard' || mode === 'daily' ? 35 : 0;

  return {
    total: base + correct + freshBonus + speedBonus + modeBonus,
    base,
    correct,
    freshBonus,
    speedBonus,
    modeBonus,
  };
}

export interface LastXpEvent {
  prevXp: number;
  nextXp: number;
  gainedXp: number;
  prevLevel: number;
  nextLevel: number;
  leveledUp: boolean;
  levelUpBonusPts: number;
  breakdown: XpGainBreakdown;
}
