import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CalendarCheck,
  CaretDown,
  CheckCircle,
  ClockCounterClockwise,
  Fire,
  IdentificationCard,
  Lightning,
  Newspaper,
  Play,
  Skull,
  Sparkle,
  Sword,
  Timer,
  Trophy,
  X,
} from '@phosphor-icons/react';
import { GAP_TOP10 } from '../data/rankings';
import { findArchetypeByCode } from '../data/archetypes';
import { getTimeUntilNextJstMidnight, getTodayDateKey } from '../data/questions';
import { ChallengeData, MODE_LABELS } from '../utils/scoring';
import { ArchetypeAvatar } from './ArchetypeAvatar';
import { MODE_ORDER, MODE_THEMES } from '../utils/modeThemes';
import { trackEvent } from '../utils/analytics';
import {
  CollectionState,
  isAllModesMastered,
  isDailyQuizDoneForDate,
  MasteryBook,
  PlayMode,
  ResultHistoryEntry,
  ThemeMode,
} from '../utils/storage';

interface HomeViewProps {
  selectedMode: PlayMode;
  onSelectMode: (mode: PlayMode) => void;
  theme: ThemeMode;
  challenge: ChallengeData | null;
  onDismissChallenge: () => void;
  timeAttack: boolean;
  onToggleTimeAttack: () => void;
  mastery: MasteryBook;
  collection: CollectionState;
  latestHistory: ResultHistoryEntry | null;
  historyCount: number;
  onOpenLatestResult: () => void;
  onStartMode: (mode: PlayMode) => void;
  onOpenGacha: () => void;
  onOpenDictionary: (tab?: 'binder' | 'types' | 'history' | 'words' | 'gap' | 'top30') => void;
}

interface DanmakuSpec {
  text: string;
  lane: number; // 0..7 distinct non-overlapping horizontal lanes
  duration: number;
  delay: number;
  size: string;
  tone?: 'mint' | 'pink';
}

const LANE_TOPS = ['8%', '19%', '30%', '41%', '53%', '65%', '76%', '87%'];

/**
 * ニコニコ動画風の弾幕キーワード（ネタバレ一切なし・純粋な2026トレンドワードのみ！）
 * 8本の独立レーン×各2本・ちょうど半周期ずらしでスマホ幅でも絶対に重ならない設計
 */
const DANMAKU_KEYWORDS: DanmakuSpec[] = [
  { text: 'ドパガキ', lane: 0, duration: 22, delay: -2, size: 'clamp(1.1rem, 2.2vw, 1.8rem)', tone: 'mint' },
  { text: '〇〇すぎて滅', lane: 0, duration: 22, delay: -13, size: 'clamp(1.15rem, 2.3vw, 1.85rem)', tone: 'pink' },

  { text: 'フレネミー', lane: 1, duration: 18, delay: -4, size: 'clamp(1.05rem, 2vw, 1.65rem)' },
  { text: 'もっちゅりん', lane: 1, duration: 18, delay: -13, size: 'clamp(1.1rem, 2.1vw, 1.7rem)', tone: 'mint' },

  { text: 'ミントコア', lane: 2, duration: 24, delay: -1.5, size: 'clamp(1.15rem, 2.2vw, 1.8rem)', tone: 'mint' },
  { text: 'クイヤ', lane: 2, duration: 24, delay: -13.5, size: 'clamp(1.05rem, 2vw, 1.6rem)' },

  { text: 'ヤニねこ', lane: 3, duration: 20, delay: -5.5, size: 'clamp(1.1rem, 2.1vw, 1.75rem)', tone: 'pink' },
  { text: 'りくりゅう', lane: 3, duration: 20, delay: -15.5, size: 'clamp(1.05rem, 2vw, 1.65rem)' },

  { text: '夜の踊り子', lane: 4, duration: 23, delay: -3, size: 'clamp(1.05rem, 2vw, 1.65rem)' },
  { text: 'ChatGPT構文', lane: 4, duration: 23, delay: -14.5, size: 'clamp(1.1rem, 2.1vw, 1.7rem)', tone: 'pink' },

  { text: 'ワホー', lane: 5, duration: 19, delay: -1, size: 'clamp(1.2rem, 2.3vw, 1.9rem)', tone: 'mint' },
  { text: 'パペットスンスン', lane: 5, duration: 19, delay: -10.5, size: 'clamp(1.05rem, 2vw, 1.65rem)', tone: 'pink' },

  { text: 'モナキ', lane: 6, duration: 25, delay: -6, size: 'clamp(1.1rem, 2vw, 1.65rem)' },
  { text: '平成プリ', lane: 6, duration: 25, delay: -18.5, size: 'clamp(1.1rem, 2.1vw, 1.7rem)', tone: 'pink' },

  { text: 'setlog', lane: 7, duration: 21, delay: -3.5, size: 'clamp(1.05rem, 2vw, 1.65rem)', tone: 'mint' },
  { text: 'せいやのカラコン', lane: 7, duration: 21, delay: -14, size: 'clamp(1.05rem, 2vw, 1.65rem)' },
];

