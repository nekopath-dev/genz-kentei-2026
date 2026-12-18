import { AXES, AxisKey, TOP30_RANKING } from '../data/rankings';
import { QuizQuestion } from '../data/questions';
import { GenZArchetype, resolveArchetype } from '../data/archetypes';
import { PlayMode } from './storage';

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
  explanation?: string;
  linkUrl?: string;
  linkLabel?: string;
  sourceOrg?: string;
}

export interface DiagnosisResult {
  mode: PlayMode;
  nickname: string;
  purity: number; // 0 - 100
  deviation: number; // 25 - 75 (50% = 50, 70% = 60, 40% = 45)
  trendEraLabel: string; // e.g. '2026最前線', '2026現役', '令和バランス', 'マイペース派', '健康脳'
  scoreCount: number;
  totalCount: number;
  passed: boolean;
  viralHook: string;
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
  licenseCondition: string;
  kaiwaiName: string;
  kaiwaiEmoji: string;
  bestMatch: string;
  frenemyMatch: string;
  archetype: GenZArchetype;
  axisScores: Record<AxisKey, number>; // 0 - 100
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
  top30: 'TOP30診断',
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
  const prefix = mode === 'hard' ? '【裏】' : mode === 'daily' ? '【今日】' : '';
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
      grade: `${prefix}3級ボーダー`,
      gradeColor: '#FDE68A',
      gradeTextColor: '#121A18',
      gradeEmoji: '🔰',
      licenseTier: 'green' as LicenseTier,
      licenseTierLabel: '初回グリーン免許',
    };
  }
  return {
    grade: `${prefix}健康脳（化石級）`,
    gradeColor: '#7C3AED',
    gradeTextColor: '#FFFFFF',
    gradeEmoji: '🦕',
    licenseTier: 'fossil' as LicenseTier,
    licenseTierLabel: '免許返納・健康脳',
  };
}

export function getSurvivalRankProfile(clearedCount: number) {
  if (clearedCount >= 40) {
    return {
      grade: '伝説のZ世代神',
      gradeColor: '#D61F6E',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '👑',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: 'サバイバル伝説免許',
    };
  }
  if (clearedCount >= 25) {
    return {
      grade: '特級サバイバー',
      gradeColor: '#D61F6E',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '🔥',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
    };
  }
  if (clearedCount >= 15) {
    return {
      grade: '1級サバイバー',
      gradeColor: '#10B981',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '⚡',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
    };
  }
  if (clearedCount >= 8) {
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
      gradeEmoji: '🔰',
      licenseTier: 'green' as LicenseTier,
      licenseTierLabel: '初回グリーン免許',
    };
  }
  return {
    grade: '即撃沈・健康脳',
    gradeColor: '#7C3AED',
    gradeTextColor: '#FFFFFF',
    gradeEmoji: '🦕',
    licenseTier: 'fossil' as LicenseTier,
    licenseTierLabel: '免許返納・健康脳',
  };
}

