import { AXES, AxisKey, TOP30_RANKING } from '../data/rankings';
import { QuizQuestion } from '../data/questions';

export interface AnswerRecord {
  question: QuizQuestion;
  selectedIndex: number; // -1 if timeout
  isCorrect: boolean;
  timeRemaining?: number;
}

export interface DiagnosisResult {
  mode: 'standard' | 'hard' | 'top30';
  nickname: string;
  purity: number; // 0 - 100
  mentalAge: number; // 15 - 58
  deviation: number; // 35 - 79
  scoreCount: number;
  totalCount: number;
  grade: string;
  gradeColor: string;
  gradeEmoji: string;
  title: string;
  subtitle: string;
  comment: string;
  licenseCondition: string;
  kaiwaiName: string;
  kaiwaiEmoji: string;
  bestMatch: string;
  frenemyMatch: string;
  axisScores: Record<AxisKey, number>; // 0 - 100
  avgGapCleared: number;
  receiptItems: Array<{
    label: string;
    rightText: string;
    hit: boolean;
  }>;
}

export interface ChallengeData {
  name: string;
  purity: number;
  grade: string;
  mentalAge: number;
  mode: 'standard' | 'hard' | 'top30';
}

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

function getRankProfile(purity: number, mode: 'standard' | 'hard' | 'top30') {
  const hardBoost = mode === 'hard' ? '【裏】' : '';
  if (purity >= 90) {
    return {
      grade: `${hardBoost}特級Z世代`,
      gradeColor: '#FF2E93',
      gradeEmoji: '👑',
      title: '特級ドパガキ・アルゴリズムの申し子',
      subtitle: '令和2026年のトレンド、全部あんたが作った？',
      comment:
        '上世代認知1.4%の壁すら余裕で貫通。もはやTikTokのおすすめ欄より情報スピードが速い生粋のZ世代ネイティブ。今すぐスマホを置いて深呼吸してもいいレベル。',
      licenseCondition: '通常速度の動画視聴は3秒で離脱／『〇〇すぎて滅』を1日3回以上使用すること',
    };
  }
  if (purity >= 72) {
    return {
      grade: `${hardBoost}1級Z世代`,
      gradeColor: '#00C853',
      gradeEmoji: '🔥',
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
      gradeColor: '#00A8E8',
      gradeEmoji: '⚡',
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
      gradeColor: '#FF9F1C',
      gradeEmoji: '🌀',
      title: 'ジェネレーションギャップ体感勢',
      subtitle: '「ドパガキって何？」が口癖になり始めた頃',
      comment:
        'VIVANTやミスドなどテレビ・世間一般のヒットは分かるけど、TikTok切り抜き発のワードで一気に差がつく典型的な“上世代ボーダー”。今日ここで全部アップデートしよう！',
      licenseCondition: '「クイヤ」について聞かれても絶対に知ったかぶりしないこと',
    };
  }
  return {
    grade: `${hardBoost}健康脳（化石級）`,
    gradeColor: '#7B2CBF',
    gradeEmoji: '🦕',
    title: 'デジタルデトックス完了・伝説の健康脳',
    subtitle: 'ショート動画に脳を焼かれていない奇跡の人間',
    comment:
      'Z世代トレンド純度は低め…だが裏を返せば「2時間映画を倍速なしで最後まで観られる」超貴重な健康脳の持ち主！SNSの荒波から最も遠い聖域に生きています。',
    licenseCondition: '倍速視聴禁止／まずは『もっちゅりん』を食べながら復習すること',
  };
}

export function evaluateQuiz(
  records: AnswerRecord[],
  mode: 'standard' | 'hard',
  nickname: string
): DiagnosisResult {
  const totalCount = records.length;
  const scoreCount = records.filter((r) => r.isCorrect).length;

  // Weighted purity: high-gap questions & speed bonus reward slightly more
  let earnedWeight = 0;
  let maxWeight = 0;
  let clearedGapSum = 0;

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

  for (const r of records) {
    const gapFactor = 1 + Math.max(0, r.question.gapPt) / 35;
    const w = gapFactor;
    maxWeight += w;
    axisTotal[r.question.axis] += 1;
    if (r.isCorrect) {
      earnedWeight += w;
      clearedGapSum += Math.max(0, r.question.gapPt);
      axisEarned[r.question.axis] += 1;
    }
  }

  const rawRatio = maxWeight > 0 ? earnedWeight / maxWeight : 0;
  const purity = Math.round(Math.min(100, Math.max(0, rawRatio * 100)));
  const mentalAge = Math.round(52 - (purity / 100) * 35); // 100% -> 17歳, 0% -> 52歳
  const deviation = Math.round(36 + (purity / 100) * 42); // 36 ~ 78

  const axisScores = {} as Record<AxisKey, number>;
  let topAxis: AxisKey = 'slang';
  let topAxisScore = -1;

  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    const score = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : Math.round(purity * 0.8);
    axisScores[ax.key] = score;
    if (score > topAxisScore) {
      topAxisScore = score;
      topAxis = ax.key;
    }
  }

  const profile = getRankProfile(purity, mode);
  const kaiwai = KAIWAI_MAP[topAxis];
  const avgGapCleared = scoreCount > 0 ? Number((clearedGapSum / scoreCount).toFixed(1)) : 0;

  return {
    mode,
    nickname: nickname.trim() || '名無しのZ民',
    purity,
    mentalAge,
    deviation,
    scoreCount,
    totalCount,
    ...profile,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: kaiwai.best,
    frenemyMatch: kaiwai.frenemy,
    axisScores,
    avgGapCleared,
    receiptItems: records.map((r, i) => ({
      label: `Q${String(i + 1).padStart(2, '0')} ${r.question.trendName}`,
      rightText: r.isCorrect ? `○ +${Math.max(0, r.question.gapPt).toFixed(1)}pt` : '×  0.0pt',
      hit: r.isCorrect,
    })),
  };
}

