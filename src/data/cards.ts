import { AXES, TOP30_RANKING, Top30Item } from './rankings';

export type Rarity = 'LR' | 'UR' | 'SSR' | 'SR' | 'R';

export interface RarityMeta {
  id: Rarity;
  label: string;
  ratePct: number;
  dupeRefundPts: number;
  frameBg: string;
  badgeBg: string;
  badgeText: string;
  glowColor: string;
  equipEffectShort: string;
  equipEffectDesc: string;
}

/**
 * レアリティ区分＆排出率はランキング順位・世代差をもとにした本アプリ独自のゲーム設計
 */
export const RARITY_META: Record<Rarity, RarityMeta> = {
  LR: {
    id: 'LR',
    label: 'LR LEGEND',
    ratePct: 5,
    dupeRefundPts: 15,
    frameBg: 'linear-gradient(135deg, #FF3B8D 0%, #FDE68A 35%, #4ADEAA 68%, #67E8F9 100%)',
    badgeBg: '#121A18',
    badgeText: '#FDE68A',
    glowColor: 'rgba(255, 59, 141, 0.45)',
    equipEffectShort: '🌈 虹ホロ枠＋ステッカー',
    equipEffectDesc: '免許証＆9:16カードの外枠が虹ホログラムになり、写真枠に推しステッカーが付きます',
  },
  UR: {
    id: 'UR',
    label: 'UR ULTRA',
    ratePct: 12,
    dupeRefundPts: 10,
    frameBg: 'linear-gradient(135deg, #FDE68A 0%, #F59E0B 50%, #FEF3C7 100%)',
    badgeBg: '#121A18',
    badgeText: '#FDE68A',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    equipEffectShort: '✨ 金箔枠＋ステッカー',
    equipEffectDesc: '免許証＆9:16カードの外枠がゴールド箔になり、写真枠に推しステッカーが付きます',
  },
  SSR: {
    id: 'SSR',
    label: 'SSR SUPER',
    ratePct: 23,
    dupeRefundPts: 7,
    frameBg: 'linear-gradient(135deg, #FF5EA8 0%, #9D4EDD 55%, #67E8F9 100%)',
    badgeBg: '#D61F6E',
    badgeText: '#FFFFFF',
    glowColor: 'rgba(214, 31, 110, 0.36)',
    equipEffectShort: '💜 キラ写真ステッカー',
    equipEffectDesc: '免許証の写真枠＆9:16カードにキラキラの推しステッカーが付きます',
  },
  SR: {
    id: 'SR',
    label: 'SR RARE+',
    ratePct: 30,
    dupeRefundPts: 5,
    frameBg: 'linear-gradient(135deg, #6EE7B7 0%, #10B981 100%)',
    badgeBg: '#047857',
    badgeText: '#FFFFFF',
    glowColor: 'rgba(16, 185, 129, 0.32)',
    equipEffectShort: '💚 ミントステッカー',
    equipEffectDesc: '免許証の写真枠＆9:16カードにミント色の推しステッカーが付きます',
  },
  R: {
    id: 'R',
    label: 'R TREND',
    ratePct: 30,
    dupeRefundPts: 3,
    frameBg: 'linear-gradient(135deg, #E0F7FA 0%, #A5F3FC 100%)',
    badgeBg: '#121A18',
    badgeText: '#FFFFFF',
    glowColor: 'rgba(0, 212, 255, 0.25)',
    equipEffectShort: '🎴 写真ステッカー',
    equipEffectDesc: '免許証の写真枠＆9:16カードに推しトレンドのステッカーが付きます',
  },
};

export interface TrendCard {
  id: string;
  cardNo: number; // 通し番号 1〜30（順位タイによる欠番誤認を防止！）
  rankDisplay: string; // 例: "19位タイ"
  item: Top30Item;
  rarity: Rarity;
  emoji: string;
  accentHex: string;
  axisLabel: string;
  serial: string;
}

const LR_NAMES = new Set(['ドパガキ', 'フレネミー', '〇〇すぎて滅', '堀大輔']);
const UR_NAMES = new Set([
  'M!LK',
  'もっちゅりん',
  'VIVANT',
  '爆裂愛してる',
  'ドパガキ用動画',
  'トモダチコレクション わくわく生活',
  '21歳キャバ嬢vlog',
  "It's Me",
]);

