import { AxisKey } from './rankings';

export type ArchetypeGroup = 'god' | 'active' | 'balanced' | 'retro';

export type MascotMotif =
  | 'crown-phone'
  | 'lightning-bolt'
  | 'heart-star'
  | 'donut-sparkle'
  | 'gamepad-cat'
  | 'speech-meme'
  | 'fast-forward'
  | 'lightstick'
  | 'mirror-compact'
  | 'night-owl'
  | 'radar-glasses'
  | 'scroll-ghost'
  | 'coffee-chill'
  | 'clock-zen'
  | 'dino-book'
  | 'galaxy-crown';

export interface GenZArchetype {
  id: string;
  code: string; // 4-letter MBTI-style viral code!
  name: string;
  tagline: string;
  group: ArchetypeGroup;
  primaryColor: string;
  accentColor: string;
  motif: MascotMotif;
  bio: string;
  licenseCondition: string;
  bestPartnerCode: string;
  bestPartnerName: string;
  frenemyName: string;
}

/**
 * 全16タイプ（Z世代純度レンジ × 得意界隈マトリクス + 特殊2タイプ）
 * MBTI風4文字コード＆専用マスコット＆固有条件でSNSシェア・比較が爆発的に盛り上がる設計！
 */
export const GENZ_ARCHETYPES: GenZArchetype[] = [
  // ===== 1. 全界隈カンスト特殊タイプ（純度 95%+） =====
  {
    id: 'algo-god',
    code: 'ALGO',
    name: 'アルゴリズム本体',
    tagline: '2026年の流行、全部あなたが設計した説',
    group: 'god',
    primaryColor: '#C80064',
    accentColor: '#FFE600',
    motif: 'galaxy-crown',
    bio: '言葉・TikTok・推し・食・ゲームまで全方位を網羅する伝説の特級Z世代。もはやおすすめ欄より流行察知が速い歩くトレンド研究所。',
    licenseCondition: '通常速度の動画視聴は禁止／週3回は新しい構文を生み出すこと',
    bestPartnerCode: 'DPGK',
    bestPartnerName: '2倍速ドパガキ王',
    frenemyName: '月末のスマホ通信制限（128kbps）',
  },

  // ===== 2〜6. 高純度帯（72%〜94%）× 5界隈 =====
  {
    id: 'slang-pro',
    code: 'KOBN',
    name: '構文クリエイター',
    tagline: '「〇〇すぎて滅」が息をするように出る語彙の鬼',
    group: 'god',
    primaryColor: '#FF2E93',
    accentColor: '#C8FF2E',
    motif: 'speech-meme',
    bio: 'ドパガキ・フレネミー・スズキタゴサク構文・ChatGPT構文まで自在に操る言葉遊びの天才。会話のツッコミ速度が光速。',
    licenseCondition: 'LINE返信の語尾に月10回以上「〜すぎて滅」を装着すること',
    bestPartnerCode: 'DPGK',
    bestPartnerName: '2倍速ドパガキ王',
    frenemyName: '定時で帰るスズキタゴサク',
  },
  {
    id: 'tiktok-king',
    code: 'DPGK',
    name: '2倍速ドパガキ王',
    tagline: '3秒でオチが来ないと指が勝手にスワイプする民',
    group: 'god',
    primaryColor: '#00A8E8',
    accentColor: '#C8FF2E',
    motif: 'fast-forward',
    bio: '夜の踊り子・ワホー・21歳キャバ嬢vlog・ドパガキ用動画までショート動画界隈を完全制覇。通知と刺激で生きる令和の申し子。',
    licenseCondition: '2時間映画を観るときは必ず1.75倍速以上を維持すること',
    bestPartnerCode: 'KOBN',
    bestPartnerName: '構文クリエイター',
    frenemyName: '長編映画を等速で噛みしめる健康脳',
  },
  {
    id: 'oshi-max',
    code: 'OSHI',
    name: '爆裂推し活マスター',
    tagline: '推しのためなら全国どこでも即フッ軽で飛ぶ愛の塊',
    group: 'god',
    primaryColor: '#FFB800',
    accentColor: '#FF2E93',
    motif: 'lightstick',
    bio: 'M!LK・映画ちいかわ・モナキ・ILLITまで、推し起点のトレンド連鎖を最速回収する熱量の権化。スマホ裏はちいかわシール完備。',
    licenseCondition: '推しの新曲解禁0時は必ず起きてストリーミング再生すること',
    bestPartnerCode: 'BAZU',
    bestPartnerName: 'バズ食＆盛れ研究家',
    frenemyName: '良席チケットを根こそぎ取る強運の同担',
  },
  {
    id: 'lifestyle-queen',
    code: 'BAZU',
    name: 'バズ食＆盛れ研究家',
    tagline: 'もっちゅりん発売日に並び、せいやのカラコンまで把握',
    group: 'god',
    primaryColor: '#00C853',
    accentColor: '#FFE600',
    motif: 'donut-sparkle',
    bio: 'NOPE・ONICHA・バレリーナの夜食・モルモルメイク・パキパキスクイーズまでリアル消費トレンドの嗅覚が異常に鋭い流行番長。',
    licenseCondition: '新作バズスイーツは発売から72時間以内にストーリー投稿すること',
    bestPartnerCode: 'OSHI',
    bestPartnerName: '爆裂推し活マスター',
    frenemyName: 'もっちゅりんを買い占める転売ヤー',
  },
  {
    id: 'subculture-deep',
    code: 'DEEP',
    name: '深夜アングラ界隈の主',
    tagline: 'ヤニねこ・zeta・めっちゃカメレオンまで網羅する深層民',
    group: 'god',
    primaryColor: '#7C3AED',
    accentColor: '#00D4FF',
    motif: 'gamepad-cat',
    bio: '表のキラキラ流行だけでなく、深夜アニメ・AIチャット・対戦ゲーム・クイヤ級のネット深層ネタまで味わう通好みのZ世代。',
    licenseCondition: '深夜2時の通話と新インディーゲーム発掘を欠かさないこと',
    bestPartnerCode: 'DPGK',
    bestPartnerName: '2倍速ドパガキ王',
    frenemyName: '朝5時起きの意識高い系ショートスリーパー',
  },

  // ===== 7〜11. 中純度帯（50%〜71%）× 5界隈 =====
  {
    id: 'slang-watch',
    code: 'FRNM',
    name: 'フレネミー監視員',
    tagline: '人間関係と流行語の空気を読むバランス型Z世代',
    group: 'active',
    primaryColor: '#E11D48',
    accentColor: '#FFE600',
    motif: 'radar-glasses',
    bio: 'SNSの言葉トレンドはしっかり押さえつつ、一歩引いた目線で人間関係やネットミームを観察できる冷静なウォッチャー。',
    licenseCondition: 'フレネミー気質を察知したら即座にミュート＆距離を取ること',
    bestPartnerCode: 'CHIL',
    bestPartnerName: 'マイペース界隈民',
    frenemyName: '表向きだけ褒めてくるフレネミー',
  },
  {
    id: 'tiktok-surf',
    code: 'SURF',
    name: 'おすすめ欄サーファー',
    tagline: '寝る前の30分が気づいたら2時間溶けてる常連勢',
    group: 'active',
    primaryColor: '#0284C7',
    accentColor: '#C8FF2E',
    motif: 'crown-phone',
    bio: 'TikTok音源や切り抜きはしっかり流れてくる現役感あり。ただ深淵すぎる界隈ネタには「なにこれｗ」と新鮮に笑える健全派。',
    licenseCondition: '寝る前のショート動画は「あと3本だけ」を厳守すること（無理）',
    bestPartnerCode: 'KOBN',
    bestPartnerName: '構文クリエイター',
    frenemyName: '翌朝7時のアラーム音',
  },
  {
    id: 'oshi-chill',
    code: 'STAR',
    name: 'ゆる推しマイペース勢',
    tagline: '自分の好きな作品と推しだけ全力で愛でる職人',
    group: 'active',
    primaryColor: '#D97706',
    accentColor: '#00D4FF',
    motif: 'heart-star',
    bio: '興味のある推しや映画・ドラマはめっちゃ詳しい一方、他界隈はスルーできる自分軸の持ち主。一番ストレスなくSNSを楽しめるタイプ。',
    licenseCondition: '他人の界隈に無理に合わせず自分の推しを語り続けること',
    bestPartnerCode: 'BAZU',
    bestPartnerName: 'バズ食＆盛れ研究家',
    frenemyName: 'ネタバレを配慮せず流すTL',
  },
  {
    id: 'beauty-pick',
    code: 'CUTE',
    name: '映え＆ご褒美ハンター',
    tagline: '美味しいもの＆可愛い雑貨のアンテナだけ鬼強い',
    group: 'active',
    primaryColor: '#16A34A',
    accentColor: '#FF2E93',
    motif: 'mirror-compact',
    bio: 'ネットの荒れたミームより、ミスド・スタバ・韓国メイク・癒やしスクイーズなど「気分が上がるリアルな流行」を愛するセンス派。',
    licenseCondition: '疲れた金曜日はもっちゅりんかギルティ炭酸で自分を甘やかすこと',
    bestPartnerCode: 'STAR',
    bestPartnerName: 'ゆる推しマイペース勢',
    frenemyName: '「期間限定・完売しました」の貼り紙',
  },
  {
    id: 'game-coop',
    code: 'PLAY',
    name: 'ボイチャ対戦の申し子',
    tagline: 'トモコレ＆カメレオンで友達と爆笑するエンジョイ勢',
    group: 'active',
    primaryColor: '#6D28D9',
    accentColor: '#C8FF2E',
    motif: 'night-owl',
    bio: '流行語を暗記するより、友達とゲームやコンテンツでワイワイ盛り上がるのが一番好きなリアルエンタメ派。',
    licenseCondition: '神プレイが出たら必ずクリップ保存してグループに貼ること',
    bestPartnerCode: 'DEEP',
    bestPartnerName: '深夜アングラ界隈の主',
    frenemyName: '大事な場面でのWi-Fi切断',
  },

  // ===== 12〜15. 境界帯（30%〜49%）× 4タイプ =====
  {
    id: 'gap-border',
    code: 'GAPP',
    name: 'ギャップ実感ボーダー勢',
    tagline: '「それTikTokで流行ってるやつ？」が口癖になり始めた頃',
    group: 'balanced',
    primaryColor: '#EA580C',
    accentColor: '#FFE600',
    motif: 'lightning-bolt',
    bio: 'VIVANTやミスドなど世間一般の大型ヒットは完璧！ただTikTok発の若者言葉で26.5ptの世代間ギャップを肌で感じ始めている愛され枠。',
    licenseCondition: '知らない言葉は知ったかぶりせずChatGPT構文で優雅に切り返すこと',
    bestPartnerCode: 'FRNM',
    bestPartnerName: 'フレネミー監視員',
    frenemyName: '注釈なしで専門スラングを連発する後輩',
  },
  {
    id: 'scroll-walker',
    code: 'CHIL',
    name: 'マイペース界隈民',
    tagline: '流行は3ヶ月遅れくらいでちょうど美味しく食べる派',
    group: 'balanced',
    primaryColor: '#0D9488',
    accentColor: '#C8FF2E',
    motif: 'coffee-chill',
    bio: 'SNSの爆速トレンドに振り回されず、本当に定着した名作だけをじっくり楽しむ大人の余裕派。実は心の平穏スコアは最高クラス。',
    licenseCondition: '「クイヤ」について聞かれても絶対に知ったかぶりしないこと',
    bestPartnerCode: 'CUTE',
    bestPartnerName: '映え＆ご褒美ハンター',
    frenemyName: '1週間で消える超短命ミーム',
  },
  {
    id: 'nostalgia-fan',
    code: 'EMOI',
    name: '平成リバイバル愛好家',
    tagline: '嵐・写ルンです・たまごっち…懐かしエモに弱い心',
    group: 'balanced',
    primaryColor: '#4F46E5',
    accentColor: '#FFE600',
    motif: 'scroll-ghost',
    bio: '最新スラングより、2026年に再燃した『夜の踊り子』や平成レトロ雑貨、国民的コンテンツに強く反応するエモ重視タイプ。',
    licenseCondition: '平成レトロを見つけたら「これ昔あったよね」と熱弁すること',
    bestPartnerCode: 'STAR',
    bestPartnerName: 'ゆる推しマイペース勢',
    frenemyName: '「平成ってレトロですよね！」という無邪気な一言',
  },
  {
    id: 'zen-observer',
    code: 'ZENZ',
    name: '静観するデジタル賢者',
    tagline: 'トレンドの嵐を遠くから温かい目で見守る仙人',
    group: 'balanced',
    primaryColor: '#475569',
    accentColor: '#00D4FF',
    motif: 'clock-zen',
    bio: '必要最低限のニュースは知ってるけど、TikTokの倍速文化には染まっていない知的マイペース派。図鑑を1回読むだけで一気に追いつける！',
    licenseCondition: '1日1回は2026トレンド図鑑を眺めて若者言葉を1つ覚えること',
    bestPartnerCode: 'HLTH',
    bestPartnerName: '伝説の健康脳（化石級）',
    frenemyName: '爆音で流れるショート動画の自動再生',
  },

  // ===== 16. 低純度特殊タイプ（〜29%） =====
  {
    id: 'healthy-fossil',
    code: 'HLTH',
    name: '伝説の健康脳（化石級）',
    tagline: 'ショート動画に脳を焼かれていない奇跡の天然記念物',
    group: 'retro',
    primaryColor: '#6D28D9',
    accentColor: '#C8FF2E',
    motif: 'dino-book',
    bio: '2時間映画を倍速なしで最後まで観られる、2026年において最も希少な健康脳の持ち主！SNSの荒波から一番遠い聖域で健やかに生きています。',
    licenseCondition: '倍速視聴は厳禁／まずはミスドの『もっちゅりん』を食べてみること',
    bestPartnerCode: 'ZENZ',
    bestPartnerName: '静観するデジタル賢者',
    frenemyName: '倍速視聴＆画面分割を愛するドパガキ',
  },
];