function pickTopAxis(
  axisScores: Record<AxisKey, number>,
  axisWeightTieBreak: Record<AxisKey, number>,
  seed: number
): AxisKey {
  let bestScore = -1;
  let candidates: AxisKey[] = [];
  for (const ax of AXES) {
    const s = axisScores[ax.key] ?? 0;
    if (s > bestScore) {
      bestScore = s;
      candidates = [ax.key];
    } else if (s === bestScore) {
      candidates.push(ax.key);
    }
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

export function evaluateQuiz(
  records: AnswerRecord[],
  mode: 'standard' | 'hard' | 'daily',
  nickname: string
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
  records.forEach((r, idx) => {
    const safeGap = r.question.gapPt ?? 8;
    const gapFactor = 1 + Math.max(0, safeGap) / 35;
    maxWeight += gapFactor;
    axisTotal[r.question.axis] += 1;
    if (r.isCorrect) {
      earnedWeight += gapFactor;
      clearedGapSum += Math.max(0, safeGap);
      axisEarned[r.question.axis] += 1;
      axisGapSum[r.question.axis] += Math.abs(safeGap);
      patternSeed += (idx + 3) * 7;
      if (r.question.timeLimitSec && typeof r.timeRemaining === 'number' && r.timeRemaining >= 2.5) {
        speedBonusPct += 2;
      }
    }
  });

  const rawRatio = maxWeight > 0 ? earnedWeight / maxWeight : 0;
  const purity = Math.round(Math.min(100, Math.max(0, rawRatio * 100 + speedBonusPct)));
  const deviation = calcDeviation(purity);
  const trendEraLabel = calcTrendEraLabel(purity);

  const axisScores = {} as Record<AxisKey, number>;
  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    axisScores[ax.key] = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : Math.round(purity * 0.75);
  }

  const profile = getRankProfile(purity, mode);
  const topAxis = pickTopAxis(axisScores, axisGapSum, patternSeed);
  const kaiwai = pickKaiwai(purity, scoreCount, topAxis);
  const archetype = resolveArchetype(purity, scoreCount, topAxis, patternSeed);
  const avgGapCleared = scoreCount > 0 ? Number((clearedGapSum / scoreCount).toFixed(1)) : 0;

  const passed = scoreCount >= 7;
  const wrongHighGap = records
    .filter((r) => !r.isCorrect)
    .sort((a, b) => (b.question.gapPt ?? 8) - (a.question.gapPt ?? 8))[0];
  const viralHook =
    scoreCount === totalCount
      ? `全${totalCount}問パーフェクトで完全勝利👑`
      : scoreCount === 0
        ? `1問も分からず健康脳が確定して滅😇`
        : wrongHighGap
          ? `${scoreCount}/${totalCount}問正解（「${wrongHighGap.question.trendName}」で撃沈ｗ）`
          : `${scoreCount}/${totalCount}問正解！`;

  return {
    mode,
    nickname: nickname.trim().slice(0, 14) || '名無しのZ民',
    purity,
    deviation,
    trendEraLabel,
    scoreCount,
    totalCount,
    passed,
    viralHook,
    speedBonusPct,
    ...profile,
    title: archetype.name,
    subtitle: archetype.tagline,
    comment: archetype.bio,
    licenseCondition: archetype.licenseCondition,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: `${archetype.bestPartnerName}（${archetype.bestPartnerCode}）`,
    frenemyMatch: archetype.frenemyName,
    archetype,
    axisScores,
    avgGapCleared,
    receiptItems: records.map((r, i) => {
      const gapStr =
        typeof r.question.gapPt === 'number'
          ? r.question.gapPt < 0
            ? `逆GAP ${r.question.gapPt.toFixed(1)}pt`
            : `+${r.question.gapPt.toFixed(1)}pt`
          : '2026公式';
      return {
        label: `Q${String(i + 1).padStart(2, '0')} ${r.question.trendName}`,
        rightText: r.isCorrect ? `○ ${gapStr}` : '×  0.0pt',
        hit: r.isCorrect,
        explanation: r.question.explanation,
        linkUrl: r.question.linkUrl,
        linkLabel: r.question.linkLabel,
        sourceOrg: r.question.sourceOrg,
      };
    }),
  };
}

/**
 * プランA：エンドレスサバイバル（ライフ3・全120問）の評価ロジック
 */
export function evaluateSurvival(
  records: AnswerRecord[],
  prevBestStreak: number,
  nickname: string
): DiagnosisResult {
  const totalCount = records.length;
  const scoreCount = records.filter((r) => r.isCorrect).length;

  let curCombo = 0;
  let maxCombo = 0;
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
      if (r.question.timeLimitSec && typeof r.timeRemaining === 'number' && r.timeRemaining >= 2.5) {
        speedBonusPct += 2;
      }
    } else {
      curCombo = 0;
    }
  });

  // 30問突破で純度100%到達の爽快カーブ！
  const purity = Math.min(100, Math.round((scoreCount / 30) * 100));
  const deviation = calcDeviation(purity);
  const trendEraLabel = calcTrendEraLabel(purity);
  const isNewSurvivalBest = scoreCount > prevBestStreak && scoreCount > 0;
  const survivalBest = Math.max(prevBestStreak, scoreCount);

  const axisScores = {} as Record<AxisKey, number>;
  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    axisScores[ax.key] = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : Math.round(purity * 0.7);
  }

  const profile = getSurvivalRankProfile(scoreCount);
  const topAxis = pickTopAxis(axisScores, axisGapSum, patternSeed);
  const kaiwai = pickKaiwai(purity, scoreCount, topAxis);
  const archetype = resolveArchetype(purity, Math.min(10, scoreCount), topAxis, patternSeed);
  const avgGapCleared = scoreCount > 0 ? Number((clearedGapSum / scoreCount).toFixed(1)) : 0;

  const passed = scoreCount >= 10;
  const misses = records.filter((r) => !r.isCorrect);
  const finalMiss = misses[misses.length - 1];
  const viralHook =
    scoreCount >= 120
      ? `👑 全120問完全制覇！2026年Z世代の伝説達成！！`
      : scoreCount === 0
        ? `0問突破でライフ3を即溶かし！奇跡の健康脳😇`
        : finalMiss
          ? `🔥 ${scoreCount}問突破！（「${finalMiss.question.trendName}」でライフ0ｗ）`
          : `🔥 ${scoreCount}問突破！（最大${maxCombo}連続正解）`;

  return {
    mode: 'survival',
    nickname: nickname.trim().slice(0, 14) || '名無しのZ民',
    purity,
    deviation,
    trendEraLabel,
    scoreCount,
    totalCount,
    passed,
    viralHook,
    speedBonusPct,
    ...profile,
    title: archetype.name,
    subtitle: archetype.tagline,
    comment: archetype.bio,
    licenseCondition: `サバイバル最高記録 ${survivalBest}問突破（最大${maxCombo}連続）を超え続けること`,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: `${archetype.bestPartnerName}（${archetype.bestPartnerCode}）`,
    frenemyMatch: archetype.frenemyName,
    archetype,
    axisScores,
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
      return {
        label: `Q${String(i + 1).padStart(2, '0')} ${r.question.trendName}`,
        rightText: r.isCorrect ? `○ ${gapStr}` : '💔 ライフ-1',
        hit: r.isCorrect,
        explanation: r.question.explanation,
        linkUrl: r.question.linkUrl,
        linkLabel: r.question.linkLabel,
        sourceOrg: r.question.sourceOrg,
      };
    }),
  };
}

