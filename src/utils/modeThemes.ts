import { PlayMode } from '../utils/storage';

export interface ModeThemeMeta {
  id: PlayMode;
  shortLabel: string;
  fullLabel: string;
  subtitlePill: string;
  leadLine1: string;
  leadLine2: string;
  ctaLabel: string;
  ctaNote: string;
  eyebrow: string;
  accentBg: string; // Primary CTA & top bar fill
  accentText: string; // High-contrast ink on accentBg
  accentColor: string; // High-contrast accent text on light card
  accentDarkText: string; // High-contrast accent text on dark card
  tintBgLight: string; // Subtle tinted background for Hero eyebrow / subtle glow (light)
  tintBgDark: string; // Subtle tinted background (dark)
}

export const MODE_THEMES: Record<PlayMode, ModeThemeMeta> = {
  standard: {
    id: 'standard',
    shortLabel: 'ガチ10問',
    fullLabel: 'ガチZ世代検定',
    subtitlePill: '王道スタンダード・10問診断',
    leadLine1: '「ドパガキ」「フレネミー」「〇〇すぎて滅」…',
    leadLine2: '2026年の流行クイズ10問で、あなたのZ世代純度＆16タイプを診断！',
    ctaLabel: '検定をスタート！',
    ctaNote: '登録不要・終わると「Z世代認定免許証」＆ストーリー用9:16画像がすぐ届きます',
    eyebrow: '無料・全10問（120問収録）・約1分',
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
    subtitlePill: 'エンドレス戦・ライフ3 ❤️❤️❤️',
    leadLine1: '全120問から出題！間違えたらライフ−1のガチサバイバル。',
    leadLine2: '王道→SNS→深層ミームへ加速する限界チャレンジで何問突破できる？',
    ctaLabel: 'サバイバルをスタート！',
    ctaNote: '自己ベストを自動保存・突破記録入りの専用免許証＆ストーリー画像を発行！',
    eyebrow: 'ライフ3・全120問・段階難易度カーブ',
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
    subtitlePill: '上世代回答1%台の深層ミーム',
    leadLine1: '「クイヤ」「目のハイライト消し」「まじ hot で sorry」…',
    leadLine2: 'ネット最深部のディープ問題10問で、真の界隈解像度を試す上級編！',
    ctaLabel: '裏・激ムズをスタート！',
    ctaNote: 'クリア報酬アップ（+50 Z-PT ＆ ボーナスXP）・【裏】専用称号つき！',
    eyebrow: '上級者向け・裏プール40問から10問出題',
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
    subtitlePill: '毎日更新・全ユーザー共通セット',
    leadLine1: '日付ごとに変わる全ユーザー共通の10問チャレンジ！',
    leadLine2: '友達とまったく同じ問題でスコア勝負＆毎日クリアで初回+60 Z-PT！',
    ctaLabel: '今日の10問をスタート！',
    ctaNote: '毎日0時に問題リセット・全120問から今日の10問を厳選出題！',
    eyebrow: '日替わり共通問題・初回報酬 +60 Z-PT',
    accentBg: '#0284C7',
    accentText: '#FFFFFF',
    accentColor: '#0369A1',
    accentDarkText: '#7DD3FC',
    tintBgLight: '#E6F5FD',
    tintBgDark: '#12293A',
  },
  top30: {
    id: 'top30',
    shortLabel: 'TOP30診断',
    fullLabel: 'TOP30 サクッと診断',
    subtitlePill: '知ってる言葉をタップするだけ',
    leadLine1: '2026年ヒットトレンド総合TOP30を一覧でチェック！',
    leadLine2: '「知ってる！」をタップするだけでZ世代純度＆16タイプを即判定！',
    ctaLabel: 'TOP30診断をスタート！',
    ctaNote: 'クイズなし・わからない言葉も「？」ボタンでその場で意味を確認できます',
    eyebrow: '全30ワード・約30秒でサクッと完了',
    accentBg: '#F59E0B',
    accentText: '#121A18',
    accentColor: '#B45309',
    accentDarkText: '#FDE68A',
    tintBgLight: '#FEF5E0',
    tintBgDark: '#33260F',
  },
};

export const MODE_ORDER: PlayMode[] = ['standard', 'survival', 'hard', 'daily', 'top30'];
