import { PlayMode } from '../utils/storage';

export interface ModeThemeMeta {
  id: PlayMode;
  shortLabel: string;
  fullLabel: string;
  leadLine1: string;
  leadLine2: string;
  ctaLabel: string;
  ctaNote: string;
  eyebrow: string;
  accentBg: string; // Primary CTA & active pill fill
  accentText: string; // High-contrast ink on accentBg
  accentColor: string; // High-contrast accent text on light card
  accentDarkText: string; // High-contrast accent text on dark card
  tintBgLight: string; // Subtle tinted background for Hero eyebrow (light)
  tintBgDark: string; // Subtle tinted background (dark)
}

export const MODE_THEMES: Record<PlayMode, ModeThemeMeta> = {
  standard: {
    id: 'standard',
    shortLabel: 'ガチ10問',
    fullLabel: 'ガチZ世代検定',
    leadLine1: '「ドパガキ」「冷笑」「メロい」「〇〇すぎて滅」…',
    leadLine2: 'SNSスラング＆トレンド10問で、あなたのZ世代純度＆24タイプを診断！',
    ctaLabel: '検定をスタート！',
    ctaNote: '登録不要・すぐ診断',
    eyebrow: 'Z世代スラング＆トレンド10問・約1分',
    accentBg: '#4ADEAA',
    accentText: '#121A18',
    accentColor: '#047857',
    accentDarkText: '#6EE7B7',
    tintBgLight: '#E9F6F0',
    tintBgDark: '#163029',
  },
  survival: {
    id: 'survival',
    shortLabel: 'サバイバル',
    fullLabel: 'Z世代サバイバル',
    leadLine1: '間違えたらライフ−1のエンドレスZ世代サバイバル！',
    leadLine2: 'スラング→推し→深層ミームへ加速する限界チャレンジで何問突破できる？',
    ctaLabel: 'サバイバルをスタート！',
    ctaNote: '登録不要・3ミスで終了',
    eyebrow: 'ライフ3・Z世代エンドレスサバイバル',
    accentBg: '#D61F6E',
    accentText: '#FFFFFF',
    accentColor: '#BE185D',
    accentDarkText: '#FF77B7',
    tintBgLight: '#FDE8F1',
    tintBgDark: '#331526',
  },
  hard: {
    id: 'hard',
    shortLabel: '裏・激ムズ',
    fullLabel: '【裏】激ムズ界隈検定',
    leadLine1: '「冷笑学校」「クイヤ」「目のハイライト消し」「トイレイキタイ」…',
    leadLine2: 'ネット最深部のディープ問題10問！【裏】限定タイプも解放される上級編！',
    ctaLabel: '裏・激ムズをスタート！',
    ctaNote: '正答数に応じて最大 +60 Z-PT',
    eyebrow: '上級編・深層ミーム10問出題',
    accentBg: '#7C3AED',
    accentText: '#FFFFFF',
    accentColor: '#6D28D9',
    accentDarkText: '#C4B5FD',
    tintBgLight: '#F1EBFE',
    tintBgDark: '#26183E',
  },
  daily: {
    id: 'daily',
    shortLabel: '今日の10問',
    fullLabel: '今日の10問（日替わり）',
    leadLine1: '日付ごとに変わる全ユーザー共通の10問チャレンジ！',
    leadLine2: '毎日0時（日本時間）にリセット。友達と同じ問題でスコア勝負！',
    ctaLabel: '今日の10問をスタート！',
    ctaNote: '1日1回本番・JST 0時リセット',
    eyebrow: '日替わり共通10問・毎日0時更新',
    accentBg: '#0369A1',
    accentText: '#FFFFFF',
    accentColor: '#0369A1',
    accentDarkText: '#7DD3FC',
    tintBgLight: '#E6F5FD',
    tintBgDark: '#12293A',
  },
  news: {
    id: 'news',
    shortLabel: '2026ニュース',
    fullLabel: '2026ニュース＆時事検定',
    leadLine1: '流行語大賞・今年の漢字・日経トレンディ・五輪・W杯・話題作…',
    leadLine2: '2026年の世間一般ヒット＆時事ニュース10問で今年の記憶を総復習！',
    ctaLabel: 'ニュース検定をスタート！',
    ctaNote: '2026年時事・ヒット総復習10問',
    eyebrow: '番外編・2026年時事ニュース10問',
    accentBg: '#D97706',
    accentText: '#FFFFFF',
    accentColor: '#B45309',
    accentDarkText: '#FDE68A',
    tintBgLight: '#FEF3C7',
    tintBgDark: '#2E210C',
  },
};

export const MODE_ORDER: PlayMode[] = ['standard', 'survival', 'hard', 'daily', 'news'];