export function evaluateTop30(checkedRanks: Set<number>, nickname: string): DiagnosisResult {
  const totalCount = TOP30_RANKING.length;
  const checkedItems = TOP30_RANKING.filter((_, idx) => checkedRanks.has(idx));
  const scoreCount = checkedItems.length;

  const purity = Math.min(100, Math.round((scoreCount / 22) * 100));
  const deviation = calcDeviation(purity);
  const trendEraLabel = calcTrendEraLabel(purity);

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

  let seed = 0;
  TOP30_RANKING.forEach((item, idx) => {
    axisTotal[item.axis] += 1;
    if (checkedRanks.has(idx)) {
      axisEarned[item.axis] += 1;
      axisGapSum[item.axis] += Math.abs(item.gapPt ?? 5);
      seed += idx + 1;
    }
  });

  const axisScores = {} as Record<AxisKey, number>;
  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    axisScores[ax.key] = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : 0;
  }

  const profile = getRankProfile(purity, 'top30');
  const topAxis = pickTopAxis(axisScores, axisGapSum, seed);
  const kaiwai = pickKaiwai(purity, scoreCount, topAxis);
  const archetype = resolveArchetype(purity, scoreCount, topAxis, seed);
  const gapItems = checkedItems.filter((x) => (x.gapPt ?? 0) > 0);
  const avgGapCleared =
    gapItems.length > 0
      ? Number((gapItems.reduce((s, x) => s + (x.gapPt ?? 0), 0) / gapItems.length).toFixed(1))
      : 0;

  // Build comment strictly from ACTUALLY CHECKED TOP30 items (zero mismatch!)
  const topPickedNames = [...checkedItems]
    .sort((a, b) => (b.gapPt ?? 0) - (a.gapPt ?? 0))
    .slice(0, 3)
    .map((x) => `「${x.name}」`);

  const top30Comment =
    scoreCount === 0
      ? 'TOP30の中から選んだ項目は0個！ショート動画やSNSの荒波から一番遠い、奇跡の健康脳の持ち主です。下の図鑑で2026年の流行をひと通り覗いてみよう！'
      : `あなたが選んだ${topPickedNames.join('・')}などを中心に、TOP30中${scoreCount}個をキャッチアップ！${archetype.bio}`;

  const top30Condition =
    scoreCount === 0
      ? 'まずはTOP30の1〜3位（ドパガキ・M!LK・もっちゅりん）を図鑑でチェックすること'
      : `選んだ${topPickedNames[0]}を今月中に友達との会話へ1回以上混ぜること`;

  const sortedForReceipt = [...TOP30_RANKING]
    .map((item, idx) => ({ item, hit: checkedRanks.has(idx) }))
    .sort((a, b) => Number(b.hit) - Number(a.hit) || (b.item.gapPt ?? 0) - (a.item.gapPt ?? 0))
    .slice(0, 10);

  const passed = scoreCount >= 12;
  const viralHook =
    scoreCount >= 24
      ? `TOP30中${scoreCount}個知っててガチ現役すぎ🔥`
      : scoreCount === 0
        ? `30個中0個で完全な健康脳だった😇`
        : `TOP30中 ${scoreCount}/30個 知ってた！`;

  return {
    mode: 'top30',
    nickname: nickname.trim().slice(0, 14) || '名無しのZ民',
    purity,
    deviation,
    trendEraLabel,
    scoreCount,
    totalCount,
    passed,
    viralHook,
    speedBonusPct: 0,
    ...profile,
    title: archetype.name,
    subtitle: archetype.tagline,
    comment: top30Comment,
    licenseCondition: top30Condition,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: `${archetype.bestPartnerName}（${archetype.bestPartnerCode}）`,
    frenemyMatch: archetype.frenemyName,
    archetype,
    axisScores,
    avgGapCleared,
    receiptItems: sortedForReceipt.map(({ item, hit }) => ({
      label: `#${String(item.rank).padStart(2, '0')} ${item.name}`,
      rightText: hit ? `✓ ${item.genZRate}%` : '—  未選択',
      hit,
      explanation: item.shortDesc,
    })),
  };
}

