import { AXES, AxisKey } from '../data/rankings';
import { getCorrectOptionIndex, getDailyIssueNumber, getTodayDateKey, QuizQuestion } from '../data/questions';
import { BehaviorAnswer } from '../data/behaviorQuestions';
import { findArchetypeByCode, GenZArchetype, resolveArchetype } from '../data/archetypes';
import { AvatarStyleMode, PlayMode, truncateChars } from './storage';
import { getSiteBaseUrl } from './siteUrl';

export interface AnswerRecord {
  question: QuizQuestion;
  selectedIndex: number; // -1 if timeout
  isCorrect: boolean;
  timeRemaining?: number;
}

export type LicenseTier = 'gold' | 'blue' | 'green' | 'fossil';

export interface ReceiptItem {
  label: string;
  rightText: string;
  hit: boolean;
  userAnswerText?: string;
  correctAnswerText?: string;
  explanation?: string;
  linkUrl?: string;
  linkLabel?: string;
  sourceOrg?: string;
}

export interface DiagnosisResult {
  mode: PlayMode;
  nickname: string;
  purity: number; // 0 - 100
  deviation: number; // 25 - 75
  trendEraLabel: string;
  scoreCount: number;
  totalCount: number;
  passed: boolean;
  viralHook: string;
  highlightMissWord?: string;
  retiredEarly?: boolean;
  isDailyPractice?: boolean;
  dailyDateKey?: string;
  timeAttack?: boolean;
  speedBonusPct: number;
  grade: string;
  gradeColor: string;
  gradeTextColor: string;
  gradeEmoji: string;
  licenseTier: LicenseTier;
  licenseTierLabel: string;
  title: string;
  subtitle: string;
  comment: string;
  diagnosisBasis?: string;
  precisionApplied?: boolean;
  precisionVibeLabel?: string;
  licenseCondition: string;
  kaiwaiName: string;
  kaiwaiEmoji: string;
  bestMatch: string;
  frenemyMatch: string;
  archetype: GenZArchetype;
  axisScores: Record<AxisKey, number | null>; // 0 - 100 or null (データ不足)
  playedAxisEarned?: Record<AxisKey, number>;
  playedAxisTotal?: Record<AxisKey, number>;
  playedAxisGapSum?: Record<AxisKey, number>;
  playedPatternSeed?: number;
  playedMaxSpeedRemaining?: number;
  playedHitWords?: string[];
  playedMissWords?: string[];
  avgGapCleared: number;
  receiptItems: ReceiptItem[];
  survivalStreak?: number;
  survivalBest?: number;
  isNewSurvivalBest?: boolean;
  maxCombo?: number;
}

export interface ChallengeData {
  name: string;
  purity: number;
  grade: string;
  trendEraLabel: string;
  mode: PlayMode;
  survivalStreak?: number;
  archetypeCode?: string;
  avatarStyle?: AvatarStyleMode;
}

export const RANDOM_NICKNAMES = [
  '渋谷のドパガキ',
  '深夜のヤニねこ',
  '自称・別班',
  'もっちゅりん難民',
  '倍速の民',
  'フレネミー監視員',
  'クイヤ目撃者',
  '推しすぎて滅',
  '夜の踊り子勢',
  '健康脳サバイバー',
];

export const MODE_LABELS: Record<PlayMode, string> = {
  standard: 'ガチZ世代検定',
  hard: '【裏】激ムズ検定',
  daily: '今日の10問',
  survival: 'Z世代サバイバル',
  news: '2026ニュース検定',
};

const KAIWAI_MAP: Record<AxisKey, { name: string; emoji: string }> = {
  slang: { name: '構文・スラング界隈', emoji: '🗣️' },
  tiktok: { name: 'TikTok倍速沼界隈', emoji: '📱' },
  oshi: { name: '爆裂推し活界隈', emoji: '✨' },
  lifestyle: { name: 'バズ食＆盛れ美容界隈', emoji: '🍩' },
  subculture: { name: '深夜アングラ＆ゲーム界隈', emoji: '🎮' },
};

/**
 * 論理的な偏差値算出：50% = 偏差値50、70%(合格) = 偏差値60、40%(不合格) = 偏差値45
 */
export function calcDeviation(purity: number): number {
  return Math.round(25 + purity * 0.5);
}

/**
 * 実年齢を決めつけて不快にさせない「トレンド体感スタイル」ラベル
 */
export function calcTrendEraLabel(purity: number): string {
  if (purity >= 90) return '2026最前線';
  if (purity >= 72) return '2026現役';
  if (purity >= 52) return '令和バランス';
  if (purity >= 32) return 'マイペース派';
  return 'のんびり健康脳';
}

export function getRankProfile(purity: number, mode: PlayMode) {
  const prefix =
    mode === 'hard'
      ? '【裏】'
      : mode === 'daily'
        ? '【今日】'
        : mode === 'news'
          ? '【時事】'
          : '';
  if (purity >= 90) {
    return {
      grade: `${prefix}特級Z世代`,
      gradeColor: '#D61F6E',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '👑',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
    };
  }
  if (purity >= 72) {
    return {
      grade: `${prefix}1級Z世代`,
      gradeColor: '#10B981',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '🔥',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
    };
  }
  if (purity >= 52) {
    return {
      grade: `${prefix}2級Z世代`,
      gradeColor: '#0EA5E9',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '⚡',
      licenseTier: 'blue' as LicenseTier,
      licenseTierLabel: '一般ブルー免許',
    };
  }
  if (purity >= 32) {
    return {
      grade: `${prefix}愛されマイペース級`,
      gradeColor: '#FDE68A',
      gradeTextColor: '#121A18',
      gradeEmoji: '🌱',
      licenseTier: 'green' as LicenseTier,
      licenseTierLabel: '初回グリーン免許',
    };
  }
  return {
    grade: `${prefix}伸びしろ健康脳`,
    gradeColor: '#15803D',
    gradeTextColor: '#FFFFFF',
    gradeEmoji: '🌿',
    licenseTier: 'fossil' as LicenseTier,
    licenseTierLabel: 'のんびり健康免許',
  };
}