export function resolveArchetype(
  purity: number,
  scoreCount: number,
  topAxis: AxisKey,
  seed: number
): GenZArchetype {
  if (scoreCount === 0 || purity < 30) {
    return GENZ_ARCHETYPES.find((a) => a.id === 'healthy-fossil')!;
  }
  if (purity >= 95) {
    return GENZ_ARCHETYPES.find((a) => a.id === 'algo-god')!;
  }

  if (purity >= 72) {
    const map: Record<AxisKey, string> = {
      slang: 'slang-pro',
      tiktok: 'tiktok-king',
      oshi: 'oshi-max',
      lifestyle: 'lifestyle-queen',
      subculture: 'subculture-deep',
    };
    return GENZ_ARCHETYPES.find((a) => a.id === map[topAxis])!;
  }

  if (purity >= 50) {
    const map: Record<AxisKey, string> = {
      slang: 'slang-watch',
      tiktok: 'tiktok-surf',
      oshi: 'oshi-chill',
      lifestyle: 'beauty-pick',
      subculture: 'game-coop',
    };
    return GENZ_ARCHETYPES.find((a) => a.id === map[topAxis])!;
  }

  // 30% - 49%: 4 distinct boundary personas mapped by axis / seed
  const boundaryIds = ['gap-border', 'scroll-walker', 'nostalgia-fan', 'zen-observer'];
  const axisIdx: Record<AxisKey, number> = {
    slang: 0,
    tiktok: 0,
    lifestyle: 1,
    oshi: 2,
    subculture: 3,
  };
  const chosenId = boundaryIds[(axisIdx[topAxis] + (seed % 2 === 0 ? 0 : 1)) % boundaryIds.length];
  return GENZ_ARCHETYPES.find((a) => a.id === chosenId)!;
}
