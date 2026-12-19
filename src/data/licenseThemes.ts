export type LicenseThemeId =
  | 'classic'
  | 'cyber-neon'
  | 'y2k-pink'
  | 'mint-retro'
  | 'gold-vip'
  | 'prism-holo';

export interface LicenseThemeSpec {
  id: LicenseThemeId;
  name: string;
  desc: string;
  costPts: number;
  swatch: string;
  cardBg: string;
  headerStops: [string, string, string];
  headerTextDark: boolean;
  borderHex: string;
  accentHex: string;
}

export const LICENSE_THEMES: LicenseThemeSpec[] = [
  {
    id: 'classic',
    name: 'スタンダード免許',
    desc: 'ランクに応じた定番の爽やかデザイン',
    costPts: 0,
    swatch: 'linear-gradient(135deg, #4ADEAA, #FF3B8D)',
    cardBg: '#FFFFFF',
    headerStops: ['#4ADEAA', '#6EE7B7', '#A7F3D0'],
    headerTextDark: true,
    borderHex: '#121A18',
    accentHex: '#4ADEAA',
  },
  {
    id: 'cyber-neon',
    name: 'ネオン東京ダーク',
    desc: '漆黒ベース×サイバーシアン＆ネオンピンク発光枠',
    costPts: 120,
    swatch: 'linear-gradient(135deg, #0F172A, #06B6D4, #EC4899)',
    cardBg: '#F4F7FF',
    headerStops: ['#0F172A', '#1E1B4B', '#BE185D'],
    headerTextDark: false,
    borderHex: '#06B6D4',
    accentHex: '#22D3EE',
  },
  {
    id: 'y2k-pink',
    name: '平成Y2Kプリクラピンク',
    desc: 'ゆめかわチェリーピンク×パステルパープル帯',
    costPts: 150,
    swatch: 'linear-gradient(135deg, #FF5EA8, #F9A8D4, #C084FC)',
    cardBg: '#FFF7FB',
    headerStops: ['#FF3B8D', '#F472B6', '#C084FC'],
    headerTextDark: false,
    borderHex: '#D61F6E',
    accentHex: '#FF5EA8',
  },
  {
    id: 'mint-retro',
    name: '純喫茶クリームソーダ',
    desc: 'レトロエメラルド×バニラアイスの爽やか帯',
    costPts: 180,
    swatch: 'linear-gradient(135deg, #10B981, #A7F3D0, #FEF3C7)',
    cardBg: '#F6FFF9',
    headerStops: ['#059669', '#34D399', '#FDE68A'],
    headerTextDark: true,
    borderHex: '#047857',
    accentHex: '#34D399',
  },
  {
    id: 'gold-vip',
    name: 'VIPロイヤルゴールド',
    desc: 'プレミアム金箔帯×ゴージャスゴールドフレーム',
    costPts: 250,
    swatch: 'linear-gradient(135deg, #F59E0B, #FDE68A, #D97706)',
    cardBg: '#FFFDF5',
    headerStops: ['#D97706', '#FDE68A', '#F59E0B'],
    headerTextDark: true,
    borderHex: '#B45309',
    accentHex: '#FBBF24',
  },
  {
    id: 'prism-holo',
    name: '極上プリズムホロ',
    desc: '全周レインボーオーロラ帯のコンプ勢ご褒美デザイン',
    costPts: 400,
    swatch: 'linear-gradient(135deg, #FF3B8D, #FDE68A, #4ADEAA, #38BDF8)',
    cardBg: '#FCFDFF',
    headerStops: ['#FF3B8D', '#FDE68A', '#4ADEAA'],
    headerTextDark: true,
    borderHex: '#7C3AED',
    accentHex: '#4ADEAA',
  },
];

export function getLicenseTheme(id?: string | null): LicenseThemeSpec {
  return LICENSE_THEMES.find((t) => t.id === id) ?? LICENSE_THEMES[0];
}

export type LicenseStampId = 'default' | 'stamp-king' | 'stamp-god' | 'stamp-dopa' | 'stamp-master';

export interface LicenseStampSpec {
  id: LicenseStampId;
  name: string;
  line1: string;
  line2: string;
  color: string;
  costPts: number;
}

export const LICENSE_STAMPS: LicenseStampSpec[] = [
  { id: 'default', name: '標準スタンプ', line1: '', line2: '', color: '#C80064', costPts: 0 },
  { id: 'stamp-king', name: 'Z世代王印', line1: 'Z世代', line2: '王者', color: '#D97706', costPts: 100 },
  { id: 'stamp-god', name: '神速認定印', line1: '神速', line2: '認定', color: '#059669', costPts: 120 },
  { id: 'stamp-dopa', name: '倍速常習印', line1: '倍速', line2: '常習', color: '#7C3AED', costPts: 120 },
  { id: 'stamp-master', name: '完全制覇印', line1: '完全', line2: '制覇', color: '#BE185D', costPts: 180 },
];

export function getLicenseStamp(id?: string | null): LicenseStampSpec {
  return LICENSE_STAMPS.find((s) => s.id === id) ?? LICENSE_STAMPS[0];
}