export function getSurvivalRankProfile(clearedCount: number) {
  if (clearedCount >= 30) {
    return {
      grade: '伝説のZ世代神',
      gradeColor: '#D61F6E',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '👑',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: 'サバイバル伝説免許',
    };
  }
  if (clearedCount >= 20) {
    return {
      grade: '特級サバイバー',
      gradeColor: '#D61F6E',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '🔥',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
    };
  }
  if (clearedCount >= 12) {
    return {
      grade: '1級サバイバー',
      gradeColor: '#10B981',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '⚡',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
    };
  }
  if (clearedCount >= 7) {
    return {
      grade: '2級サバイバー',
      gradeColor: '#0EA5E9',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '✨',
      licenseTier: 'blue' as LicenseTier,
      licenseTierLabel: '一般ブルー免許',
    };
  }
  if (clearedCount >= 3) {
    return {
      grade: '3級チャレンジャー',
      gradeColor: '#FDE68A',
      gradeTextColor: '#121A18',
      gradeEmoji: '🌱',
      licenseTier: 'green' as LicenseTier,
      licenseTierLabel: '初回グリーン免許',
    };
  }
  return {
    grade: '電光石火チャレンジャー',
    gradeColor: '#15803D',
    gradeTextColor: '#FFFFFF',
    gradeEmoji: '🌿',
    licenseTier: 'fossil' as LicenseTier,
    licenseTierLabel: 'のんびり健康免許',
  };
}

function pickTopAxis(
  axisScores: Record<AxisKey, number | null>,
  axisWeightTieBreak: Record<AxisKey, number>,
  seed: number
): AxisKey {
  let bestScore = -1;
  let candidates: AxisKey[] = [];
  for (const ax of AXES) {
    const raw = axisScores[ax.key];
    if (raw === null) continue;
    if (raw > bestScore) {
      bestScore = raw;
      candidates = [ax.key];
    } else if (raw === bestScore) {
      candidates.push(ax.key);
    }
  }
  if (candidates.length === 0) {
    return AXES[Math.abs(seed) % AXES.length].key;
  }
  candidates.sort((a, b) => (axisWeightTieBreak[b] ?? 0) - (axisWeightTieBreak[a] ?? 0));
  const topWeight = axisWeightTieBreak[candidates[0]] ?? 0;
  const tiedTop = candidates.filter((k) => Math.abs((axisWeightTieBreak[k] ?? 0) - topWeight) < 0.01);
  return tiedTop[Math.abs(seed) % tiedTop.length];
}

function pickKaiwai(purity: number, scoreCount: number, topAxis: AxisKey) {
  if (scoreCount === 0 || purity < 25) {
    return { name: '未開拓・健康脳界隈', emoji: '🌿' };
  }
  if (purity === 100) {
    return { name: '全界隈マスター', emoji: '👑' };
  }
  return KAIWAI_MAP[topAxis];
}

function getAxisLabel(key: AxisKey): string {
  return AXES.find((a) => a.key === key)?.label ?? '若者言葉・構文';
}

function buildDynamicComment(
  baseBio: string,
  hitWords: string[],
  missWords: string[],
  mode: PlayMode,
  vibeLabel?: string
): string {
  const hits = hitWords.slice(0, 2);
  const misses = missWords.slice(0, 1);
  let tail = '';
  if (mode === 'survival') {
    if (hits.length >= 2 && misses.length > 0) {
      tail = ` 今回は「${hits[0]}」「${hits[1]}」などを突破し、「${misses[0]}」でフィニッシュ。`;
    } else if (hits.length >= 2) {
      tail = ` 今回は「${hits[0]}」「${hits[1]}」をはじめ鮮やかに連続正解！`;
    }
  } else if (hits.length >= 2 && misses.length === 0) {
    tail = ` 今回は「${hits[0]}」「${hits[1]}」まで全問ノーミスで突破！`;
  } else if (hits.length >= 2 && misses.length > 0) {
    tail = ` 今回は「${hits[0]}」「${hits[1]}」をしっかり押さえつつ、「${misses[0]}」が伸びしろでした。`;
  } else if (hits.length === 1 && misses.length > 0) {
    tail = ` 今回は「${hits[0]}」に正解。「${misses[0]}」を押さえるとさらに純度アップ！`;
  } else if (hits.length === 0 && misses.length > 0) {
    tail = ` 今回の「${misses[0]}」など、気になる1語を知るだけでも一気に最新トレンドへ近づけます。`;
  }
  const vibeNote = vibeLabel ? `（行動チェック：${vibeLabel}）` : '';
  return `${baseBio}${tail}${vibeNote}`;
}

