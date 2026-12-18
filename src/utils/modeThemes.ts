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
    leadLine1: '「ドパガキ」「フレネミー」「〇〇すぎて滅」…',
    leadLine2: '2026年の流行クイズ10問で、あなたのZ世代純度＆24タイプを診断！',
    ctaLabel: '検定をスタート！',
    ctaNote: '登録不要・すぐ診断',
    eyebrow: '王道10問（全200問収録）・約1分',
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
    leadLine1: '全200問から出題！間違えたらライフ−1のガチサバイバル。',
    leadLine2: '王道→SNS→深層ミームへ加速する限界チャレンジで何問突破できる？',
    ctaLabel: 'サバイバルをスタート！',
    ctaNote: '登録不要・3ミスで終了',
    eyebrow: 'ライフ3・全200問サバイバル',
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
    leadLine1: '「クイヤ」「目のハイライト消し」「まじ hot で sorry」…',
    leadLine2: 'ネット最深部のディープ問題10問！【裏】限定タイプも解放される上級編！',
    ctaLabel: '裏・激ムズをスタート！',
    ctaNote: 'クリア報酬 +50 Z-PT',
    eyebrow: '上級編・裏70問から10問出題',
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
    leadLine2: '友達と同じ問題でスコア勝負＆毎日0時に問題リセット！',
    ctaLabel: '今日の10問をスタート！',
    ctaNote: '初回クリア +60 Z-PT',
    eyebrow: '日替わり共通10問・初回 +60 Z-PT',
    accentBg: '#0284C7',
    accentText: '#FFFFFF',
    accentColor: '#0369A1',
    accentDarkText: '#7DD3FC',
    tintBgLight: '#E6F5FD',
    tintBgDark: '#12293A',
  },
};

export const MODE_ORDER: PlayMode[] = ['standard', 'survival', 'hard', 'daily'];
