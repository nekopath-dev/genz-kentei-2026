import { AxisKey } from './rankings';

export interface BehaviorOption {
  label: string;
  axisBoost?: AxisKey;
  vibe: 'dopa' | 'active' | 'chill';
}

export interface BehaviorQuestion {
  id: string;
  prompt: string;
  options: BehaviorOption[];
}

export interface BehaviorAnswer {
  questionId: string;
  axisBoost?: AxisKey;
  vibe: 'dopa' | 'active' | 'chill';
}

/**
 * 16Personalities級の「当たってる感」を作る3問のワンタップ行動チェック！
 * - 正解・不正解はなし（知識10問＝Z世代純度%、行動3問＋得意界隈＝24タイプに役割分離！）
 */
export const BEHAVIOR_QUESTIONS: BehaviorQuestion[] = [
  {
    id: 'b1',
    prompt: 'YouTubeやTikTok、ふだんどう観てる？',
    options: [
      { label: '基本1.5〜2倍速・3秒で次へスワイプ', axisBoost: 'tiktok', vibe: 'dopa' },
      { label: 'コメント欄やXの反応を追いながら観る', axisBoost: 'slang', vibe: 'active' },
      { label: '推しや好きな動画だけ保存してリピート', axisBoost: 'oshi', vibe: 'active' },
      { label: '等速でのんびり・そもそもあまり観ない', vibe: 'chill' },
    ],
  },
  {
    id: 'b2',
    prompt: '友達が知らない流行語を使っていたら？',
    options: [
      { label: '秒で調べてその日のうちに会話で使ってみる', axisBoost: 'slang', vibe: 'dopa' },
      { label: 'とりあえず「それな」で合わせてあとで検索', axisBoost: 'lifestyle', vibe: 'active' },
      { label: '「何それ教えて！」と素直に聞いて盛り上がる', axisBoost: 'oshi', vibe: 'active' },
      { label: '自分の好きな界隈だけ追えればそれでOK', axisBoost: 'subculture', vibe: 'chill' },
    ],
  },
  {
    id: 'b3',
    prompt: '話題のスイーツやスポットがバズったら？',
    options: [
      { label: '発売週に行って写真・ストーリーまで即アップ', axisBoost: 'lifestyle', vibe: 'dopa' },
      { label: 'ネットのレビューやミームを眺めて満足する', axisBoost: 'subculture', vibe: 'active' },
      { label: '推しコラボや友達の誘いがあればフッ軽で行く', axisBoost: 'oshi', vibe: 'active' },
      { label: '流行りが落ち着いた3ヶ月後にゆっくり行く', vibe: 'chill' },
    ],
  },
];