function buildDiagnosisBasis(params: {
  mode: PlayMode;
  archetypeId: string;
  purity: number;
  scoreCount: number;
  totalCount: number;
  topAxis: AxisKey;
  axisEarned: Record<AxisKey, number>;
  axisTotal: Record<AxisKey, number>;
  maxSpeedRemaining?: number;
  maxCombo?: number;
  precisionVibeLabel?: string;
}): string {
  const {
    mode,
    archetypeId,
    purity,
    scoreCount,
    totalCount,
    topAxis,
    axisEarned,
    axisTotal,
    maxSpeedRemaining,
    maxCombo,
    precisionVibeLabel,
  } = params;
  const topLabel = getAxisLabel(topAxis);
  const earned = axisEarned[topAxis] ?? 0;
  const total = axisTotal[topAxis] ?? 0;

  if (precisionVibeLabel) {
    const axisPart = total > 0 ? `×「${topLabel}」${earned}/${total}正解` : `×「${topLabel}」傾向`;
    return `根拠：行動チェック（${precisionVibeLabel}）${axisPart}で精密判定`;
  }
  if (mode === 'hard') {
    return `根拠：裏・激ムズで純度${purity}%（${scoreCount}/${totalCount}問正解）により限定タイプ判定`;
  }
  if (mode === 'survival') {
    return `根拠：サバイバル${scoreCount}問突破（最大${maxCombo ?? scoreCount}連続）により判定`;
  }
  if (archetypeId === 'daily-prophet') {
    return `根拠：今日の10問（本番）で${scoreCount}/${totalCount}全問正解により限定タイプ判定`;
  }
  if (archetypeId === 'speed-sonic') {
    return `根拠：早押しを残り${(maxSpeedRemaining ?? 4).toFixed(1)}秒で正解 × ${scoreCount}/${totalCount}問正解で判定`;
  }
  if (scoreCount === 0 || purity < 30) {
    return `根拠：${scoreCount}/${totalCount}問正解（純度${purity}%）のマイペース傾向で判定`;
  }
  if (purity >= 95) {
    return `根拠：純度${purity}%（${scoreCount}/${totalCount}問正解）の全界隈トップ水準で判定`;
  }
  if (total > 0) {
    return `根拠：「${topLabel}」${earned}/${total}問正解 × 純度${purity}%で判定`;
  }
  return `根拠：${scoreCount}/${totalCount}問正解 × 純度${purity}%で判定`;
}

