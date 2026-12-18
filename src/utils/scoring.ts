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
}

export interface DiagnosisResult {
  mode: PlayMode;
  nickname: string;
  purity: number; // 0 - 100
  mentalAge: number; // 15 - 58
  deviation: number; // 35 - 79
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
}

export interface ChallengeData {
  name: string;
  purity: number;
  grade: string;
  mentalAge: number;
  mode: PlayMode;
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
  top30: 'TOP30チェッカー',
};

const KAIWAI_MAP: Record<AxisKey, { name: string; emoji: string; best: string; frenemy: string }> = {
  slang: {
    name: '構文・スラング界隈',
    emoji: '🗣️',
    best: 'TikTok倍速沼界隈',
    frenemy: '定時で帰るスズキタゴサク',
  },
  tiktok: {
    name: 'TikTok倍速沼界隈',
    emoji: '📱',
    best: '構文・スラング界隈',
    frenemy: '通常速度で映画を見る健康脳',
  },
  oshi: {
    name: '爆裂推し活界隈',
    emoji: '✨',
    best: 'バズ食＆盛れ美容界隈',
    frenemy: 'チケット倍率を上げる同担',
  },
  lifestyle: {
    name: 'バズ食＆盛れ美容界隈',
    emoji: '🍩',
    best: '爆裂推し活界隈',
    frenemy: 'もっちゅりんを買い占める転売ヤー',
  },
  subculture: {
    name: '深夜アングラ＆ゲーム界隈',
    emoji: '🎮',
    best: 'TikTok倍速沼界隈',
    frenemy: '早寝早起きのショートスリーパー',
  },
};

export function calcMentalAge(purity: number): number {
  return Math.round(52 - (purity / 100) * 35); // 100% -> 17歳, 0% -> 52歳
}

