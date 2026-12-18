import React from 'react';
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
    <div className="pop-in home-layout">
      {challenge && (
        <section
          className="challenge-banner pop-in"
          aria-label="友達からの挑戦状"
          style={{ gridColumn: '1 / -1' }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                <Swords size={17} color="#FFE600" aria-hidden="true" />
                <span style={{ fontWeight: 900, fontSize: 13.5, color: '#FFE600' }}>
                  {challenge.name} さんからの挑戦状！
                </span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.55 }}>
                {MODE_LABELS[challenge.mode]}：
                <strong className="mono-font" style={{ fontSize: 16, marginLeft: 4 }}>
                  Z世代純度 {challenge.purity}%
                </strong>
                （{challenge.grade}・{challenge.trendEraLabel}）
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

      {/* LEFT COLUMN: Ultra-Clear Single-Action Hero (Zero competing mode boxes!) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className="home-hero-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 14 }}>
            <div className="home-eyebrow" style={{ marginBottom: 0 }}>
              <Sparkles size={13} aria-hidden="true" />
              <span>無料・10問出題（全76問収録）・約1分</span>
            </div>
            {collection.loginStreak >= 2 && (
              <span className="home-eyebrow" style={{ marginBottom: 0, color: 'var(--pink-text)' }}>
                🔥 連続 {collection.loginStreak}日目
              </span>
            )}
          </div>

          <h1 className="home-title">
            Z世代検定<span style={{ color: 'var(--pink-btn)', marginLeft: 5 }}>2026</span>
          </h1>

          <p className="home-lead" style={{ marginBottom: 22 }}>
            「ドパガキ」「フレネミー」「〇〇すぎて滅」…
            <br />
            2026年の流行クイズ10問で、あなたの<strong>Z世代純度＆16タイプ</strong>を診断！
          </p>

          {/* THE ONE UNMISTAKABLE START BUTTON */}
          <button
            type="button"
            className="neo-btn home-primary-cta"
            onClick={() => onStartMode('standard')}
          >
            <Play size={22} fill="currentColor" strokeWidth={2.2} aria-hidden="true" />
            <span className="home-primary-cta-label">検定をスタート！</span>
            <ArrowRight size={22} strokeWidth={2.6} aria-hidden="true" />
          </button>

          <p className="home-cta-note">
            登録不要・終わると<strong>「Z世代認定免許証」</strong>＆SNS用カードがすぐ届きます
          </p>
        </section>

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
      </div>

      {/* RIGHT COLUMN: Pure Reward Preview (Non-competing visual showcase) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className="home-preview-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontWeight: 900, fontSize: 14 }}>診断すると届く限定カード（例）</span>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>全16タイプ・4色</span>
          </div>

          <div className="home-sample-license">
            <div
              style={{
                background: '#FFE066',
                borderBottom: '2px solid #141414',
                padding: '8px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 900,
                fontSize: 13,
                color: '#141414',
              }}
            >
              <span>Z世代認定免許証</span>
              <span
                className="mono-font"
                style={{
                  background: '#141414',
                  color: '#FFE600',
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 999,
                }}
              >
                ★ 優良ゴールド
              </span>
            </div>

            <div style={{ padding: '14px 13px', display: 'flex', gap: 12, alignItems: 'center', color: '#141414' }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 16,
                  background: '#FFF7DF',
                  border: '2px solid #141414',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 34,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                ⚡
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <span
                    className="mono-font"
                    style={{
                      background: '#C80064',
                      color: '#FFFFFF',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '1px 7px',
                      borderRadius: 6,
                    }}
                  >
                    DPGK
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#555' }}>特級Z世代</span>
                </div>
                <div style={{ fontWeight: 900, fontSize: 16, lineHeight: 1.25 }}>2倍速ドパガキ王</div>
                <div className="mono-font" style={{ fontSize: 12.5, fontWeight: 800, color: '#007A33', marginTop: 4 }}>
                  純度 94% ／ 偏差値 72 ／ 2026最前線
                </div>
              </div>
            </div>

            <div
              style={{
                background: '#F6F5EE',
                borderTop: '1.5px dashed rgba(20,20,20,0.2)',
                padding: '7px 12px',
                fontSize: 11.5,
                fontWeight: 700,
                color: '#333',
              }}
            >
              条件：2時間映画を観るときは必ず1.75倍速以上を維持
            </div>
          </div>

          <p style={{ margin: '10px 0 0', fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', textAlign: 'center' }}>
            ＋ <strong>16タイプ縦長カード(9:16)</strong> ＆ <strong>脳内レシート(9:16)</strong> を即保存できます
          </p>
        </section>
      </div>

      {/* FULL-WIDTH BELOW FOLD: Quiet Collapsible Extra Modes & Settings */}
      <details className="home-more-drawer">
        <summary className="home-more-summary">
          <span>もっと遊ぶ・他のモード（裏激ムズ ／ 今日の10問 ／ TOP30）</span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="home-more-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 9 }}>
            <button type="button" className="home-sub-btn" onClick={() => onStartMode('hard')}>
              <span className="home-sub-icon" aria-hidden="true">
                <Skull size={15} color="#C80064" />
              </span>
              <div>
                <div className="home-sub-title">裏・激ムズ検定</div>
                <div className="home-sub-desc">深層ネットミーム10問</div>
              </div>
            </button>

            <button type="button" className="home-sub-btn" onClick={() => onStartMode('daily')}>
              <span className="home-sub-icon" aria-hidden="true">
                <Calendar size={15} color="#007A33" />
              </span>
              <div>
                <div className="home-sub-title">今日の10問</div>
                <div className="home-sub-desc">{dailyDone ? '本日クリア済✓' : '全員共通の日替わり'}</div>
              </div>
            </button>

            <button type="button" className="home-sub-btn" onClick={() => onStartMode('top30')}>
              <span className="home-sub-icon" aria-hidden="true">
                <CheckSquare size={15} color="#007799" />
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

      {/* FULL-WIDTH BELOW FOLD: Generation Gap TOP3 */}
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
              <div className="mono-font" style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--pink-text)' }}>
                +{item.gapPt}pt
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