export function evaluateQuiz(
  records: AnswerRecord[],
  mode: 'standard' | 'hard' | 'daily' | 'news',
  nickname: string,
  options?: { isDailyPractice?: boolean; timeAttack?: boolean; dailyDateKey?: string }
): DiagnosisResult {
  const totalCount = records.length;
  const scoreCount = records.filter((r) => r.isCorrect).length;

  let earnedWeight = 0;
  let maxWeight = 0;
  let clearedGapSum = 0;
  let speedBonusPct = 0;

  const axisEarned: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };
  const axisTotal: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };
  const axisGapSum: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };

  let patternSeed = 0;
  let maxSpeedRemaining = 0;
  records.forEach((r, idx) => {
    const rawGap = r.question.gapPt;
    // 論理的純度ウェイト：
    // - 2026ニュース検定は純粋な正答率（均等ウェイト1.0）
    // - Z世代系モードは、上世代の方が高い「逆ギャップ問題(gapPt < 0)」を純度加算対象外(weight 0)とし、
    //   世代差が大きいZ世代スラングほど配点を高くする！
    const gapFactor =
      mode === 'news'
        ? 1
        : typeof rawGap === 'number' && rawGap < 0
          ? 0
          : 1 + Math.max(0, rawGap ?? 10) / 20;
    const safeGap = rawGap ?? 10;
    maxWeight += gapFactor;
    axisTotal[r.question.axis] += 1;
    if (r.isCorrect) {
      earnedWeight += gapFactor;
      if (safeGap > 0) clearedGapSum += safeGap;
      axisEarned[r.question.axis] += 1;
      axisGapSum[r.question.axis] += Math.abs(safeGap);
      patternSeed += (idx + 3) * 7;
      if (r.question.timeLimitSec && typeof r.timeRemaining === 'number') {
        const isNativeSpeedQ = r.question.isNativeSpeed ?? !options?.timeAttack;
        // 神速限定タイプ判定は「もともと早押し問題（最終ボス等）」のみ対象とする
        if (isNativeSpeedQ && r.timeRemaining > maxSpeedRemaining) {
          maxSpeedRemaining = r.timeRemaining;
        }
        if (options?.timeAttack) {
          // タイムアタック時は素早い正解（残5秒以上）で+1%、合計最大+4%までに制限
          if (r.timeRemaining >= 5.0) speedBonusPct += 1;
        } else if (isNativeSpeedQ && r.timeRemaining >= 2.5) {
          speedBonusPct += 2;
        }
      }
    }
  });

  speedBonusPct = Math.min(options?.timeAttack ? 4 : 2, speedBonusPct);
  const rawRatio = maxWeight > 0 ? earnedWeight / maxWeight : 0;
  const purity = Math.round(Math.min(100, Math.max(0, rawRatio * 100 + speedBonusPct)));
  const deviation = calcDeviation(purity);
  const trendEraLabel = calcTrendEraLabel(purity);

  const axisScores = {} as Record<AxisKey, number | null>;
  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    axisScores[ax.key] = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : null;
  }

  const profile = getRankProfile(purity, mode);

  const topAxis = pickTopAxis(axisScores, axisGapSum, patternSeed);
  const kaiwai = pickKaiwai(purity, scoreCount, topAxis);
  const archetype = resolveArchetype(purity, scoreCount, topAxis, patternSeed, {
    mode,
    totalCount,
    maxSpeedRemaining,
    isDailyPractice: options?.isDailyPractice,
  });
  const avgGapCleared = scoreCount > 0 ? Number((clearedGapSum / scoreCount).toFixed(1)) : 0;

  const playedHitWords = records
    .filter((r) => r.isCorrect)
    .sort((a, b) => (b.question.gapPt ?? 8) - (a.question.gapPt ?? 8))
    .map((r) => r.question.trendName)
    .slice(0, 3);
  const playedMissWords = records
    .filter((r) => !r.isCorrect)
    .sort((a, b) => (b.question.gapPt ?? 8) - (a.question.gapPt ?? 8))
    .map((r) => r.question.trendName)
    .slice(0, 2);

  const diagnosisBasis = buildDiagnosisBasis({
    mode,
    archetypeId: archetype.id,
    purity,
    scoreCount,
    totalCount,
    topAxis,
    axisEarned,
    axisTotal,
    maxSpeedRemaining,
  });
  const dynamicComment = buildDynamicComment(archetype.bio, playedHitWords, playedMissWords, mode);

  // passed aligns strictly with grade tier (2級Z世代以上 = purity >= 52%) — zero "不合格 + 2級" mismatch!
  const passed = purity >= 52;
  const wrongHighGap = records
    .filter((r) => !r.isCorrect)
    .sort((a, b) => (b.question.gapPt ?? 8) - (a.question.gapPt ?? 8))[0];
  const highlightMissWord = wrongHighGap?.question.trendName;
  const viralHook =
    scoreCount === totalCount
      ? `全${totalCount}問パーフェクト達成👑`
      : scoreCount === 0
        ? `伸びしろ100%！平和なマイペース派🌿`
        : highlightMissWord
          ? `${scoreCount}/${totalCount}問正解（「${highlightMissWord}」でつまずき）`
          : `${scoreCount}/${totalCount}問正解！`;

  return {
    mode,
    nickname: truncateChars(nickname.trim(), 14) || '名無しのZ民',
    purity,
    deviation,
    trendEraLabel,
    scoreCount,
    totalCount,
    passed,
    viralHook,
    highlightMissWord,
    isDailyPractice: options?.isDailyPractice,
    dailyDateKey: mode === 'daily' ? (options?.dailyDateKey ?? getTodayDateKey()) : undefined,
    timeAttack: options?.timeAttack,
    speedBonusPct,
    ...profile,
    title: archetype.name,
    subtitle: archetype.tagline,
    comment: dynamicComment,
    diagnosisBasis,
    precisionApplied: false,
    licenseCondition: archetype.licenseCondition,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: `${archetype.bestPartnerName}（${archetype.bestPartnerCode}）`,
    frenemyMatch: archetype.frenemyName,
    archetype,
    axisScores,
    playedAxisEarned: axisEarned,
    playedAxisTotal: axisTotal,
    playedAxisGapSum: axisGapSum,
    playedPatternSeed: patternSeed,
    playedMaxSpeedRemaining: maxSpeedRemaining,
    playedHitWords,
    playedMissWords,
    avgGapCleared,
    receiptItems: records.map((r, i) => {
      const gapStr =
        typeof r.question.gapPt === 'number'
          ? r.question.gapPt < 0
            ? `逆GAP ${r.question.gapPt.toFixed(1)}pt`
            : `+${r.question.gapPt.toFixed(1)}pt`
          : '2026公式';
      const userAnswerText =
        r.selectedIndex >= 0 && r.question.options[r.selectedIndex]
          ? r.question.options[r.selectedIndex]
          : '時間切れ';
      const correctAnswerText = r.question.options[getCorrectOptionIndex(r.question)] ?? '';
      return {
        label: `Q${String(i + 1).padStart(2, '0')} ${r.question.trendName}`,
        rightText: r.isCorrect ? `○ ${gapStr}` : '× 不正解',
        hit: r.isCorrect,
        userAnswerText,
        correctAnswerText,
        explanation: r.question.explanation,
        linkUrl: r.question.linkUrl,
        linkLabel: r.question.linkLabel,
        sourceOrg: r.question.sourceOrg,
      };
    }),
  };
}

/**
 * エンドレスサバイバル（ライフ3）の評価ロジック
 */