export function getRankProfile(purity: number, mode: PlayMode) {
  const hardBoost = mode === 'hard' ? '【裏】' : '';
  if (purity >= 90) {
    return {
      grade: `${hardBoost}特級Z世代`,
      gradeColor: '#C80064',
      gradeTextColor: '#FFFFFF',
      gradeEmoji: '👑',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
      title: '特級ドパガキ・アルゴリズムの申し子',
      subtitle: '令和2026年のトレンド、全部あなたが作った？',
      comment:
        '上世代認知1.4%の壁すら余裕で貫通。もはやTikTokのおすすめ欄より情報スピードが速い生粋のZ世代ネイティブ。今すぐスマホを置いて深呼吸してもいいレベル！',
      licenseCondition: '通常速度の動画視聴は3秒で離脱／『〇〇すぎて滅』を1日3回以上使用すること',
    };
  }
  if (purity >= 72) {
    return {
      grade: `${hardBoost}1級Z世代`,
      gradeColor: '#00C853',
      gradeTextColor: '#141414',
      gradeEmoji: '🔥',
      licenseTier: 'gold' as LicenseTier,
      licenseTierLabel: '優良ゴールド免許',
      title: 'バズ最前線・タイムラインの支配者',
      subtitle: '流行語も推し活もガチで外さない現役感',
      comment:
        'SNSの流行をほぼリアルタイムで回収できている超優秀なZ世代感覚！友達との会話で「それ知ってる！」が止まらないタイプ。フレネミー検知レーダーも高精度。',
      licenseCondition: 'フレネミーを検知次第ただちにミュート／新作スイーツは発売週に確保',
    };
  }
  if (purity >= 52) {
    return {
      grade: `${hardBoost}2級Z世代`,
      gradeColor: '#00D4FF',
      gradeTextColor: '#141414',
      gradeEmoji: '⚡',
      licenseTier: 'blue' as LicenseTier,
      licenseTierLabel: '一般ブルー免許',
      title: 'ギリ現役・界隈特化型ウォッチャー',
      subtitle: '自分の推し界隈は強いが、他界隈にギャップあり',
      comment:
        'メジャーなトレンドはしっかり押さえつつ、TikTok深層部のカオスなミームには少し距離を置いているバランス型。実は一番メンタルが健全なゾーンかも？',
      licenseCondition: '知らない構文が出たら知ったかぶりせずChatGPT構文で切り返すこと',
    };
  }
  if (purity >= 32) {
    return {
      grade: `${hardBoost}3級（上世代境界）`,
      gradeColor: '#FFE600',
      gradeTextColor: '#141414',
      gradeEmoji: '🔰',
      licenseTier: 'green' as LicenseTier,
      licenseTierLabel: '初回グリーン免許',
      title: 'ジェネレーションギャップ体感勢',
      subtitle: '「ドパガキって何？」が口癖になり始めた頃',
      comment:
        'VIVANTやミスドなど世間一般のヒットは分かるけど、TikTok切り抜き発のワードで一気に差がつく“上世代ボーダー”。下の図鑑で今日ぜんぶアップデートしよう！',
      licenseCondition: '「クイヤ」について聞かれても絶対に知ったかぶりしないこと',
    };
  }
  return {
    grade: `${hardBoost}健康脳（化石級）`,
    gradeColor: '#6D28D9',
    gradeTextColor: '#FFFFFF',
    gradeEmoji: '🦕',
    licenseTier: 'fossil' as LicenseTier,
    licenseTierLabel: '免許返納・健康脳',
    title: 'デジタルデトックス完了・伝説の健康脳',
    subtitle: 'ショート動画に脳を焼かれていない奇跡の人間',
    comment:
      'Z世代トレンド純度は低め…だが裏を返せば「2時間映画を倍速なしで最後まで観られる」超貴重な健康脳の持ち主！SNSの荒波から最も遠い聖域に生きています。',
    licenseCondition: '倍速視聴禁止／まずは『もっちゅりん』を食べながら復習すること',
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

function pickKaiwai(
  purity: number,
  scoreCount: number,
  topAxis: AxisKey
) {
  if (scoreCount === 0 || purity < 25) {
    return {
      name: '未開拓・健康脳界隈',
      emoji: '🌿',
      best: '早寝早起きデジタルデトックス界隈',
      frenemy: '2倍速動画ヘビーユーザーのドパガキ',
    };
  }
  if (purity === 100) {
    return {
      name: '全界隈マスター（アルゴリズム本体）',
      emoji: '👑',
      best: '2026年トレンド最前線',
      frenemy: 'スマホ通信制限（128kbps）',
    };
  }
  return KAIWAI_MAP[topAxis];
}

export function evaluateQuiz(
  records: AnswerRecord[],
  mode: 'standard' | 'hard',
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
    const gapFactor = 1 + Math.max(0, r.question.gapPt) / 35;
    maxWeight += gapFactor;
    axisTotal[r.question.axis] += 1;
    if (r.isCorrect) {
      earnedWeight += gapFactor;
      clearedGapSum += Math.max(0, r.question.gapPt);
      axisEarned[r.question.axis] += 1;
      axisGapSum[r.question.axis] += Math.abs(r.question.gapPt);
      patternSeed += (idx + 3) * 7;
      if (r.question.timeLimitSec && typeof r.timeRemaining === 'number' && r.timeRemaining >= 2.5) {
        speedBonusPct += 2;
      }
    }
  });

  const rawRatio = maxWeight > 0 ? earnedWeight / maxWeight : 0;
  const purity = Math.round(Math.min(100, Math.max(0, rawRatio * 100 + speedBonusPct)));
  const mentalAge = calcMentalAge(purity);
  const deviation = Math.round(36 + (purity / 100) * 42);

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
    .sort((a, b) => b.question.gapPt - a.question.gapPt)[0];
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
    mentalAge,
    deviation,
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
        r.question.gapPt < 0
          ? `逆GAP ${r.question.gapPt.toFixed(1)}pt`
          : `+${r.question.gapPt.toFixed(1)}pt`;
      return {
        label: `Q${String(i + 1).padStart(2, '0')} ${r.question.trendName}`,
        rightText: r.isCorrect ? `○ ${gapStr}` : '×  0.0pt',
        hit: r.isCorrect,
        explanation: r.question.explanation,
      };
    }),
  };
}