export function evaluateTop30(checkedRanks: Set<number>, nickname: string): DiagnosisResult {
  const totalCount = TOP30_RANKING.length;
  const checkedItems = TOP30_RANKING.filter((_, idx) => checkedRanks.has(idx));
  const scoreCount = checkedItems.length;

  // In reality, even Gen Z respondents pick ~8-18 items out of 30; calibrate generously so 20+ feels god-tier!
  const purity = Math.min(100, Math.round((scoreCount / 22) * 100));
  const mentalAge = Math.round(52 - (purity / 100) * 35);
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

  TOP30_RANKING.forEach((item, idx) => {
    axisTotal[item.axis] += 1;
    if (checkedRanks.has(idx)) {
      axisEarned[item.axis] += 1;
    }
  });

  const axisScores = {} as Record<AxisKey, number>;
  let topAxis: AxisKey = 'oshi';
  let topAxisScore = -1;
  for (const ax of AXES) {
    const t = axisTotal[ax.key];
    const score = t > 0 ? Math.round((axisEarned[ax.key] / t) * 100) : 0;
    axisScores[ax.key] = score;
    if (score > topAxisScore) {
      topAxisScore = score;
      topAxis = ax.key;
    }
  }

  const profile = getRankProfile(purity, 'top30');
  const kaiwai = KAIWAI_MAP[topAxis];
  const gapItems = checkedItems.filter((x) => (x.gapPt ?? 0) > 0);
  const avgGapCleared =
    gapItems.length > 0
      ? Number((gapItems.reduce((s, x) => s + (x.gapPt ?? 0), 0) / gapItems.length).toFixed(1))
      : 0;

  // Pick top 10 representative items for receipt (prioritize highest gap checked items)
  const sortedForReceipt = [...TOP30_RANKING]
    .map((item, idx) => ({ item, hit: checkedRanks.has(idx) }))
    .sort((a, b) => Number(b.hit) - Number(a.hit) || (b.item.gapPt ?? 0) - (a.item.gapPt ?? 0))
    .slice(0, 10);

  return {
    mode: 'top30',
    nickname: nickname.trim() || '名無しのZ民',
    purity,
    mentalAge,
    deviation,
    scoreCount,
    totalCount,
    ...profile,
    kaiwaiName: kaiwai.name,
    kaiwaiEmoji: kaiwai.emoji,
    bestMatch: kaiwai.best,
    frenemyMatch: kaiwai.frenemy,
    axisScores,
    avgGapCleared,
    receiptItems: sortedForReceipt.map(({ item, hit }) => ({
      label: `#${String(item.rank).padStart(2, '0')} ${item.name}`,
      rightText: hit ? `✓ ${item.genZRate}%` : '—  未体験',
      hit,
    })),
  };
}

export function buildChallengeUrl(result: DiagnosisResult): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('ch', result.nickname);
  url.searchParams.set('p', String(result.purity));
  url.searchParams.set('g', result.grade);
  url.searchParams.set('a', String(result.mentalAge));
  url.searchParams.set('m', result.mode);
  return url.toString();
}

export function parseChallengeFromUrl(): ChallengeData | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const name = params.get('ch');
    const p = Number(params.get('p'));
    const grade = params.get('g');
    const a = Number(params.get('a'));
    const m = params.get('m') as 'standard' | 'hard' | 'top30' | null;
    if (!name || Number.isNaN(p) || !grade || Number.isNaN(a)) return null;
    return {
      name: name.slice(0, 16),
      purity: Math.min(100, Math.max(0, p)),
      grade: grade.slice(0, 16),
      mentalAge: Math.min(99, Math.max(10, a)),
      mode: m === 'hard' || m === 'top30' ? m : 'standard',
    };
  } catch {
    return null;
  }
}

export function buildShareText(result: DiagnosisResult): string {
  const modeLabel =
    result.mode === 'hard'
      ? '【裏・激ムズ】Z世代検定2026'
      : result.mode === 'top30'
        ? 'Z世代TOP30チェッカー2026'
        : 'Z世代検定2026';

  return [
    `【${modeLabel}】結果発表✨`,
    `🪪 認定：${result.gradeEmoji} ${result.grade}（${result.title}）`,
    `📊 Z世代純度：${result.purity}% ／ 脳内年齢：${result.mentalAge}歳（偏差値${result.deviation}）`,
    `🏷️ 界隈：${result.kaiwaiEmoji} ${result.kaiwaiName}`,
    `📝 免許条件：${result.licenseCondition}`,
    ``,
    `あなたは俺の記録を超えられる？👇`,
    `#Z世代検定2026 #ドパガキ判定 #Z世代トレンド2026`,
  ].join('\n');
}