export function evaluateSurvival(
  records: AnswerRecord[],
  prevBestStreak: number,
  nickname: string,
  retiredEarly = false,
  deckTotal?: number
): DiagnosisResult {
  const totalCount = records.length;
  const scoreCount = records.filter((r) => r.isCorrect).length;

  let curCombo = 0;
  let maxCombo = 0;
  let clearedGapSum = 0;
  // サバイバルは突破問題数がスコアなので早押し加算は常に0%
  const speedBonusPct = 0;
  const axisEarned: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };
  const axisTotal: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };
  const axisGapSum: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };

  let patternSeed = 0;
  records.forEach((r, idx) => {
    const safeGap = r.question.gapPt ?? 8;
    axisTotal[r.question.axis] += 1;
    if (r.isCorrect) {
      curCombo += 1;
      if (curCombo > maxCombo) maxCombo = curCombo;
      clearedGapSum += Math.max(0, safeGap);
      axisEarned[r.question.axis] += 1;
      axisGapSum[r.question.axis] += Math.abs(safeGap);
      patternSeed += (idx + 5) * 11;
    } else {
      curCombo = 0;
    }
  });

  // 20問突破で純度100%到達
  const purity = Math.min(100, Math.round((scoreCount / 20) * 100));
  const deviation = calcDeviation(purity);
  const trendEraLabel = calcTrendEraLabel(purity);
  const isNewSurvivalBest = scoreCount > prevBestStreak && scoreCount > 0;
  const survivalBest = Math.max(prevBestStreak, scoreCount);

  const axisScores = {} as Record<AxisKey, number | null>;
  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    axisScores[ax.key] = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : null;
  }

  const profile = getSurvivalRankProfile(scoreCount);
  const topAxis = pickTopAxis(axisScores, axisGapSum, patternSeed);
  const kaiwai = pickKaiwai(purity, scoreCount, topAxis);
  const archetype = resolveArchetype(purity, Math.min(10, scoreCount), topAxis, patternSeed, {
    mode: 'survival',
    survivalStreak: scoreCount,
    retiredEarly,
  });
  const avgGapCleared = scoreCount > 0 ? Number((clearedGapSum / scoreCount).toFixed(1)) : 0;
  const playedHitWords = records
    .filter((r) => r.isCorrect)
    .sort((a, b) => (b.question.gapPt ?? 8) - (a.question.gapPt ?? 8))
    .map((r) => r.question.trendName)
    .slice(0, 3);
  const playedMissWords = records
    .filter((r) => !r.isCorrect)
    .map((r) => r.question.trendName)
    .slice(-1);

  const diagnosisBasis = buildDiagnosisBasis({
    mode: 'survival',
    archetypeId: archetype.id,
    purity,
    scoreCount,
    totalCount,
    topAxis,
    axisEarned,
    axisTotal,
    maxCombo,
  });
  const dynamicComment = buildDynamicComment(archetype.bio, playedHitWords, playedMissWords, 'survival');

  const passed = scoreCount >= 7;
  const misses = records.filter((r) => !r.isCorrect);
  const finalMiss = misses[misses.length - 1];
  const highlightMissWord = retiredEarly ? undefined : finalMiss?.question.trendName;
  const clearedFullDeck =
    !retiredEarly &&
    ((typeof deckTotal === 'number' && deckTotal > 0 && totalCount >= deckTotal && misses.length < 3) ||
      scoreCount >= 160);
  const viralHook =
    clearedFullDeck
      ? `👑 サバイバル完全制覇達成！（${scoreCount}問突破）`
      : retiredEarly
        ? `🔥 ${scoreCount}問突破で記録確定！（最大${maxCombo}連続正解）`
        : scoreCount === 0
          ? `0問突破！まずはマイペースにリベンジ🌿`
          : highlightMissWord
            ? `🔥 ${scoreCount}問突破！（「${highlightMissWord}」でライフ0）`
            : `🔥 ${scoreCount}問突破！（最大${maxCombo}連続正解）`;

  return {
    mode: 'survival',
    nickname: truncateChars(nickname.trim(), 14) || '名無しのZ民',
    purity,
    deviation,
    trendEraLabel,
    scoreCount,
    totalCount,
    passed,
    viralHook,
    highlightMissWord,
    retiredEarly,
    speedBonusPct,
    ...profile,
    title: archetype.name,
    subtitle: archetype.tagline,
    comment: dynamicComment,
    diagnosisBasis,
    licenseCondition: `サバイバル最高記録 ${survivalBest}問突破（最大${maxCombo}連続）を超え続けること`,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: `${archetype.bestPartnerName}（${archetype.bestPartnerCode}）`,
    frenemyMatch: archetype.frenemyName,
    archetype,
    axisScores,
    playedAxisEarned: axisEarned,
    playedAxisTotal: axisTotal,
    playedAxisGapSum: axisGapSum,
    playedPatternSeed: patternSeed,
    playedHitWords,
    playedMissWords,
    avgGapCleared,
    survivalStreak: scoreCount,
    survivalBest,
    isNewSurvivalBest,
    maxCombo,
    receiptItems: records.map((r, i) => {
      const gapStr =
        typeof r.question.gapPt === 'number'
          ? r.question.gapPt < 0
            ? `逆GAP ${r.question.gapPt.toFixed(1)}pt`
            : `+${r.question.gapPt.toFixed(1)}pt`
          : '2026公式';
      const userAnswerText =
        r.selectedIndex >= 0 && r.question.options[r.selectedIndex]
          ? r.question.options[r.selectedIndex]
          : '時間切れ';
      const correctAnswerText = r.question.options[getCorrectOptionIndex(r.question)] ?? '';
      return {
        label: `Q${String(i + 1).padStart(2, '0')} ${r.question.trendName}`,
        rightText: r.isCorrect ? `○ ${gapStr}` : '💔 ライフ-1',
        hit: r.isCorrect,
        userAnswerText,
        correctAnswerText,
        explanation: r.question.explanation,
        linkUrl: r.question.linkUrl,
        linkLabel: r.question.linkLabel,
        sourceOrg: r.question.sourceOrg,
      };
    }),
  };
}

/**
 * 結果画面の「3問の行動チェックでさらに精密診断する」から実行：
 * 回答した行動スタイル（倍速先取り / バランス / マイペース）＆好みの界隈を確実に24タイプ＆診断根拠へ反映！
 */