export function evaluateTop30(checkedRanks: Set<number>, nickname: string): DiagnosisResult {
  const totalCount = TOP30_RANKING.length;
  const checkedItems = TOP30_RANKING.filter((_, idx) => checkedRanks.has(idx));
  const scoreCount = checkedItems.length;

  const purity = Math.min(100, Math.round((scoreCount / 22) * 100));
  const mentalAge = calcMentalAge(purity);
  const deviation = Math.round(36 + (purity / 100) * 42);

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
    mentalAge,
    deviation,
    scoreCount,
    totalCount,
    passed,
    viralHook,
    speedBonusPct: 0,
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
    receiptItems: sortedForReceipt.map(({ item, hit }) => ({
      label: `#${String(item.rank).padStart(2, '0')} ${item.name}`,
      rightText: hit ? `✓ ${item.genZRate}%` : '—  未体験',
      hit,
      explanation: item.shortDesc,
    })),
  };
}

/**
 * 改ざん防止＆URL短縮のため ch / p / m の3パラメータのみエンコード
 */
export function buildChallengeUrl(result: DiagnosisResult): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('ch', result.nickname.slice(0, 14));
  url.searchParams.set('p', String(result.purity));
  url.searchParams.set('m', result.mode);
  return url.toString();
}

export function parseChallengeFromUrl(): ChallengeData | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawName = params.get('ch');
    const rawP = params.get('p');
    const rawM = params.get('m');
    if (!rawName || rawName.trim() === '' || rawP === null || rawP.trim() === '') return null;
    const pNum = Number(rawP);
    if (!Number.isFinite(pNum)) return null;

    const purity = Math.round(Math.min(100, Math.max(0, pNum)));
    const mode: PlayMode = rawM === 'hard' || rawM === 'top30' ? rawM : 'standard';
    const derived = getRankProfile(purity, mode);

    return {
      name: rawName.trim().slice(0, 14),
      purity,
      grade: derived.grade,
      mentalAge: calcMentalAge(purity),
      mode,
    };
  } catch {
    return null;
  }
}

/**
 * X無料枠（280ウェイト文字／URL23ウェイト込み）に確実に収まるシェアテキストを生成
 * 性別ニュートラル・二重括弧なし・ユーザーの感想余白25文字以上を確保
 */
export function buildShareText(result: DiagnosisResult, challenge?: ChallengeData | null): string {
  const header =
    result.mode === 'hard'
      ? '【Z世代検定2026｜裏・激ムズ】'
      : result.mode === 'top30'
        ? '【Z世代検定2026｜TOP30】'
        : '【Z世代検定2026】';

  if (challenge) {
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
      `${result.gradeEmoji} ${result.grade}（純度${result.purity}%／脳内${result.mentalAge}歳）`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  const passLabel = result.passed ? '🎉合格' : '💀不合格';

  if (result.purity < 32) {
    return [
      `${header} ${passLabel}`,
      `[${result.archetype.code}] ${result.archetype.name}（純度${result.purity}%／脳内${result.mentalAge}歳）`,
      result.viralHook,
      `逆にあなたは何問わかった？👇`,
      `#Z世代検定2026`,
    ].join('\n');
  }

  return [
    `${header} ${passLabel}`,
    `[${result.archetype.code}] ${result.archetype.name}（純度${result.purity}%／脳内${result.mentalAge}歳）`,
    result.viralHook,
    `この記録、超えられる？👇`,
    `#Z世代検定2026`,
  ].join('\n');
}
