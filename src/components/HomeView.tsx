import React from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Flame,
  Play,
  Skull,
  Sparkles,
  Swords,
  TimerOff,
  Trophy,
} from 'lucide-react';
import { GAP_TOP10 } from '../data/rankings';
import { getTodayDateKey } from '../data/questions';
import { ChallengeData, MODE_LABELS } from '../utils/scoring';
import {
  CollectionState,
  isAllModesMastered,
  MasteryBook,
  PlayMode,
} from '../utils/storage';

interface HomeViewProps {
  challenge: ChallengeData | null;
  mastery: MasteryBook;
  collection: CollectionState;
  relaxedMode: boolean;
  onToggleRelaxedMode: () => void;
  onStartMode: (mode: PlayMode) => void;
  onOpenGacha: () => void;
  onOpenDictionary: (tab?: 'binder' | 'words' | 'gap' | 'top30') => void;
}

interface DanmakuSpec {
  text: string;
  lane: number; // 0..7 distinct non-overlapping horizontal lanes
  duration: number; // seconds
  delay: number; // negative seconds so comments are already gracefully distributed on load!
  size: string;
  tone?: 'mint' | 'pink';
}

const LANE_TOPS = ['8%', '19%', '30%', '41%', '53%', '65%', '76%', '87%'];

/**
 * ニコニコ動画風の弾幕コメント（8本の独立レーン×各2本を右→左へスムーズに流す）
 * - 同一レーン内の2本は同一duration＆ちょうど半周期(duration/2)ずらし＋長めの助走距離で、
 *   320pxの極小スマホ画面でも絶対に文字同士が重ならない！
 */