export function refineResultWithBehavior(
  prev: DiagnosisResult,
  behaviorAnswers: BehaviorAnswer[]
): DiagnosisResult {
  // 限定タイプ（裏・サバイバル・今日の10問パーフェクト・神速早押し）は上書き保護
  if (behaviorAnswers.length === 0 || prev.archetype.isLimited) return prev;
  const vibeCount = { dopa: 0, active: 0, chill: 0 };
  const behaviorAxisPoints: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    oshi: 0,
    lifestyle: 0,
    subculture: 0,
  };
  behaviorAnswers.forEach((b) => {
    vibeCount[b.vibe] += 1;
    if (b.axisBoost) behaviorAxisPoints[b.axisBoost] += 1;
  });

  const behaviorVibe: 'dopa' | 'active' | 'chill' =
    vibeCount.chill >= 2
      ? 'chill'
      : vibeCount.dopa >= 2
        ? 'dopa'
        : vibeCount.dopa > vibeCount.chill && vibeCount.active <= 1
          ? 'dopa'
          : 'active';

  const vibeLabel =
    behaviorVibe === 'dopa'
      ? '倍速・トレンド先取り派'
      : behaviorVibe === 'chill'
        ? '等速・マイペース派'
        : '推し＆バランス派';

  // 行動チェックで最も多く選んだ界隈を優先し、同点時は今回の検定正答率で決定
  let bestBehaviorCount = 0;
  let preferredAxisCandidates: AxisKey[] = [];
  for (const ax of AXES) {
    const cnt = behaviorAxisPoints[ax.key];
    if (cnt > bestBehaviorCount) {
      bestBehaviorCount = cnt;
      preferredAxisCandidates = [ax.key];
    } else if (cnt === bestBehaviorCount && cnt > 0) {
      preferredAxisCandidates.push(ax.key);
    }
  }

  let preferredAxis: AxisKey;
  if (preferredAxisCandidates.length === 1) {
    preferredAxis = preferredAxisCandidates[0];
  } else if (preferredAxisCandidates.length > 1) {
    preferredAxisCandidates.sort(
      (a, b) => (prev.axisScores[b] ?? 0) - (prev.axisScores[a] ?? 0)
    );
    preferredAxis = preferredAxisCandidates[0];
  } else {
    preferredAxis = pickTopAxis(
      prev.axisScores,
      prev.playedAxisGapSum ?? { slang: 0, tiktok: 0, oshi: 0, lifestyle: 0, subculture: 0 },
      prev.playedPatternSeed ?? 7
    );
  }

  const nextArchetype = resolveArchetype(
    prev.purity,
    prev.scoreCount,
    preferredAxis,
    prev.playedPatternSeed ?? 7,
    {
      mode: prev.mode,
      totalCount: prev.totalCount,
      behaviorVibe,
      precisionRefined: true,
      preferredAxis,
    }
  );

  const kaiwai = pickKaiwai(prev.purity, prev.scoreCount, preferredAxis);
  const axisEarned = prev.playedAxisEarned ?? { slang: 0, tiktok: 0, oshi: 0, lifestyle: 0, subculture: 0 };
  const axisTotal = prev.playedAxisTotal ?? { slang: 0, tiktok: 0, oshi: 0, lifestyle: 0, subculture: 0 };
  const hitWords =
    prev.playedHitWords ??
    prev.receiptItems
      .filter((r) => r.hit)
      .map((r) => r.label.replace(/^Q\d+\s+/, ''))
      .slice(0, 2);
  const missWords =
    prev.playedMissWords ??
    prev.receiptItems
      .filter((r) => !r.hit)
      .map((r) => r.label.replace(/^Q\d+\s+/, ''))
      .slice(0, 1);

  const diagnosisBasis = buildDiagnosisBasis({
    mode: prev.mode,
    archetypeId: nextArchetype.id,
    purity: prev.purity,
    scoreCount: prev.scoreCount,
    totalCount: prev.totalCount,
    topAxis: preferredAxis,
    axisEarned,
    axisTotal,
    precisionVibeLabel: vibeLabel,
  });

  const dynamicComment = buildDynamicComment(
    nextArchetype.bio,
    hitWords,
    missWords,
    prev.mode,
    vibeLabel
  );

  return {
    ...prev,
    archetype: nextArchetype,
    title: nextArchetype.name,
    subtitle: nextArchetype.tagline,
    comment: dynamicComment,
    diagnosisBasis,
    precisionApplied: true,
    precisionVibeLabel: vibeLabel,
    licenseCondition: nextArchetype.licenseCondition,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: `${nextArchetype.bestPartnerName}（${nextArchetype.bestPartnerCode}）`,
    frenemyMatch: nextArchetype.frenemyName,
  };
}

/**
 * 検定未受験のユーザーでもガチャ画面で「装着すると免許証のどこが変わるか」を
 * リアルタイム体感できる仮免許証（サンプル）結果を生成！
 */
export function createProvisionalSampleResult(nickname = ''): DiagnosisResult {
  const archetype = resolveArchetype(76, 8, 'slang', 2026);
  const profile = getRankProfile(76, 'standard');
  return {
    mode: 'standard',
    nickname: truncateChars(nickname.trim(), 14) || '仮免許のZ民',
    purity: 76,
    deviation: calcDeviation(76),
    trendEraLabel: '仮免許サンプル',
    scoreCount: 8,
    totalCount: 10,
    passed: true,
    viralHook: '検定を受けるとあなたの本免許に更新！',
    speedBonusPct: 0,
    ...profile,
    licenseTierLabel: '仮免許（サンプル）',
    grade: '仮免許プレビュー',
    title: archetype.name,
    subtitle: archetype.tagline,
    comment: '検定を受けると、あなた自身のスコア・24タイプ・ニックネームで本免許証が発行されます！',
    licenseCondition: 'まずはガチ10問検定を受けて、あなた専用の本免許を発行すること！',
    kaiwaiName: KAIWAI_MAP.slang.name,
    kaiwaiEmoji: KAIWAI_MAP.slang.emoji,
    bestMatch: `${archetype.bestPartnerName}（${archetype.bestPartnerCode}）`,
    frenemyMatch: archetype.frenemyName,
    archetype,
    axisScores: {
      slang: 80,
      tiktok: 75,
      oshi: 70,
      lifestyle: 80,
      subculture: 65,
    },
    avgGapCleared: 14.5,
    receiptItems: [],
  };
}

