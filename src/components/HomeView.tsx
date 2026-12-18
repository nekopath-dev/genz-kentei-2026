import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Flame,
  PackageOpen,
  Skull,
  Sparkles,
  Swords,
  TimerOff,
  Trophy,
  Zap,
} from 'lucide-react';
import { GAP_TOP10 } from '../data/rankings';
import { TREND_CARDS } from '../data/cards';
import { ChallengeData, MODE_LABELS } from '../utils/scoring';
import { CollectionState, isAllModesMastered, MasteryBook, PlayMode } from '../utils/storage';

interface HomeViewProps {
  challenge: ChallengeData | null;
  mastery: MasteryBook;
  collection: CollectionState;
  relaxedMode: boolean;
  onToggleRelaxedMode: () => void;
  onStartMode: (mode: PlayMode) => void;
  onOpenGacha: () => void;
  onOpenDictionary: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  challenge,
  mastery,
  collection,
  relaxedMode,
  onToggleRelaxedMode,
  onStartMode,
  onOpenGacha,
  onOpenDictionary,
}) => {
  const allMastered = isAllModesMastered(mastery);
  const clearedCount = [mastery.standard, mastery.hard, mastery.top30].filter(Boolean).length;
  const ownedCount = new Set(collection.ownedIds).size;

  return (
    <div className="pop-in home-layout">
      {/* Friend Challenge Banner (Full width when present!) */}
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
                （{challenge.grade}・脳内{challenge.mentalAge}歳）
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

      {/* LEFT COLUMN (PC) / TOP (Mobile): Calm White Hero + Single Clear Lime Primary CTA */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className="home-hero-card">
          <div className="home-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>2026年最新・全国1,114名公式調査準拠</span>
          </div>

          <h1 className="home-title">
            Z世代検定<span style={{ color: 'var(--pink-btn)', marginLeft: 5 }}>2026</span>
          </h1>

          <p className="home-lead">
            「ドパガキ」「フレネミー」「〇〇すぎて滅」…いくつ分かる？
            <br />
            あなたの<strong>Z世代純度・脳内年齢・16タイプ</strong>を90秒でガチ判定！
          </p>

          {/* THE SINGLE FOCAL PRIMARY CTA (Only neon-lime element on Home!) */}
          <button
            type="button"
            className="neo-btn home-primary-cta"
            onClick={() => onStartMode('standard')}
          >
            <Zap size={22} strokeWidth={2.8} aria-hidden="true" />
            <div style={{ textAlign: 'left', flex: 1 }}>
              <div style={{ fontSize: 17 }}>ガチZ世代検定をはじめる</div>
              <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>
                全10問・合格でZ世代免許証＆16タイプカード即発行
              </div>
            </div>
            <ArrowRight size={20} aria-hidden="true" />
          </button>

          <div className="home-cta-meta">
            <span>⏱ 約90秒</span>
            <span>・</span>
            <span>無料・登録不要</span>
            <span>・</span>
            <span>🪪 結果カード3種発行</span>
          </div>

          <hr className="home-divider" />

          {/* Secondary Modes (Quiet, clean, zero color-clash!) */}
          <div className="home-section-label">その他の遊び方</div>
          <div className="home-submode-grid">
            <button type="button" className="home-sub-btn" onClick={() => onStartMode('hard')}>
              <span className="home-sub-icon" aria-hidden="true">
                <Skull size={15} color="#C80064" />
              </span>
              <div>
                <div className="home-sub-title">【裏】激ムズ検定</div>
                <div className="home-sub-desc">上世代1.4%の壁・全10問</div>
              </div>
            </button>

            <button type="button" className="home-sub-btn" onClick={() => onStartMode('top30')}>
              <span className="home-sub-icon" aria-hidden="true">
                <CheckSquare size={15} color="#007799" />
              </span>
              <div>
                <div className="home-sub-title">TOP30チェッカー</div>
                <div className="home-sub-desc">30秒タップの速攻診断</div>
              </div>
            </button>
          </div>

          {/* Discreet 1-line Accessibility Toggle */}
          <div className="home-relaxed-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <TimerOff size={14} aria-hidden="true" />
              <span>じっくりモード（早押し制限なし）</span>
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
        </section>

        {/* Mastery Stamp Book (Only shown once user starts playing!) */}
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
                      background: rec ? '#F4FBE8' : '#FAFAF7',
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 800 }}>
                      {m === 'standard' ? 'ガチ検定' : m === 'hard' ? '【裏】激ムズ' : 'TOP30'}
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

      {/* RIGHT COLUMN (PC) / MIDDLE (Mobile): 1 Crisp License Card Sample + Quiet Sub Links */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className="home-preview-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontWeight: 900, fontSize: 14 }}>🪪 診断すると届く限定カード（例）</span>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>全16タイプ・4色</span>
          </div>

          {/* Clean, horizontal, crisp single License Card preview */}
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

            <div style={{ padding: '14px 13px', display: 'flex', gap: 12, alignItems: 'center' }}>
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
                👑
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
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>特級Z世代</span>
                </div>
                <div style={{ fontWeight: 900, fontSize: 16, lineHeight: 1.25 }}>2倍速ドパガキ王</div>
                <div className="mono-font" style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--green-text)', marginTop: 4 }}>
                  Z世代純度 94% ／ 脳内 19歳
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
            ＋ <strong>16タイプ・キャラカード</strong> ＆ <strong>脳内レシート</strong> の3種を画像保存できます
          </p>
        </section>

        {/* Quiet 2-column "More to play" Links (No competing loud colors!) */}
        <section className="home-preview-card" style={{ padding: '15px 16px' }}>
          <div className="home-section-label" style={{ marginBottom: 9 }}>おまけ・図鑑も遊ぶ</div>
          <div className="home-mini-links">
            <button type="button" className="home-sub-btn" onClick={onOpenGacha}>
              <span className="home-sub-icon" aria-hidden="true">
                <PackageOpen size={15} color="#B87A00" />
              </span>
              <div>
                <div className="home-sub-title">無料トレカガチャ</div>
                <div className="home-sub-desc">全30種・免許証に装着OK</div>
              </div>
            </button>

            <button type="button" className="home-sub-btn" onClick={onOpenDictionary}>
              <span className="home-sub-icon" aria-hidden="true">
                <BookOpen size={15} color="#141414" />
              </span>
              <div>
                <div className="home-sub-title">図鑑 ({ownedCount}/{TREND_CARDS.length})</div>
                <div className="home-sub-desc">流行語の意味＆全データ</div>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* FULL-WIDTH BELOW FOLD: Calm Generation Gap TOP3 Section */}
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
            <span>2026年 世代間ギャップ速報 TOP3（Z世代 vs 上世代）</span>
          </div>
          <button
            type="button"
            onClick={onOpenDictionary}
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
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#FAFAF7',
                border: '1.5px solid rgba(20,20,20,0.12)',
                borderRadius: 14,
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
                    background: item.rank === 1 ? '#FFF0A8' : '#ECECE6',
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