export function buildChallengeUrl(result: DiagnosisResult): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('ch', result.nickname.slice(0, 14));
  url.searchParams.set('p', String(result.purity));
  url.searchParams.set('m', result.mode);
  if (result.mode === 'survival' && typeof result.survivalStreak === 'number') {
    url.searchParams.set('s', String(result.survivalStreak));
  }
  return url.toString();
}

export function parseChallengeFromUrl(): ChallengeData | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawName = params.get('ch');
    const rawP = params.get('p');
    const rawM = params.get('m');
    const rawS = params.get('s');
    if (!rawName || rawName.trim() === '' || rawP === null || rawP.trim() === '') return null;
    const pNum = Number(rawP);
    if (!Number.isFinite(pNum)) return null;

    const purity = Math.round(Math.min(100, Math.max(0, pNum)));
    const mode: PlayMode =
      rawM === 'hard' || rawM === 'top30' || rawM === 'daily' || rawM === 'survival' ? rawM : 'standard';
    const survivalStreak =
      mode === 'survival' && rawS !== null && Number.isFinite(Number(rawS))
        ? Math.max(0, Math.min(120, Math.round(Number(rawS))))
        : undefined;
    const derived =
      mode === 'survival' && typeof survivalStreak === 'number'
        ? getSurvivalRankProfile(survivalStreak)
        : getRankProfile(purity, mode);

    return {
      name: rawName.trim().slice(0, 14),
      purity,
      grade: derived.grade,
      trendEraLabel: calcTrendEraLabel(purity),
      mode,
      survivalStreak,
    };
  } catch {
    return null;
  }
}