function computeChallengeSig(
  name: string,
  purity: number,
  mode: PlayMode,
  streak?: number,
  archetypeCode?: string
): string {
  const raw = archetypeCode
    ? `gz26:${name}:${purity}:${mode}:${streak ?? ''}:${archetypeCode}:v3`
    : `gz26:${name}:${purity}:${mode}:${streak ?? ''}:v2`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 6);
}

export function buildChallengeUrl(
  result: DiagnosisResult,
  avatarStyle?: AvatarStyleMode
): string {
  const base = getSiteBaseUrl();
  const url = new URL(base.endsWith('/') ? base : `${base}/`);
  const cleanName = truncateChars(result.nickname.trim(), 14) || '名無しのZ民';
  const archCode = result.archetype?.code?.trim().toUpperCase() || undefined;
  url.searchParams.set('ch', cleanName);
  url.searchParams.set('p', String(result.purity));
  url.searchParams.set('m', result.mode);
  const streak =
    result.mode === 'survival' && typeof result.survivalStreak === 'number'
      ? result.survivalStreak
      : undefined;
  if (typeof streak === 'number') {
    url.searchParams.set('s', String(streak));
  }
  if (archCode) {
    url.searchParams.set('t', archCode);
  }
  if (avatarStyle === 'cute' || avatarStyle === 'cool') {
    url.searchParams.set('a', avatarStyle);
  }
  url.searchParams.set(
    'k',
    computeChallengeSig(cleanName, result.purity, result.mode, streak, archCode)
  );
  return url.toString();
}

export function parseChallengeFromUrl(): ChallengeData | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawName = params.get('ch');
    const rawP = params.get('p');
    const rawM = params.get('m');
    const rawS = params.get('s');
    const rawT = params.get('t');
    const rawA = params.get('a');
    const rawK = params.get('k');
    if (!rawName || rawName.trim() === '' || rawP === null || rawP.trim() === '') return null;
    const pNum = Number(rawP);
    if (!Number.isFinite(pNum)) return null;

    const cleanName = truncateChars(rawName.trim(), 14);
    const purity = Math.round(Math.min(100, Math.max(0, pNum)));
    const mode: PlayMode =
      rawM === 'hard' || rawM === 'daily' || rawM === 'survival' || rawM === 'news'
        ? rawM
        : 'standard';
    const survivalStreak =
      mode === 'survival' && rawS !== null && Number.isFinite(Number(rawS))
        ? Math.max(0, Math.min(200, Math.round(Number(rawS))))
        : undefined;

    const cleanArch = rawT ? findArchetypeByCode(rawT)?.code : undefined;
    if (rawT && !cleanArch) return null;
    const avatarStyle: AvatarStyleMode =
      rawA === 'cute' || rawA === 'cool' ? rawA : 'auto';

    // 簡易チェックサム：URL途切れ・手入力ミスを検知（クライアント完結型のため暗号学的署名ではない／旧v2後方互換）
    const expectedSig = computeChallengeSig(cleanName, purity, mode, survivalStreak, cleanArch);
    if (!rawK || rawK !== expectedSig) {
      return null;
    }

    const derived =
      mode === 'survival' && typeof survivalStreak === 'number'
        ? getSurvivalRankProfile(survivalStreak)
        : getRankProfile(purity, mode);

    return {
      name: cleanName,
      purity,
      grade: derived.grade,
      trendEraLabel: calcTrendEraLabel(purity),
      mode,
      survivalStreak,
      archetypeCode: cleanArch,
      avatarStyle,
    };
  } catch {
    return null;
  }
}