function assignRarity(item: Top30Item): Rarity {
  if (LR_NAMES.has(item.name)) return 'LR';
  if (UR_NAMES.has(item.name)) return 'UR';
  if (item.rank <= 16) return 'SSR';
  if (item.rank <= 24) return 'SR';
  return 'R';
}

// ヤニねこ等、若年層向け配慮で絵柄をマイルド＆ポップに統一
const CUSTOM_EMOJI: Record<string, string> = {
  ドパガキ: '⚡',
  'M!LK': '🥛',
  もっちゅりん: '🍩',
  VIVANT: '🏜️',
  フレネミー: '🎭',
  '〇〇すぎて滅': '💥',
  爆裂愛してる: '❤️‍🔥',
  夜の踊り子: '🚣',
  '映画ちいかわ 人魚の島のひみつ': '🧜',
  堀大輔: '⏰',
  'ほんまやで☆なんでやねん☆しらんけど': '🕺',
  嵐: '🌪️',
  モナキ: '🎤',
  別班: '🕶️',
  'トモダチコレクション わくわく生活': '🏠',
  ちいかわボンボンドロップシール: '🍬',
  ドパガキ用動画: '⏩',
  'ぽこ あ ポケモン': '🐾',
  '三浦璃来・木原龍一': '⛸️',
  'Yes! 東京': '🗼',
  ヤニねこ: '🐱',
  "It's Me": '💫',
  モモンガ: '☁️',
  セイレーン: '🐚',
  めっちゃカメレオン: '🦎',
  '21歳キャバ嬢vlog': '🥂',
  パペットスンスン: '🧸',
  レゼ: '💣',
  'トイ・ストーリー 5': '🤠',
  ONICHA: '🍵',
};

const RANK_COUNTS = TOP30_RANKING.reduce<Record<number, number>>((acc, item) => {
  acc[item.rank] = (acc[item.rank] ?? 0) + 1;
  return acc;
}, {});

export const TREND_CARDS: TrendCard[] = TOP30_RANKING.map((item, idx) => {
  const ax = AXES.find((a) => a.key === item.axis);
  const isTie = (RANK_COUNTS[item.rank] ?? 1) > 1;
  return {
    id: `card-${idx + 1}`,
    cardNo: idx + 1,
    rankDisplay: isTie ? `${item.rank}位タイ` : `${item.rank}位`,
    item,
    rarity: assignRarity(item),
    emoji: CUSTOM_EMOJI[item.name] ?? ax?.emoji ?? '✨',
    accentHex: ax?.color ?? '#00D4FF',
    axisLabel: ax?.shortLabel ?? 'トレンド',
    serial: `No.${String(idx + 1).padStart(2, '0')}`,
  };
});

export function findCardIdByTrendName(name: string): string | null {
  const normalized = name.toLowerCase();
  const hit = TREND_CARDS.find(
    (c) =>
      normalized.includes(c.item.name.toLowerCase()) ||
      c.item.name.toLowerCase().includes(normalized)
  );
  return hit ? hit.id : null;
}

const RARITY_ORDER: Rarity[] = ['LR', 'UR', 'SSR', 'SR', 'R'];

function rollRarity(): Rarity {
  const r = Math.random() * 100;
  let acc = 0;
  for (const key of RARITY_ORDER) {
    acc += RARITY_META[key].ratePct;
    if (r < acc) return key;
  }
  return 'R';
}

export function drawRandomCards(count: number, guaranteedNewFrom?: Set<string>): TrendCard[] {
  const results: TrendCard[] = [];
  const tempOwned = new Set(guaranteedNewFrom ?? []);

  for (let i = 0; i < count; i++) {
    if (guaranteedNewFrom && i === 0) {
      const unowned = TREND_CARDS.filter((c) => !tempOwned.has(c.id));
      if (unowned.length > 0) {
        const pick = unowned[Math.floor(Math.random() * unowned.length)];
        tempOwned.add(pick.id);
        results.push(pick);
        continue;
      }
    }

    const rarity = rollRarity();
    const pool = TREND_CARDS.filter((c) => c.rarity === rarity);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? TREND_CARDS[0];
    tempOwned.add(pick.id);
    results.push(pick);
  }

  return results;
}

export function getHighestRarity(cards: TrendCard[]): Rarity {
  for (const r of RARITY_ORDER) {
    if (cards.some((c) => c.rarity === r)) return r;
  }
  return 'R';
}
