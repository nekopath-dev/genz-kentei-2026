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
  isLimited?: boolean;
  limitedBadge?: string;
  unlockHint?: string;
}

export interface ResolveArchetypeContext {
  mode?: 'standard' | 'hard' | 'daily' | 'survival' | 'news';
  totalCount?: number;
  survivalStreak?: number;
  retiredEarly?: boolean;
  isDailyPractice?: boolean;
  maxSpeedRemaining?: number;
  behaviorVibe?: 'dopa' | 'active' | 'chill';
  precisionRefined?: boolean;
  preferredAxis?: AxisKey;
}

/**
 * 全24タイプ（基本16タイプ ＋ モード限定・シークレット8タイプ）
 * MBTI風4文字コード＆専用条件でSNSシェア・タイプ図鑑コンプが盛り上がる設計！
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
    tagline: '最新スラングと構文を息をするように使いこなす語彙の鬼',
    group: 'god',
    primaryColor: '#FF2E93',
    accentColor: '#C8FF2E',
    motif: 'speech-meme',
    bio: 'SNS発の新語や流行構文を自在に操る言葉遊びの達人。会話のツッコミ速度と語彙の鮮度が光速クラス。',
    licenseCondition: 'LINE返信の語尾に月10回以上、最新の流行構文を装着すること',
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
    bio: 'ショート動画やバズ音源の文脈を最速でキャッチする令和の申し子。通知とテンポの良さで生きる感度の塊。',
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
    bio: '推し起点のトレンド連鎖を最速回収する熱量の権化。界隈の動きを誰より早くキャッチする愛のパワーが強み。',
    licenseCondition: '推しの新曲解禁0時は必ず起きてストリーミング再生すること',
    bestPartnerCode: 'BAZU',
    bestPartnerName: 'バズ食＆盛れ研究家',
    frenemyName: '良席チケットを根こそぎ取る強運の同担',
  },
  {
    id: 'lifestyle-queen',
    code: 'BAZU',
    name: 'バズ食＆盛れ研究家',
    tagline: '話題のバズ食から盛れ美容まで最速キャッチする流行番長',
    group: 'god',
    primaryColor: '#00C853',
    accentColor: '#FFE600',
    motif: 'donut-sparkle',
    bio: '話題のスイーツ・最新メイク・可愛い雑貨までリアル消費アンテナが異常に鋭い流行番長。',
    licenseCondition: '新作バズスイーツは発売から72時間以内にストーリー投稿すること',
    bestPartnerCode: 'OSHI',
    bestPartnerName: '爆裂推し活マスター',
    frenemyName: 'もっちゅりんを買い占める転売ヤー',
  },
  {
    id: 'subculture-deep',
    code: 'DEEP',
    name: '深夜アングラ界隈の主',
    tagline: 'SNS発のゲームや深夜カルチャーまで網羅する深層民',
    group: 'god',
    primaryColor: '#7C3AED',
    accentColor: '#00D4FF',
    motif: 'gamepad-cat',
    bio: 'SNS発の話題ゲームや漫画・深夜カルチャーを愛する通好みのZ世代。刺さる界隈の深さはトップクラス。',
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
    bio: 'ネットの荒れたミームより、新作スイーツ・韓国メイク・癒やしアイテムなど「気分が上がるリアルな流行」を愛するセンス派。',
    licenseCondition: '疲れた金曜日は話題のスイーツや限定ドリンクで自分を甘やかすこと',
    bestPartnerCode: 'STAR',
    bestPartnerName: 'ゆる推しマイペース勢',
    frenemyName: '「期間限定・完売しました」の貼り紙',
  },
  {
    id: 'game-coop',
    code: 'PLAY',
    name: 'ボイチャ対戦の申し子',
    tagline: '話題のゲームや配信で友達と爆笑するエンジョイ勢',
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
    bio: 'テレビや王道の大型ヒットはしっかり把握！ただTikTok発の最新スラングで世代の境目をじわじわ感じ始めている愛され枠。',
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
    licenseCondition: '知らない言葉が出たら無理せず2026トレンド図鑑でこっそり予習すること',
    bestPartnerCode: 'CUTE',
    bestPartnerName: '映え＆ご褒美ハンター',
    frenemyName: '1週間で消える超短命ミーム',
  },
  {
    id: 'nostalgia-fan',
    code: 'EMOI',
    name: '平成リバイバル愛好家',
    tagline: 'リバイバル名曲や平成レトロ…懐かしエモに弱い心',
    group: 'balanced',
    primaryColor: '#4F46E5',
    accentColor: '#FFE600',
    motif: 'scroll-ghost',
    bio: '最新スラングより、リバイバル名曲や平成レトロ雑貨、国民的コンテンツに強く反応するエモ重視タイプ。',
    licenseCondition: '平成レトロを見つけたら「これ昔あったよね」と熱弁すること',
    bestPartnerCode: 'STAR',
    bestPartnerName: 'ゆる推しマイペース勢',
    frenemyName: '「平成ってレトロですよね！」という無邪気な一言',
  },
  {
    id: 'zen-observer',
    code: 'ZENZ',
    name: 'マイペース観測員',
    tagline: '流行の波をカフェラテ片手に眺める余裕のスタンス',
    group: 'balanced',
    primaryColor: '#475569',
    accentColor: '#00D4FF',
    motif: 'clock-zen',
    bio: 'バズワードに振り回されず、自分の好きなカルチャーだけを深掘りするマイペース派。SNS疲れとは無縁の頼もしい安定感です。',
    licenseCondition: '気になった2026年ワードを1つだけ図鑑でチェックしてみること',
    bestPartnerCode: 'HLTH',
    bestPartnerName: '愛され健康脳（のんびり派）',
    frenemyName: '爆音で流れるショート動画の自動再生',
  },

  // ===== 16. 伸びしろ・健康脳タイプ（〜29%） =====
  {
    id: 'healthy-fossil',
    code: 'HLTH',
    name: '愛され健康脳（のんびり派）',
    tagline: 'スマホよりリアルを満喫する平和な才能の持ち主',
    group: 'retro',
    primaryColor: '#15803D',
    accentColor: '#C8FF2E',
    motif: 'dino-book',
    bio: '2時間映画を倍速なしで最後まで観られる、2026年において最も希少な健康脳の持ち主！SNSの荒波から一番遠い聖域で健やかに生きています。',
    licenseCondition: '倍速視聴は厳禁／まずは気になる2026年ワードを1つだけ覚えること',
    bestPartnerCode: 'ZENZ',
    bestPartnerName: 'マイペース観測員',
    frenemyName: '倍速視聴＆画面分割を愛するドパガキ',
  },

  // ===== 17〜24. モード限定・シークレット8タイプ =====
  {
    id: 'hard-abyss',
    code: 'URAG',
    name: '深層インターネットの住民',
    tagline: '上世代1%台のミームを呼吸レベルで理解する魔境の民',
    group: 'god',
    primaryColor: '#7C3AED',
    accentColor: '#4ADEAA',
    motif: 'gamepad-cat',
    bio: '裏・激ムズ検定を圧倒的解像度で攻略したネット最深部の住人。おすすめ欄の向こう側まで見通す千里眼の持ち主です。',
    licenseCondition: '一般人の前でクイヤやタゴサク構文を注釈なしで連発しないこと',
    bestPartnerCode: 'ALGO',
    bestPartnerName: 'アルゴリズム本体',
    frenemyName: 'デジタルデトックス合宿のパンフレット',
    isLimited: true,
    limitedBadge: '【裏】限定',
    unlockHint: '裏・激ムズで純度80%以上',
  },
  {
    id: 'hard-midnight',
    code: 'MIKO',
    name: '深夜3時の切り抜き職人',
    tagline: '表の流行より、ちょっと変なバズり方に魂が震える通',
    group: 'active',
    primaryColor: '#9333EA',
    accentColor: '#FDE68A',
    motif: 'night-owl',
    bio: '裏・激ムズ検定で確かな界隈耐性を証明！王道トレンドより深夜の配信切り抜きや癖の強いSNSミームに嗅覚が反応するタイプ。',
    licenseCondition: '深夜3時の「あと1本だけ切り抜き」は本当に1本で切り上げること',
    bestPartnerCode: 'DEEP',
    bestPartnerName: '深夜アングラ界隈の主',
    frenemyName: '朝の爽やかルーティン動画（セロガキ系）',
    isLimited: true,
    limitedBadge: '【裏】限定',
    unlockHint: '裏・激ムズで純度50〜79%',
  },
  {
    id: 'hard-normie',
    code: 'ZAKO',
    name: '裏世界に迷い込んだ一般人',
    tagline: '深層ミームはほぼ初見！光の当たる世界で生きてて偉い',
    group: 'retro',
    primaryColor: '#6366F1',
    accentColor: '#67E8F9',
    motif: 'coffee-chill',
    bio: '裏・激ムズ検定の魔境へ果敢に飛び込み見事に洗礼を受けた清らかな魂。知らない言葉が多いほど実は人生が健全な証拠です！',
    licenseCondition: '裏検定で受けたダメージは王道10問と甘いスイーツで癒やすこと',
    bestPartnerCode: 'HLTH',
    bestPartnerName: '愛され健康脳（のんびり派）',
    frenemyName: '「え、これ知らないの？」と煽ってくる界隈民',
    isLimited: true,
    limitedBadge: '【裏】限定',
    unlockHint: '裏・激ムズで純度49%以下',
  },
  {
    id: 'surv-monster',
    code: 'SURV',
    name: 'エンドレス耐久モンスター',
    tagline: 'ライフ3で20問超え！もはや歩く2026年トレンド辞典',
    group: 'god',
    primaryColor: '#D61F6E',
    accentColor: '#FDE68A',
    motif: 'galaxy-crown',
    bio: '王道から深層ミームまで加速し続けるサバイバルで20問以上の壁を突破！集中力もトレンド網羅率も化け物級の猛者です。',
    licenseCondition: '自分のサバイバル最高突破記録を友達のタイムラインへ叩きつけること',
    bestPartnerCode: 'URAG',
    bestPartnerName: '深層インターネットの住民',
    frenemyName: '20問目で突然飛んでくる謎のマイナーミーム',
    isLimited: true,
    limitedBadge: 'サバイバル限定',
    unlockHint: 'サバイバルで20問以上突破',
  },
  {
    id: 'surv-runner',
    code: 'RUNR',
    name: '限界チャレンジ疾走勢',
    tagline: 'あと1問が止まらない！ライフ1からが本番の勝負師',
    group: 'active',
    primaryColor: '#E11D48',
    accentColor: '#4ADEAA',
    motif: 'fast-forward',
    bio: 'サバイバルモードで着実に連勝を積み上げるタフな挑戦者。ライフが残り1になってからの粘り強さに定評があります。',
    licenseCondition: '記録が途切れたら悔しがって必ず「もう1回」を押すこと',
    bestPartnerCode: 'SURV',
    bestPartnerName: 'エンドレス耐久モンスター',
    frenemyName: 'ケアレスミスのうっかり誤タップ',
    isLimited: true,
    limitedBadge: 'サバイバル限定',
    unlockHint: 'サバイバルで8〜19問突破',
  },
  {
    id: 'surv-instant',
    code: 'INST',
    name: '3秒で散った特攻隊長',
    tagline: '勢いだけで突撃して秒速終了！潔さだけは100点満点',
    group: 'retro',
    primaryColor: '#F43F5E',
    accentColor: '#FDE68A',
    motif: 'lightning-bolt',
    bio: 'サバイバルの洗礼を秒速で浴びた伝説のチャレンジャー。笑い話としては最高においしいレア称号をいきなり引き当てました！',
    licenseCondition: '次はまず図鑑を1分だけチラ見してからリベンジ突撃すること',
    bestPartnerCode: 'ZAKO',
    bestPartnerName: '裏世界に迷い込んだ一般人',
    frenemyName: '1問目から容赦なく刺してくる世代差トラップ',
    isLimited: true,
    limitedBadge: 'サバイバル限定',
    unlockHint: 'サバイバル0〜2問で終了',
  },
  {
    id: 'daily-prophet',
    code: 'DAY1',
    name: '日替わり完全制覇の予言者',
    tagline: '今日の10問を1ミスもなく撃ち抜いた本日のMVP',
    group: 'god',
    primaryColor: '#0284C7',
    accentColor: '#FDE68A',
    motif: 'crown-phone',
    bio: '全ユーザー共通の「今日の10問」をノーミス完全制覇！今日のトレンド運と知識の両方を味方につけた選ばれしMVPです。',
    licenseCondition: '今日のうちに友達へ挑戦状を送り、完全勝利の証拠を見せつけること',
    bestPartnerCode: 'ALGO',
    bestPartnerName: 'アルゴリズム本体',
    frenemyName: '明日0時の問題リセットタイマー',
    isLimited: true,
    limitedBadge: '今日の10問限定',
    unlockHint: '今日の10問で10/10全問正解',
  },
  {
    id: 'speed-sonic',
    code: 'SONC',
    name: '0.1秒で察する神速反射民',
    tagline: '問題文を読み終わる前に指が正解を押していた反射神経の鬼',
    group: 'god',
    primaryColor: '#059669',
    accentColor: '#FDE68A',
    motif: 'radar-glasses',
    bio: '最終問題の早押しを残り4秒以上の異次元スピードで撃ち抜いた反応速度モンスター。脳より先に親指が2026年トレンドを記憶しています。',
    licenseCondition: '普段の会話でも友達のボケに0.5秒以内でツッコミを入れること',
    bestPartnerCode: 'DPGK',
    bestPartnerName: '2倍速ドパガキ王',
    frenemyName: '画面がフリーズする電波の悪い地下鉄',
    isLimited: true,
    limitedBadge: '神速早押し限定',
    unlockHint: '早押しを残り4秒以上で正解＆合格',
  },
];

export function findArchetypeByCode(code?: string | null): GenZArchetype | null {
  if (!code) return null;
  const clean = code.trim().toUpperCase();
  return GENZ_ARCHETYPES.find((a) => a.code === clean) ?? null;
}

export function resolveArchetype(
  purity: number,
  scoreCount: number,
  topAxis: AxisKey,
  seed: number,
  ctx?: ResolveArchetypeContext
): GenZArchetype {
  const highMap: Record<AxisKey, string> = {
    slang: 'slang-pro',
    tiktok: 'tiktok-king',
    oshi: 'oshi-max',
    lifestyle: 'lifestyle-queen',
    subculture: 'subculture-deep',
  };
  const midMap: Record<AxisKey, string> = {
    slang: 'slang-watch',
    tiktok: 'tiktok-surf',
    oshi: 'oshi-chill',
    lifestyle: 'beauty-pick',
    subculture: 'game-coop',
  };

  // 0. 結果画面からの「3問の行動チェック精密診断」が実行された場合：
  //    行動スタイル（dopa / active / chill）＆好みの界隈を確実にタイプへ反映！（speed-sonic等の強制上書きに潰されない）
  if (ctx?.precisionRefined && ctx.behaviorVibe) {
    const chosenAxis = ctx.preferredAxis ?? topAxis;
    if (ctx.behaviorVibe === 'chill') {
      if (purity >= 72) {
        return GENZ_ARCHETYPES.find((a) => a.id === midMap[chosenAxis])!;
      }
      if (purity >= 40) {
        if (chosenAxis === 'oshi') return GENZ_ARCHETYPES.find((a) => a.id === 'nostalgia-fan')!;
        if (chosenAxis === 'lifestyle' || chosenAxis === 'tiktok') {
          return GENZ_ARCHETYPES.find((a) => a.id === 'scroll-walker')!;
        }
        return GENZ_ARCHETYPES.find((a) => a.id === 'zen-observer')!;
      }
      return GENZ_ARCHETYPES.find((a) => a.id === 'healthy-fossil')!;
    }
    if (ctx.behaviorVibe === 'dopa') {
      if (purity >= 45) {
        return GENZ_ARCHETYPES.find((a) => a.id === highMap[chosenAxis])!;
      }
      return GENZ_ARCHETYPES.find((a) => a.id === 'gap-border')!;
    }
    // behaviorVibe === 'active'
    if (purity >= 75) {
      return GENZ_ARCHETYPES.find((a) => a.id === highMap[chosenAxis])!;
    }
    if (purity >= 35) {
      return GENZ_ARCHETYPES.find((a) => a.id === midMap[chosenAxis])!;
    }
    return GENZ_ARCHETYPES.find(
      (a) => a.id === (chosenAxis === 'oshi' ? 'nostalgia-fan' : 'gap-border')
    )!;
  }

  // 1. 裏・激ムズ限定タイプ（3種）
  if (ctx?.mode === 'hard') {
    if (purity >= 80) return GENZ_ARCHETYPES.find((a) => a.id === 'hard-abyss')!;
    if (purity >= 50) return GENZ_ARCHETYPES.find((a) => a.id === 'hard-midnight')!;
    return GENZ_ARCHETYPES.find((a) => a.id === 'hard-normie')!;
  }

  // 2. エンドレスサバイバル限定タイプ（3種）
  if (ctx?.mode === 'survival') {
    const streak = ctx.survivalStreak ?? scoreCount;
    if (streak >= 20) return GENZ_ARCHETYPES.find((a) => a.id === 'surv-monster')!;
    if (streak >= 8) return GENZ_ARCHETYPES.find((a) => a.id === 'surv-runner')!;
    if (streak <= 2 && !ctx.retiredEarly) return GENZ_ARCHETYPES.find((a) => a.id === 'surv-instant')!;
  }

  // 3. 今日の10問パーフェクト限定タイプ（1種・1日1回本番のみ解放！練習2周目では不可）
  if (ctx?.mode === 'daily' && !ctx.isDailyPractice && ctx.totalCount && scoreCount >= ctx.totalCount) {
    return GENZ_ARCHETYPES.find((a) => a.id === 'daily-prophet')!;
  }

  // 4. 神速早押し限定タイプ（1種：残り4.0秒以上で早押し正解＆合格）
  if (scoreCount >= 7 && (ctx?.maxSpeedRemaining ?? 0) >= 4.0) {
    return GENZ_ARCHETYPES.find((a) => a.id === 'speed-sonic')!;
  }

  // 5. 基本16タイプ（純度帯 × 得意界隈）
  if (scoreCount === 0 || purity < 30) {
    return GENZ_ARCHETYPES.find((a) => a.id === 'healthy-fossil')!;
  }
  if (purity >= 95) {
    return GENZ_ARCHETYPES.find((a) => a.id === 'algo-god')!;
  }

  if (purity >= 72) {
    return GENZ_ARCHETYPES.find((a) => a.id === highMap[topAxis])!;
  }

  if (purity >= 50) {
    return GENZ_ARCHETYPES.find((a) => a.id === midMap[topAxis])!;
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
