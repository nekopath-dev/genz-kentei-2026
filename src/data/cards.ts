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
  嵐: '🌟',
  モナキ: '🎤',
  別班: '🕶️',
  'トモダチコレクション わくわく生活': '🏠',
  ちいかわボンボンドロップシール: '🍬',
  ドパガキ用動画: '⏩',
  'ぽこ あ ポケモン': '🐾',
  '三浦璃来・木原龍一': '⛸️',
  'Yes! 東京': '🗼',
  ヤニねこ: '🐱',
  "It's Me": '🎧',
  モモンガ: '🐹',
  セイレーン: '🐚',
  めっちゃカメレオン: '🦎',
  '21歳キャバ嬢vlog': '💄',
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

function normalizeCardMatchKey(s: string): string {
  return s.toLowerCase().replace(/\s+/g, '');
}

const CARDS_BY_LONGEST_NAME = [...TREND_CARDS].sort(
  (a, b) => normalizeCardMatchKey(b.item.name).length - normalizeCardMatchKey(a.item.name).length
);

/**
 * 問題ID単位の明示マッピング（部分一致の誤解放・2枚同時関連ワードを正確に制御）
 */
const QUESTION_CARD_OVERRIDES: Record<string, string[]> = {
  s14: ['card-4', 'card-14'], // 「別班 / VIVANT」→ VIVANT & 別班 の両方を解放可能に
  s101: [], // ニュース「今年の漢字『嵐』」はアイドル『嵐』カードではないため対象外
};

export function findCardIdByTrendName(name: string): string | null {
  const normalized = normalizeCardMatchKey(name);
  if (!normalized) return null;
  // 1. 完全一致を最優先（「ドパガキ用動画」が「ドパガキ」に吸われる事故を防止）
  const exact = TREND_CARDS.find((c) => normalizeCardMatchKey(c.item.name) === normalized);
  if (exact) return exact.id;
  // 2. 部分一致はカード名が長い順に照合
  const partial = CARDS_BY_LONGEST_NAME.find((c) => {
    const key = normalizeCardMatchKey(c.item.name);
    return normalized.includes(key) || key.includes(normalized);
  });
  return partial ? partial.id : null;
}

export function findCardIdsForQuestion(q: { id: string; mode: string; trendName: string }): string[] {
  if (Object.prototype.hasOwnProperty.call(QUESTION_CARD_OVERRIDES, q.id)) {
    return QUESTION_CARD_OVERRIDES[q.id];
  }
  if (q.mode === 'news') {
    return [];
  }
  const hit = findCardIdByTrendName(q.trendName);
  return hit ? [hit] : [];
}

const RARITY_ORDER: Rarity[] = ['LR', 'UR', 'SSR', 'SR', 'R'];
const SR_PLUS: Rarity[] = ['LR', 'UR', 'SSR', 'SR'];
const SSR_PLUS: Rarity[] = ['LR', 'UR', 'SSR'];

function rollRarity(minPool?: Rarity[]): Rarity {
  const candidates = minPool ?? RARITY_ORDER;
  const totalWeight = candidates.reduce((acc, k) => acc + RARITY_META[k].ratePct, 0);
  const r = Math.random() * totalWeight;
  let acc = 0;
  for (const key of candidates) {
    acc += RARITY_META[key].ratePct;
    if (r < acc) return key;
  }
  return candidates[candidates.length - 1];
}

export interface DrawOptions {
  guaranteedNewFrom?: Set<string>;
  guaranteeSrPlus?: boolean;
  pityCounter?: number;
  pityLimit?: number;
}

export function drawRandomCards(
  count: number,
  options?: Set<string> | DrawOptions
): TrendCard[] {
  const opts: DrawOptions =
    options instanceof Set ? { guaranteedNewFrom: options } : (options ?? {});
  const results: TrendCard[] = [];
  const tempOwned = new Set(opts.guaranteedNewFrom ?? []);
  const pityLimit = opts.pityLimit ?? 20;
  let pity = opts.pityCounter ?? 0;

  for (let i = 0; i < count; i++) {
    pity += 1;

    // 1. 未所持確定枠：未所持にSR以上が残っていればSR以上を優先抽選！
    if (opts.guaranteedNewFrom && i === 0) {
      const unowned = TREND_CARDS.filter((c) => !tempOwned.has(c.id));
      if (unowned.length > 0) {
        const unownedSsrPlus = pity >= pityLimit ? unowned.filter((c) => SSR_PLUS.includes(c.rarity)) : [];
        const unownedSrPlus = unowned.filter((c) => SR_PLUS.includes(c.rarity));
        const targetPool =
          unownedSsrPlus.length > 0
            ? unownedSsrPlus
            : unownedSrPlus.length > 0
              ? unownedSrPlus
              : unowned;
        const pick = targetPool[Math.floor(Math.random() * targetPool.length)];
        tempOwned.add(pick.id);
        results.push(pick);
        if (SSR_PLUS.includes(pick.rarity)) {
          pity = 0;
        } else if (pity >= pityLimit) {
          // 未所持にSSR+が無くSR/Rになった場合は天井を消さず次回へ持ち越し
          pity = pityLimit - 1;
        }
        continue;
      }
    }

    // 2. 20連天井：SSR以上確定！
    let rarity: Rarity;
    if (pity >= pityLimit) {
      rarity = rollRarity(SSR_PLUS);
      pity = 0;
    } else {
      rarity = rollRarity();
      if (SSR_PLUS.includes(rarity)) pity = 0;
    }

    const pool = TREND_CARDS.filter((c) => c.rarity === rarity);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? TREND_CARDS[0];
    tempOwned.add(pick.id);
    results.push(pick);
  }

  // 3. 5連以上なら必ずSR以上を1枚保証！
  if (opts.guaranteeSrPlus && results.length > 0 && !results.some((c) => SR_PLUS.includes(c.rarity))) {
    const upgradedRarity = rollRarity(SR_PLUS);
    const pool = TREND_CARDS.filter((c) => c.rarity === upgradedRarity);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? TREND_CARDS[0];
    results[results.length - 1] = pick;
  }

  return results;
}

export function calcNextPityCounter(prevPity: number, cards: TrendCard[], pityLimit = 20): number {
  let pity = prevPity;
  for (const c of cards) {
    pity += 1;
    if (SSR_PLUS.includes(c.rarity)) {
      pity = 0;
    } else if (pity >= pityLimit) {
      // SSR以上が出ていない（未所持確定でSR/Rのみ残存等）場合は0にリセットせず次回確定状態を維持
      pity = pityLimit - 1;
    }
  }
  return pity;
}

export function getHighestRarity(cards: TrendCard[]): Rarity {
  for (const r of RARITY_ORDER) {
    if (cards.some((c) => c.rarity === r)) return r;
  }
  return 'R';
}