export function buildShareText(
  result: DiagnosisResult,
  challenge?: ChallengeData | null,
  avatarStyle?: AvatarStyleMode
): string {
  const fallbackMiss = result.receiptItems.find((r) => !r.hit)?.label.replace(/^(Q\d+|#\d+)\s+/, '') ?? null;
  const missedWord = result.highlightMissWord ?? fallbackMiss;
  const typeLabel = `【${result.archetype.name}】`;
  const shareUrl = buildChallengeUrl(result, avatarStyle);
  const formatPost = (lines: string[]) => [...lines, shareUrl, '', '#Z世代検定2026'].join('\n');

  // 1. 友達の挑戦状URLから同モードで遊んだ場合のバトル返信文面
  if (challenge && challenge.mode === result.mode) {
    if (result.mode === 'survival' && typeof challenge.survivalStreak === 'number') {
      const my = result.survivalStreak ?? result.scoreCount;
      const diff = my - challenge.survivalStreak;
      if (diff > 0) {
        return formatPost([
          `${challenge.name}の${challenge.survivalStreak}問記録、${my}問突破で更新した🔥`,
          `タイプは${typeLabel}だった。次は誰が超えられる？👇`,
        ]);
      }
      if (diff === 0) {
        return formatPost([
          `${challenge.name}と${my}問突破でまさかの同点（${typeLabel}）⚡`,
          `誰かこの記録超えてみて👇`,
        ]);
      }
      return formatPost([
        `${challenge.name}の${challenge.survivalStreak}問に届かず${my}問で終了…タイプは${typeLabel}だった`,
        `悔しいけどみんなは何問いける？👇`,
      ]);
    }

    const diff = result.purity - challenge.purity;
    if (diff > 0) {
      return formatPost([
        `${challenge.name}(${challenge.purity}%)からの挑戦状、純度${result.purity}%で勝利して${typeLabel}だった🔥`,
        `次は誰が受けて立つ？👇`,
      ]);
    }
    if (diff === 0) {
      return formatPost([
        `${challenge.name}(${challenge.purity}%)と純度${result.purity}%でまさかの完全ドロー（${typeLabel}）⚡`,
        `誰かこの記録超えてみて👇`,
      ]);
    }
    return formatPost([
      `${challenge.name}(${challenge.purity}%)に届かず純度${result.purity}%…タイプは${typeLabel}だった`,
      `悔しいけどみんなは何%いける？👇`,
    ]);
  }

  // 2. エンドレスサバイバル専用
  if (result.mode === 'survival') {
    const cleared = result.survivalStreak ?? result.scoreCount;
    if (cleared >= 30) {
      return formatPost([
        `Z世代サバイバル（ライフ3）で【${cleared}問突破】して${typeLabel}認定された👑`,
        `誰かこの記録超えてみて👇`,
      ]);
    }
    if (result.retiredEarly) {
      return formatPost([
        `Z世代サバイバル、${cleared}問突破で記録確定！タイプは${typeLabel}だった🪪`,
        `みんなは何問までいける？👇`,
      ]);
    }
    if (cleared === 0) {
      return formatPost([
        `Z世代サバイバル挑んだら${missedWord ? `「${missedWord}」などで` : ''}まさかの【0問】だった😇`,
        `逆にみんな何問いけるか試してみて👇`,
      ]);
    }
    const cause = missedWord ? `「${missedWord}」でライフ0になり` : '';
    return formatPost([
      `Z世代サバイバル、${cause}【${cleared}問突破】で終了！`,
      `タイプは${typeLabel}だった。みんな何問まで耐えられる？👇`,
    ]);
  }

  // 3. 今日の10問（日替わり共通問題・絵文字グリッドなし）
  if (result.mode === 'daily') {
    const dk = result.dailyDateKey ?? getTodayDateKey();
    const issueNo = getDailyIssueNumber(dk);
    const md = dk.slice(5).replace('-', '/');
    const practiceTag = result.isDailyPractice ? '・練習' : '';
    const dailyTail =
      result.scoreCount === result.totalCount
        ? `全問正解で${typeLabel}だった！同じ全問正解だせる人いる？👇`
        : `タイプは${typeLabel}だった。今日のみんなは何点？👇`;
    return formatPost([
      `Z世代検定2026「今日の10問」${md} No.${issueNo}（${result.scoreCount}/${result.totalCount}問正解・純度${result.purity}%${practiceTag}）`,
      dailyTail,
    ]);
  }

  // 4. 通常10問 ／ 裏・激ムズ ／ 2026ニュース
  const modeName =
    result.mode === 'hard'
      ? 'Z世代検定2026【裏・激ムズ】'
      : result.mode === 'news'
        ? '2026ニュース検定'
        : result.timeAttack
          ? 'Z世代検定2026【10秒タイムアタック】'
          : 'Z世代検定2026';

  if (result.scoreCount === result.totalCount) {
    return formatPost([
      `${modeName}、全問正解で${typeLabel}だった（純度${result.purity}%）`,
      `スマホ見すぎ説あるけど、同じ全問正解だせる人いる？👇`,
    ]);
  }

  if (result.scoreCount === 0) {
    return formatPost([
      `${modeName}、1問も分からず純度0%で${typeLabel}だった🌿`,
      `普通にむずいんだけどみんな何%いくの？👇`,
    ]);
  }

  if (result.passed) {
    const missCount = Math.max(0, result.totalCount - result.scoreCount);
    const missNote = missedWord
      ? missCount === 1
        ? `「${missedWord}」だけ分からんくて悔しい`
        : `「${missedWord}」とか分からんくて悔しい`
      : `思ったより現役だった`;
    return formatPost([
      `${modeName}やったら${typeLabel}だった（純度${result.purity}%・${result.scoreCount}/${result.totalCount}問正解）`,
      `${missNote}。みんな何タイプ？👇`,
    ]);
  }

  const missLead = missedWord ? `「${missedWord}」とか普通にむずいんだけど` : `普通にむずいんだけど`;
  return formatPost([
    `${modeName}、純度${result.purity}%で${typeLabel}だった🪪`,
    `${missLead}みんな何%？👇`,
  ]);
}

export function buildStoryCaption(
  result: DiagnosisResult,
  avatarStyle?: AvatarStyleMode
): string {
  const fallbackMiss = result.receiptItems.find((r) => !r.hit)?.label.replace(/^(Q\d+|#\d+)\s+/, '') ?? null;
  const missedWord = result.highlightMissWord ?? fallbackMiss;
  const shareUrl = buildChallengeUrl(result, avatarStyle);

  if (result.mode === 'survival') {
    const cleared = result.survivalStreak ?? result.scoreCount;
    const hook = result.retiredEarly
      ? `${cleared}問突破で記録確定！みんな何問いける？`
      : missedWord
        ? `「${missedWord}」でライフ0になった…みんな何問いける？`
        : `ライフ3サバイバルで${cleared}問突破🔥 超えてみて！`;
    return [
      `Z世代サバイバルやったら【${cleared}問突破】で【${result.archetype.name}】だった🪪`,
      hook,
      `ここから挑戦できるよ👇`,
      shareUrl,
      '',
      '#Z世代検定2026',
    ].join('\n');
  }

  const hook = missedWord
    ? `「${missedWord}」分からんかった…みんな何タイプ？`
    : result.scoreCount === result.totalCount
      ? `まさかの全問正解（純度${result.purity}%）だった！並べる人いる？`
      : result.passed
        ? `純度${result.purity}%だった！みんなもやってみて`
        : `伸びしろ多めだった🌿 みんな何%？`;
  return [
    `Z世代検定2026やったら【${result.archetype.name}】だった🪪`,
    hook,
    `ここから1分で診断できるよ👇`,
    shareUrl,
    '',
    '#Z世代検定2026',
  ].join('\n');
}