export type ShareCopyStyle = 'viral' | 'roast' | 'challenge' | 'archetype';

export interface ShareCopyPresetMeta {
  id: ShareCopyStyle;
  label: string;
  emoji: string;
}

export const SHARE_COPY_PRESETS: ShareCopyPresetMeta[] = [
  { id: 'viral', label: '王道・煽り', emoji: '🔥' },
  { id: 'roast', label: 'ツッコミ待ち', emoji: '😇' },
  { id: 'challenge', label: '友達に挑戦状', emoji: '⚔️' },
  { id: 'archetype', label: '相性募集', emoji: '💘' },
];

export function buildShareText(
  result: DiagnosisResult,
  challenge?: ChallengeData | null,
  style: ShareCopyStyle = 'viral',
  level = 1
): string {
  const header =
    result.mode === 'survival'
      ? '【Z世代検定2026｜🔥サバイバル】'
      : result.mode === 'hard'
        ? '【Z世代検定2026｜裏・激ムズ】'
        : result.mode === 'daily'
          ? '【Z世代検定2026｜今日の10問】'
          : result.mode === 'top30'
            ? '【Z世代検定2026｜TOP30】'
            : '【Z世代検定2026】';

  const lvTag = `Lv.${level}`;
  const missed = [...result.receiptItems].reverse().find((r) => !r.hit);
  const missedWord = missed ? missed.label.replace(/^Q\d+\s+/, '') : null;

  if (result.mode === 'survival') {
    const cleared = result.survivalStreak ?? result.scoreCount;
    if (style === 'roast') {
      const missLine = missedWord
        ? `「${missedWord}」でライフ0になって無事滅😇`
        : `${cleared}問突破で撤退したｗ`;
      return [
        `全120問エンドレスサバイバル挑んだら【${cleared}問突破】だったｗ`,
        `${missLine}（${result.grade}・${lvTag}）`,
        `みんな何問まで耐えられる？👇`,
        `#Z世代検定2026`,
      ].join('\n');
    }
    if (style === 'challenge') {
      return [
        `ライフ3・全120問サバイバルで【${cleared}問突破】した🔥`,
        `私の記録超えられたら真のZ世代認定⚔️`,
        `${lvTag} [${result.archetype.code}] ${result.archetype.name}`,
        `挑戦状から勝負待ってます👇`,
        `#Z世代検定2026`,
      ].join('\n');
    }
    if (style === 'archetype') {
      return [
        `Z世代サバイバル【${cleared}問突破】＆タイプは [${result.archetype.code}] ${result.archetype.name} でした🪪`,
        `相性◎は「${result.archetype.bestPartnerName}」らしい！周りにいる？👀`,
        `最大${result.maxCombo ?? cleared}連続正解（${lvTag}）`,
        `みんなも限界に挑んでみて👇`,
        `#Z世代検定2026`,
      ].join('\n');
    }
    return [
      `${header} 🔥${cleared}問突破！（${lvTag}）`,
      `称号：${result.grade} ／ [${result.archetype.code}] ${result.archetype.name}`,
      result.viralHook,
      `誰かこの記録超えてみて👇`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  // VS challenge reply overrides default when challenger exists and style is viral/challenge
  if (challenge && (style === 'viral' || style === 'challenge')) {
    const diff = result.purity - challenge.purity;
    const vsLine =
      diff > 0
        ? `⚔️ ${challenge.name}(${challenge.purity}%)を+${diff}%差で撃破して滅🔥`
        : diff === 0
          ? `⚔️ ${challenge.name}(${challenge.purity}%)と完全ドロー！`
          : `💀 ${challenge.name}(${challenge.purity}%)に${Math.abs(diff)}%差で敗北…`;

    return [
      header,
      vsLine,
      `${lvTag} [${result.archetype.code}] ${result.archetype.name}（純度${result.purity}%）`,
      `次は誰が挑戦する？👇`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  if (style === 'roast') {
    const line = missedWord
      ? `「${missedWord}」が分からなくて無事滅😇`
      : result.passed
        ? `全問わかりすぎて逆にスマホ見すぎ疑惑ｗ`
        : `2026年の流行ぜんぜん分からんくて健康脳確定したｗ`;
    return [
      `え、待って。Z世代検定やったら【${result.archetype.name}】だったんだけど合ってる？ｗ`,
      `${line}（純度${result.purity}%・${lvTag}）`,
      `フォロワーみんな何タイプだった？👇`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  if (style === 'challenge') {
    const targetCta =
      result.purity >= 70
        ? `私の記録【純度${result.purity}%／${result.grade}】超えたら勝ち⚔️`
        : `この記録【純度${result.purity}%】なら余裕で勝てるはず…？⚔️`;
    return [
      `友達にマウント取りたい人これやってみて🔥`,
      `${targetCta}`,
      `${lvTag} [${result.archetype.code}] ${result.archetype.name}`,
      `挑戦状から勝負待ってます👇`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  if (style === 'archetype') {
    return [
      `私の2026年Z世代タイプは [${result.archetype.code}] ${result.archetype.name} でした🪪`,
      `相性◎は「${result.archetype.bestPartnerName}」らしいんだけど周りにいる？👀`,
      `純度${result.purity}%・偏差値${result.deviation}（${lvTag}）`,
      `みんなも診断して教えて👇`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  // Default: 'viral' (王道・煽り)
  const passLabel = result.passed ? '🎉合格' : '💀不合格';
  const ctaLine =
    result.purity < 35
      ? '逆にあなたは何問わかる？👇'
      : result.purity >= 85
        ? 'この記録、超えられる猛者いる？👇'
        : 'みんなは何%だった？👇';

  return [
    `${header} ${passLabel}（${lvTag}）`,
    `[${result.archetype.code}] ${result.archetype.name}（純度${result.purity}%／偏差値${result.deviation}）`,
    result.viralHook,
    ctaLine,
    `#Z世代検定2026`,
  ].join('\n');
}

export function buildStoryCaption(result: DiagnosisResult, level = 1): string {
  const missed = [...result.receiptItems].reverse().find((r) => !r.hit);
  const missedWord = missed ? missed.label.replace(/^Q\d+\s+/, '') : null;
  if (result.mode === 'survival') {
    const cleared = result.survivalStreak ?? result.scoreCount;
    const hook = missedWord
      ? `「${missedWord}」でライフ0になったｗ みんな何問いける？`
      : `全120問サバイバルで${cleared}問突破🔥 超えてみて！`;
    return `Z世代サバイバル（ライフ3）で【${cleared}問突破】した🔥（Lv.${level}）\n${hook}\nリンクから挑戦できるよ👇\n#Z世代検定2026`;
  }
  const hook = missedWord
    ? `「${missedWord}」で撃沈したｗ みんな分かる？`
    : result.passed
      ? `純度${result.purity}%で合格🔥 超えてみて！`
      : `健康脳バレた😇 みんなもやってみて！`;
  return `Z世代検定2026やったら [${result.archetype.code}] ${result.archetype.name}（Lv.${level}）だった🪪✨\n${hook}\nリンクから1分で診断できるよ👇\n#Z世代検定2026`;
}