const DANMAKU_COMMENTS: DanmakuSpec[] = [
  // Lane 0 (top 8%) — duration 22s, 2 items spaced 11s apart
  { text: 'ドパガキすぎて2倍速じゃないと無理ｗｗ', lane: 0, duration: 22, delay: -2, size: 'clamp(1rem, 2.1vw, 1.7rem)', tone: 'mint' },
  { text: 'それなすぎて滅！！', lane: 0, duration: 22, delay: -13, size: 'clamp(1.1rem, 2.2vw, 1.8rem)', tone: 'pink' },

  // Lane 1 (top 19%) — duration 18s, 2 items spaced 9s apart
  { text: 'フレネミー怖すぎ草', lane: 1, duration: 18, delay: -4, size: 'clamp(1.05rem, 2vw, 1.6rem)' },
  { text: 'もっちゅりん売り切れ泣いた', lane: 1, duration: 18, delay: -13, size: 'clamp(1.05rem, 2vw, 1.65rem)', tone: 'mint' },

  // Lane 2 (top 30%) — duration 24s, 2 items spaced 12s apart
  { text: 'ミントコア優勝すぎる💚', lane: 2, duration: 24, delay: -1.5, size: 'clamp(1.1rem, 2.1vw, 1.7rem)', tone: 'mint' },
  { text: 'クイヤって結局なんなんｗ', lane: 2, duration: 24, delay: -13.5, size: 'clamp(1rem, 1.9vw, 1.55rem)' },

  // Lane 3 (top 41%) — duration 20s, 2 items spaced 10s apart
  { text: '好きすぎて滅！爆裂愛してる！', lane: 3, duration: 20, delay: -5.5, size: 'clamp(1.1rem, 2.2vw, 1.75rem)', tone: 'pink' },
  { text: 'あかり、信じてるからな…', lane: 3, duration: 20, delay: -15.5, size: 'clamp(1rem, 1.9vw, 1.55rem)' },

  // Lane 4 (top 53%) — duration 23s, 2 items spaced 11.5s apart
  { text: 'せいやのカラコン1位なの草', lane: 4, duration: 23, delay: -3, size: 'clamp(1.05rem, 2vw, 1.6rem)' },
  { text: 'りくりゅう金メダル感動した😭😭', lane: 4, duration: 23, delay: -14.5, size: 'clamp(1.05rem, 2vw, 1.65rem)', tone: 'pink' },

  // Lane 5 (top 65%) — duration 19s, 2 items spaced 9.5s apart
  { text: '夜の踊り子 船首ダンス中毒', lane: 5, duration: 19, delay: -1, size: 'clamp(1.05rem, 2vw, 1.6rem)', tone: 'mint' },
  { text: 'ワホー！！！！！', lane: 5, duration: 19, delay: -10.5, size: 'clamp(1.15rem, 2.3vw, 1.85rem)', tone: 'pink' },

  // Lane 6 (top 76%) — duration 25s, 2 items spaced 12.5s apart
  { text: '888888888888', lane: 6, duration: 25, delay: -6, size: 'clamp(1rem, 1.8vw, 1.5rem)' },
  { text: 'ほんまやで☆なんでやねん☆しらんけど', lane: 6, duration: 25, delay: -18.5, size: 'clamp(1.05rem, 2vw, 1.65rem)', tone: 'pink' },

  // Lane 7 (top 87%) — duration 21s, 2 items spaced 10.5s apart
  { text: 'アテンション・デトックス大事', lane: 7, duration: 21, delay: -3.5, size: 'clamp(1rem, 1.9vw, 1.55rem)', tone: 'mint' },
  { text: '全120問サバイバル何問耐えられる？', lane: 7, duration: 21, delay: -14, size: 'clamp(1.05rem, 2vw, 1.65rem)', tone: 'pink' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  challenge,
  mastery,
  collection,
  relaxedMode,
  onToggleRelaxedMode,
  onStartMode,
  onOpenDictionary,
}) => {
  const allMastered = isAllModesMastered(mastery);
  const clearedCount = [mastery.standard, mastery.hard, mastery.top30].filter(Boolean).length;
  const dailyDone = collection.dailyQuizCompletedDate === getTodayDateKey();

  return (
    <div className="pop-in home-layout" style={{ position: 'relative' }}>
      {/* Niconico-Style Horizontal Danmaku Comments (Portaled to body for full 100vw sweep!) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="danmaku-layer" aria-hidden="true">
            {DANMAKU_COMMENTS.map((c, idx) => (
              <span
                key={idx}
                className={`danmaku-item ${c.tone === 'mint' ? 'tone-mint' : c.tone === 'pink' ? 'tone-pink' : ''}`}
                style={{
                  top: LANE_TOPS[c.lane],
                  fontSize: c.size,
                  animationDuration: `${c.duration}s`,
                  animationDelay: `${c.delay}s`,
                }}
              >
                {c.text}
              </span>
            ))}
          </div>,
          document.body
        )}

      {/* FULL-SCREEN FIRST VIEW (YouTuber Gacha style: Hero fills the viewport!) */}
      <div className="home-fullscreen-stage">
        {challenge && (
          <section
            className="challenge-banner pop-in"
            aria-label="友達からの挑戦状"
            style={{ width: '100%', position: 'relative', zIndex: 2 }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                  <Swords size={17} color="#4ADEAA" aria-hidden="true" />
                  <span style={{ fontWeight: 900, fontSize: 13.5, color: '#4ADEAA' }}>
                    {challenge.name} さんからの挑戦状！
                  </span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.55 }}>
                  {MODE_LABELS[challenge.mode]}：
                  <strong className="mono-font" style={{ fontSize: 16, marginLeft: 4 }}>
                    {challenge.mode === 'survival' && typeof challenge.survivalStreak === 'number'
                      ? `🔥 ${challenge.survivalStreak}問突破`
                      : `Z世代純度 ${challenge.purity}%`}
                  </strong>
                  （{challenge.grade}）
                </div>
              </div>
              <button
                type="button"
                className="neo-btn neo-btn-yellow neo-btn-sm"
                style={{ width: 'auto', minWidth: 220 }}
                onClick={() => onStartMode(challenge.mode)}
              >
                <Swords size={16} aria-hidden="true" />
                <span>同じモードで受けて立つ！</span>
              </button>
            </div>
          </section>
        )}

        <section className="home-hero-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 16 }}>
            <div className="home-eyebrow" style={{ marginBottom: 0 }}>
              <Sparkles size={13} aria-hidden="true" />
              <span>無料・全10問（120問収録）・約1分</span>
            </div>
            {collection.loginStreak >= 2 && (
              <span className="home-eyebrow" style={{ marginBottom: 0, color: 'var(--pink-text)' }}>
                🔥 連続 {collection.loginStreak}日目
              </span>
            )}
          </div>

          <h1 className="home-title" style={{ fontSize: 'clamp(2.45rem, 10vw, 4.1rem)', marginBottom: 16 }}>
            Z世代検定<span style={{ color: 'var(--pink-btn)', marginLeft: 6 }}>2026</span>
          </h1>

          <p className="home-lead" style={{ marginBottom: 28 }}>
            「ドパガキ」「フレネミー」「〇〇すぎて滅」…
            <br />
            2026年の流行クイズ10問で、あなたの<strong>Z世代純度＆16タイプ</strong>を診断！
          </p>

          {/* SINGLE MASSIVE UNMISTAKABLE START CTA */}
          <button
            type="button"
            className="neo-btn home-primary-cta"
            onClick={() => onStartMode('standard')}
          >
            <Play size={24} fill="currentColor" strokeWidth={2.2} aria-hidden="true" />
            <span className="home-primary-cta-label">検定をスタート！</span>
            <ArrowRight size={24} strokeWidth={2.6} className="cta-arrow" aria-hidden="true" />
          </button>

          <p className="home-cta-note">
            登録不要・終わると<strong>「Z世代認定免許証」</strong>＆ストーリー用9:16画像がすぐ届きます
          </p>
        </section>

        <div className="home-scroll-cue" aria-hidden="true">
          <ChevronDown size={14} />
          <span>スクロールで世代差ランキング・他のモードを見る</span>
        </div>
      </div>

      {/* BELOW THE FOLD: Visible cleanly upon scrolling */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {clearedCount > 0 && (
          <section className="home-preview-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 13.5 }}>
                <Trophy size={15} color="#B87A00" aria-hidden="true" />
                <span>制覇スタンプ帳（{clearedCount}/3）</span>
              </div>
              {allMastered && (
                <span style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--green-text)' }}>
                  🏆 完全制覇印解放済
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(['standard', 'hard', 'top30'] as PlayMode[]).map((m) => {
                const rec = mastery[m];
                return (
                  <div
                    key={m}
                    className="soft-panel"
                    style={{
                      padding: '8px 6px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 800 }}>
                      {m === 'standard' ? 'Z世代検定' : m === 'hard' ? '【裏】激ムズ' : 'TOP30'}
                    </div>
                    {rec ? (
                      <div className="mono-font" style={{ fontSize: 13, fontWeight: 900, color: 'var(--green-text)', marginTop: 2 }}>
                        <CheckCircle2 size={12} style={{ verticalAlign: 'middle', marginRight: 2 }} aria-hidden="true" />
                        {rec.bestPurity}%
                      </div>
                    ) : (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>未挑戦</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Quiet Collapsible Extra Modes & Settings */}
        <details className="home-more-drawer">
          <summary className="home-more-summary">
            <span>もっと遊ぶ・他のモード（🔥 サバイバル ／ 裏激ムズ ／ 今日の10問 ／ TOP30）</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="home-more-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 9 }}>
              <button
                type="button"
                className="home-sub-btn"
                style={{ borderColor: 'var(--pink-btn)', borderWidth: 2 }}
                onClick={() => onStartMode('survival')}
              >
                <span className="home-sub-icon" style={{ background: 'var(--pink-btn)', color: '#fff', borderColor: 'var(--pink-btn)' }} aria-hidden="true">
                  <Flame size={15} />
                </span>
                <div>
                  <div className="home-sub-title">🔥 Z世代サバイバル</div>
                  <div className="home-sub-desc">
                    {collection.bestSurvivalStreak > 0
                      ? `ライフ3・自己BEST ${collection.bestSurvivalStreak}問`
                      : 'ライフ3で全120問へ挑む！'}
                  </div>
                </div>
              </button>

              <button type="button" className="home-sub-btn" onClick={() => onStartMode('hard')}>
                <span className="home-sub-icon" aria-hidden="true">
                  <Skull size={15} color="#D61F6E" />
                </span>
                <div>
                  <div className="home-sub-title">裏・激ムズ検定</div>
                  <div className="home-sub-desc">深層ネットミーム10問</div>
                </div>
              </button>

              <button type="button" className="home-sub-btn" onClick={() => onStartMode('daily')}>
                <span className="home-sub-icon" aria-hidden="true">
                  <Calendar size={15} color="#047857" />
                </span>
                <div>
                  <div className="home-sub-title">今日の10問</div>
                  <div className="home-sub-desc">{dailyDone ? '本日クリア済✓' : '全員共通の日替わり'}</div>
                </div>
              </button>

              <button type="button" className="home-sub-btn" onClick={() => onStartMode('top30')}>
                <span className="home-sub-icon" aria-hidden="true">
                  <CheckSquare size={15} color="#0E7490" />
                </span>
                <div>
                  <div className="home-sub-title">TOP30 サクッと診断</div>
                  <div className="home-sub-desc">知ってる言葉をタップ</div>
                </div>
              </button>
            </div>

            <div className="home-relaxed-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <TimerOff size={14} aria-hidden="true" />
                <span>じっくりモード（最終問題の早押し制限なし）</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={relaxedMode}
                onClick={onToggleRelaxedMode}
                className={`home-switch ${relaxedMode ? 'on' : ''}`}
              >
                {relaxedMode ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </details>

        {/* Generation Gap TOP3 */}
        <section className="home-gap-section">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14.5 }}>
              <Flame size={16} color="var(--pink-btn)" aria-hidden="true" />
              <span>2026年 世代差速報 TOP3（「流行った」回答率の差）</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenDictionary('top30')}
              style={{
                background: 'none',
                border: 'none',
                padding: '4px 6px',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: 12.5,
                color: 'var(--ink)',
                textDecoration: 'underline',
              }}
            >
              全ランキングを見る →
            </button>
          </div>

          <div className="home-gap-grid">
            {GAP_TOP10.slice(0, 3).map((item) => (
              <div
                key={item.name}
                className="soft-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 13px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    className="mono-font"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: item.rank === 1 ? '#FFF0A8' : 'var(--card-bg)',
                      color: '#141414',
                      border: '1.5px solid rgba(20,20,20,0.2)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: 12,
                      flexShrink: 0,
                    }}
                  >
                    {item.rank}
                  </span>
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 14.5 }}>{item.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 700 }}>
                      Z世代 {item.genZRate}% / 上世代 {item.olderRate}%
                    </div>
                  </div>
                </div>
                <div
                  className="mono-font"
                  style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--pink-text)', whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  +{item.gapPt}pt
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