function renderModeIcon(mode: PlayMode, size = 15, color?: string) {
  switch (mode) {
    case 'standard':
      return <Lightning size={size} color={color} aria-hidden="true" />;
    case 'survival':
      return <Fire size={size} color={color} aria-hidden="true" />;
    case 'hard':
      return <Skull size={size} color={color} aria-hidden="true" />;
    case 'daily':
      return <CalendarCheck size={size} color={color} aria-hidden="true" />;
    case 'news':
      return <Newspaper size={size} color={color} aria-hidden="true" />;
  }
}

export const HomeView: React.FC<HomeViewProps> = ({
  selectedMode,
  onSelectMode,
  theme,
  challenge,
  onDismissChallenge,
  timeAttack,
  onToggleTimeAttack,
  mastery,
  collection,
  latestHistory,
  historyCount,
  onOpenLatestResult,
  onStartMode,
  onOpenDictionary,
}) => {
  const allMastered = isAllModesMastered(mastery);
  const clearedCount = [mastery.standard, mastery.hard, mastery.survival].filter(Boolean).length;
  const dailyDone = isDailyQuizDoneForDate(collection, getTodayDateKey());
  const [countdown, setCountdown] = useState(() => getTimeUntilNextJstMidnight());
  useEffect(() => {
    if (selectedMode !== 'daily') return;
    const id = window.setInterval(() => setCountdown(getTimeUntilNextJstMidnight()), 1000);
    return () => window.clearInterval(id);
  }, [selectedMode]);

  const activeTheme = MODE_THEMES[selectedMode];
  const isDark = theme === 'dark';

  const modeAccentText = isDark ? activeTheme.accentDarkText : activeTheme.accentColor;
  const modeTintBg = isDark ? activeTheme.tintBgDark : activeTheme.tintBgLight;

  const eyebrowLabel =
    selectedMode === 'survival' && collection.bestSurvivalStreak > 0
      ? `ライフ3・自己ベスト ${collection.bestSurvivalStreak}問`
      : selectedMode === 'daily' && dailyDone
        ? `本日分クリア済✓（次回更新まで ${countdown}）`
        : activeTheme.eyebrow;

  const ctaButtonLabel =
    selectedMode === 'daily' && dailyDone
      ? '練習モードで再挑戦！'
      : activeTheme.ctaLabel;

  const ctaNoteLabel =
    selectedMode === 'daily' && dailyDone
      ? `毎日0時（日本時間）リセット・練習回は報酬＆限定タイプ対象外`
      : activeTheme.ctaNote;

  const canTimeAttack =
    selectedMode === 'standard' || selectedMode === 'hard' || selectedMode === 'news';

  return (
    <div className="pop-in home-layout" style={{ position: 'relative' }}>
      {/* Niconico-Style Spoiler-Free Keyword Danmaku (Portaled to body for full 100vw sweep!) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="danmaku-layer" aria-hidden="true">
            {DANMAKU_KEYWORDS.map((c, idx) => (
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

      {/* FULL-SCREEN FIRST VIEW (Hero + Clear Visible Mode Switcher + Single Focal CTA) */}
      <div className="home-fullscreen-stage">
        {challenge && (() => {
          const challengerArch = findArchetypeByCode(challenge.archetypeCode);
          return (
          <section
            className="challenge-banner pop-in"
            aria-label="友達からの挑戦状"
            style={{ width: '100%', position: 'relative', zIndex: 2 }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 11, flex: '1 1 230px', minWidth: 0 }}>
                {challengerArch && (
                  <ArchetypeAvatar
                    archetype={challengerArch}
                    size={50}
                    avatarStyle={challenge.avatarStyle ?? 'auto'}
                  />
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                    <Sword size={17} color="#4ADEAA" aria-hidden="true" />
                    <span style={{ fontWeight: 900, fontSize: 13.5, color: '#4ADEAA' }}>
                      <span data-clarity-mask="true">{challenge.name}</span> さんからの挑戦状！
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.5 }}>
                    {MODE_LABELS[challenge.mode]}：
                    <strong className="mono-font" style={{ fontSize: 16, marginLeft: 4 }}>
                      {challenge.mode === 'survival' && typeof challenge.survivalStreak === 'number'
                        ? `${challenge.survivalStreak}問突破`
                        : `Z世代純度 ${challenge.purity}%`}
                    </strong>
                    <span style={{ opacity: 0.9, marginLeft: 4 }}>
                      （{challengerArch ? challengerArch.name : challenge.grade}）
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="neo-btn neo-btn-yellow neo-btn-sm"
                  style={{ width: 'auto', minWidth: 196 }}
                  onClick={() => {
                    trackEvent('challenge_accept', { challenge_mode: challenge.mode });
                    onStartMode(challenge.mode);
                  }}
                >
                  <Sword size={17} aria-hidden="true" />
                  <span>同じモードで受けて立つ！</span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ minHeight: 34, padding: '4px 9px', background: 'rgba(255,255,255,0.12)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)' }}
                  onClick={onDismissChallenge}
                  aria-label="挑戦状を閉じる"
                  title="挑戦状を閉じる"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </section>
          );
        })()}

        <section
          className="home-hero-card"
          style={{
            borderColor: selectedMode === 'standard' ? undefined : activeTheme.accentBg,
            boxShadow:
              selectedMode === 'standard'
                ? undefined
                : isDark
                  ? `6px 6px 0 ${activeTheme.accentBg}88`
                  : `7px 7px 0 ${activeTheme.accentBg}`,
          }}
        >
          {/* Visible Mode Switcher Pill Bar with Arrow-Key Navigation (WCAG AA) */}
          <div
            className="mode-switcher"
            role="tablist"
            aria-label="検定モードを選ぶ"
            onKeyDown={(e) => {
              const curIdx = MODE_ORDER.indexOf(selectedMode);
              let nextIdx = -1;
              if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % MODE_ORDER.length;
              else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + MODE_ORDER.length) % MODE_ORDER.length;
              else if (e.key === 'Home') nextIdx = 0;
              else if (e.key === 'End') nextIdx = MODE_ORDER.length - 1;
              if (nextIdx >= 0) {
                e.preventDefault();
                const nextMode = MODE_ORDER[nextIdx];
                onSelectMode(nextMode);
                const tabs = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                tabs[nextIdx]?.focus();
              }
            }}
          >
            {MODE_ORDER.map((m) => {
              const meta = MODE_THEMES[m];
              const isActive = selectedMode === m;
              return (
                <div key={m} className="mode-pill-slot">
                  {m === 'standard' && (
                    <span className="mode-recommend-tag" aria-hidden="true">
                      迷ったらこれ！
                    </span>
                  )}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    className={`mode-pill ${isActive ? 'active' : ''}`}
                    style={
                      isActive
                        ? {
                            background: meta.accentBg,
                            color: meta.accentText,
                          }
                        : undefined
                    }
                    onClick={() => {
                      trackEvent(`home_mode_tab_${m}`);
                      onSelectMode(m);
                    }}
                  >
                    {renderModeIcon(m, 15, isActive ? meta.accentText : undefined)}
                    <span>{meta.shortLabel}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* SINGLE Clean Badge ABOVE Title (No duplicate subtitle chip below!) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 10 }}>
            <div
              key={selectedMode}
              className="home-eyebrow pop-in"
              style={{
                marginBottom: 0,
                background: modeTintBg,
                color: modeAccentText,
              }}
            >
              <Sparkle size={14} color={modeAccentText} aria-hidden="true" />
              <span>{eyebrowLabel}</span>
            </div>
            {collection.loginStreak >= 2 && (
              <span
                className="home-eyebrow"
                style={{
                  marginBottom: 0,
                  background: isDark ? '#331526' : '#FDE8F1',
                  color: 'var(--pink-text)',
                }}
              >
                <Fire size={14} aria-hidden="true" />
                <span>連続 {collection.loginStreak}日目</span>
              </span>
            )}
          </div>

          <h1 className="home-title" style={{ fontSize: 'clamp(1.78rem, 7.6vw, 3.7rem)', marginBottom: 14, whiteSpace: 'nowrap' }}>
            <span
              className="home-title-hash"
              aria-hidden="true"
              style={{
                color: selectedMode === 'standard' ? 'var(--pink-btn)' : modeAccentText,
              }}
            >
              #
            </span>
            Z世代検定
            <span
              style={{
                color: selectedMode === 'standard' ? 'var(--pink-btn)' : modeAccentText,
                marginLeft: 5,
                transition: 'color 0.2s ease',
              }}
            >
              2026
            </span>
          </h1>

          <p className="home-lead" style={{ marginBottom: 22 }}>
            {activeTheme.leadLine1}
            <br />
            {activeTheme.leadLine2}
          </p>

          {/* SINGLE MASSIVE UNMISTAKABLE START CTA (Morphs cleanly per mode!) */}
          <button
            type="button"
            className={`neo-btn home-primary-cta ${activeTheme.accentText === '#FFFFFF' ? 'neo-btn-mode-dark' : ''}`}
            style={{
              background: activeTheme.accentBg,
              color: activeTheme.accentText,
            }}
            onClick={() => onStartMode(selectedMode)}
          >
            <Play size={24} weight="fill" aria-hidden="true" />
            <span className="home-primary-cta-label">{ctaButtonLabel}</span>
            <ArrowRight size={24} weight="bold" className="cta-arrow" aria-hidden="true" />
          </button>

          <p className="home-cta-note">{ctaNoteLabel}</p>

          {canTimeAttack && (
            <button
              type="button"
              role="switch"
              aria-checked={timeAttack}
              onClick={() => {
                trackEvent(timeAttack ? 'home_time_attack_off' : 'home_time_attack_on');
                onToggleTimeAttack();
              }}
              style={{
                marginTop: 8,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 999,
                border: `2px solid ${timeAttack ? 'var(--pink-btn)' : 'var(--ink-muted)'}`,
                background: timeAttack ? (isDark ? '#331526' : '#FDF2F8') : 'transparent',
                color: timeAttack ? 'var(--pink-text)' : 'var(--ink-muted)',
                fontSize: 11.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              <Timer size={14} weight={timeAttack ? 'fill' : 'regular'} aria-hidden="true" />
              <span>全問10秒タイムアタック：{timeAttack ? 'ON（5問以上正解で+15 Z-PT）' : 'OFF'}</span>
            </button>
          )}
        </section>

        {/* Quick return to latest Result & History (visible only after playing at least once!) */}
        {latestHistory && (
          <div className="home-history-bar" aria-label="前回の診断結果">
            <button
              type="button"
              className="home-history-main"
              onClick={() => {
                trackEvent('home_reopen_latest_result');
                onOpenLatestResult();
              }}
            >
              <IdentificationCard size={19} color="var(--green-text)" aria-hidden="true" />
              <div style={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--ink-muted)' }}>
                  前回の結果をもう一度見る
                </div>
                <div style={{ fontSize: 13, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {latestHistory.result.archetype.name}（
                  {latestHistory.result.mode === 'survival'
                    ? `${latestHistory.result.survivalStreak ?? latestHistory.result.scoreCount}問突破`
                    : `純度${latestHistory.result.purity}%`}
                  ）
                </div>
              </div>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ minHeight: 38, padding: '6px 11px', fontSize: 12, flexShrink: 0 }}
              onClick={() => onOpenDictionary('history')}
            >
              <ClockCounterClockwise size={15} aria-hidden="true" />
              <span>履歴 ({historyCount})</span>
            </button>
          </div>
        )}

        <div className="home-scroll-cue" aria-hidden="true">
          <CaretDown size={14} weight="bold" />
          <span>スクロールで世代差ランキングを見る</span>
        </div>
      </div>

      {/* BELOW THE FOLD: Mastery Stamp Book & Generation Gap TOP3 */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {clearedCount > 0 && (
          <section className="home-preview-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 13.5 }}>
                <Trophy size={16} color="#D97706" aria-hidden="true" />
                <span>制覇スタンプ帳（{clearedCount}/3）</span>
              </div>
              {allMastered && (
                <span style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--green-text)' }}>
                  完全制覇印解放済
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {(['standard', 'hard', 'survival'] as PlayMode[]).map((m) => {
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
                      {m === 'standard' ? 'ガチ10問' : m === 'hard' ? '【裏】激ムズ' : 'サバイバル'}
                    </div>
                    {rec ? (
                      <div className="mono-font" style={{ fontSize: 13, fontWeight: 900, color: 'var(--green-text)', marginTop: 2 }}>
                        <CheckCircle size={13} style={{ verticalAlign: 'middle', marginRight: 2 }} aria-hidden="true" />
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
              <Fire size={18} color="var(--pink-btn)" aria-hidden="true" />
              <span>2026年 世代差速報 TOP3（「流行った」回答率の差）</span>
            </div>
            <button
              type="button"
              onClick={() => {
                trackEvent('home_gap_ranking_click');
                onOpenDictionary('gap');
              }}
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
                      background: item.rank === 1 ? '#FDE68A' : 'var(--card-bg)',
                      color: item.rank === 1 ? '#121A18' : 'var(--ink)',
                      border: '1.5px solid var(--ink-muted)',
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
        {/* Bonus Mode: 2026 General News & Current Events (kept neatly below the fold!) */}
        <section
          className="home-preview-card"
          style={{
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: isDark ? '#2E210C' : '#FEF3C7',
                border: '2px solid #D97706',
                color: isDark ? '#FDE68A' : '#B45309',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              <Newspaper size={20} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 900,
                    background: '#D97706',
                    color: '#FFFFFF',
                    padding: '1px 7px',
                    borderRadius: 999,
                  }}
                >
                  おまけモード
                </span>
                <span style={{ fontSize: 14, fontWeight: 900 }}>2026年ニュース＆時事検定</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 2 }}>
                今年の漢字・日経トレンディ・五輪・話題作など一般ニュース49問から10問出題！
              </div>
            </div>
          </div>
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            style={{ width: 'auto', minWidth: 116 }}
            onClick={() => {
              trackEvent('home_bonus_news_start');
              onStartMode('news');
            }}
          >
            <span>挑戦する</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>
      </div>
    </div>
  );
};
