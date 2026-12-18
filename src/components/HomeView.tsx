import React from 'react';
import {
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
      {/* LEFT COLUMN (PC) / TOP (Mobile) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {challenge && (
          <section className="challenge-banner pop-in" aria-label="友達からの挑戦状">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <Swords size={18} aria-hidden="true" />
              <span style={{ fontWeight: 900, fontSize: 13.5 }}>
                {challenge.name} さんからの挑戦状！
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.55, marginBottom: 10 }}>
              モード：<strong>{MODE_LABELS[challenge.mode]}</strong>
              <br />
              記録：<strong className="mono-font" style={{ fontSize: 16 }}>Z世代純度 {challenge.purity}%</strong>（{challenge.grade}・脳内{challenge.mentalAge}歳）
            </div>
            <button
              type="button"
              className="neo-btn neo-btn-yellow neo-btn-sm"
              onClick={() => onStartMode(challenge.mode)}
            >
              <Swords size={16} aria-hidden="true" />
              <span>同じ「{MODE_LABELS[challenge.mode]}」で受けて立つ！</span>
            </button>
          </section>
        )}

        {/* Hero Section */}
        <section className="hero-box">
          <div className="hero-kicker">
            <Sparkles size={13} aria-hidden="true" />
            2026年最新トレンド検定
          </div>
          <div className="floating-badge" aria-hidden="true">
            公式データ
            <br />
            完全準拠!!
          </div>
          <h1 className="hero-title">
            Z世代検定
            <span style={{ color: 'var(--pink-btn)', marginLeft: 4 }}>2026</span>
          </h1>
          <p className="hero-sub">
            <strong>ドパガキ・フレネミー・〇〇すぎて滅・クイヤ…</strong>
            <br />
            あなたの<strong>Z世代純度＆脳内年齢</strong>を90秒でガチ判定！
            <br />
            さらに<strong>無料トレンドガチャ</strong>で全30種のレアトレカを集めよう🎴
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            {['📊 1,114名公式調査', '⏱ 約90秒', '🪪 免許証＆レシート', '🎴 無料トレカガチャ'].map((chip) => (
              <span
                key={chip}
                style={{
                  background: 'rgba(255,255,255,0.92)',
                  border: '2px solid #141414',
                  borderRadius: 999,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                {chip}
              </span>
            ))}
          </div>
        </section>

        {/* Main Launchpad Card */}
        <section className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            className="neo-btn btn-sheen"
            style={{ padding: '16px 18px' }}
            onClick={() => onStartMode('standard')}
          >
            <Zap size={22} strokeWidth={2.8} aria-hidden="true" />
            <div style={{ textAlign: 'left', flex: 1 }}>
              <div style={{ fontSize: 17 }}>ガチZ世代検定をはじめる</div>
              <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.88 }}>
                全10問・約90秒／クリアで +30 Z-PT＆トレカ解放！
              </div>
            </div>
            <span className="mono-font" style={{ fontSize: 19 }} aria-hidden="true">
              →
            </span>
          </button>

          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 900,
                color: 'var(--ink-muted)',
                marginBottom: 7,
              }}
            >
              その他の遊び方
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="mode-sub-btn"
                onClick={() => onStartMode('hard')}
              >
                <div
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'var(--pink-btn)' }}
                  aria-hidden="true"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: 'var(--pink-btn)',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    <Skull size={15} />
                  </span>
                  <span style={{ fontWeight: 900, fontSize: 13.5 }}>【裏】激ムズ検定</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', lineHeight: 1.38 }}>
                  上世代1.4%の壁に挑む全10問
                </div>
              </button>

              <button
                type="button"
                className="mode-sub-btn"
                onClick={() => onStartMode('top30')}
              >
                <div
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'var(--cyan)' }}
                  aria-hidden="true"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: 'var(--cyan)',
                      color: '#141414',
                      border: '1.5px solid #141414',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    <CheckSquare size={15} />
                  </span>
                  <span style={{ fontWeight: 900, fontSize: 13.5 }}>TOP30チェッカー</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', lineHeight: 1.38 }}>
                  30秒タップだけのスピード診断
                </div>
              </button>
            </div>
          </div>

          <div
            className="soft-panel"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '9px 12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 800 }}>
              <TimerOff size={15} aria-hidden="true" />
              <span>じっくりモード（早押し制限なし）</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={relaxedMode}
              onClick={onToggleRelaxedMode}
              style={{
                minWidth: 58,
                minHeight: 34,
                borderRadius: 999,
                border: '2px solid #141414',
                background: relaxedMode ? '#00C853' : '#FFFFFF',
                color: '#141414',
                fontWeight: 900,
                fontSize: 12,
                cursor: 'pointer',
                padding: '0 10px',
              }}
            >
              {relaxedMode ? 'ON' : 'OFF'}
            </button>
          </div>
        </section>

        {/* 3-Mode Mastery Stamp Book */}
        {clearedCount > 0 && (
          <section className="neo-card" style={{ padding: '14px 16px', background: allMastered ? '#FFFBE0' : '#FFFFFF' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14 }}>
                <Trophy size={16} color="#B87A00" aria-hidden="true" />
                <span>あなたの制覇スタンプ帳（{clearedCount}/3）</span>
              </div>
              {allMastered && (
                <span className="sticker-tag" style={{ background: '#FFE600', fontSize: 11 }}>
                  🏆 完全制覇印解放!
                </span>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
              {(['standard', 'hard', 'top30'] as PlayMode[]).map((m) => {
                const rec = mastery[m];
                return (
                  <div
                    key={m}
                    className="soft-panel"
                    style={{
                      padding: '8px 6px',
                      textAlign: 'center',
                      background: rec ? '#F2FFE0' : 'var(--surface-soft)',
                      borderColor: rec ? 'var(--green-text)' : undefined,
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 900 }}>
                      {m === 'standard' ? 'ガチ検定' : m === 'hard' ? '【裏】激ムズ' : 'TOP30'}
                    </div>
                    {rec ? (
                      <div className="mono-font" style={{ fontSize: 13, fontWeight: 900, color: 'var(--green-text)', marginTop: 3 }}>
                        <CheckCircle2 size={12} style={{ verticalAlign: 'middle', marginRight: 2 }} aria-hidden="true" />
                        {rec.bestPurity}%
                      </div>
                    ) : (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 3 }}>未挑戦</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* RIGHT COLUMN (PC) / BOTTOM (Mobile) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* NEW: YouTuber Gacha Inspired Quick Booster Pack Banner */}
        <section
          className="neo-card"
          style={{
            background: 'linear-gradient(135deg, #FFF7DF 0%, #FFE8F4 55%, #E0FAFF 100%)',
            padding: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="sticker-tag" style={{ background: '#141414', color: '#FFE600', fontSize: 11 }}>
              NEW・1秒で引ける！
            </span>
            <span className="mono-font" style={{ fontSize: 12, fontWeight: 900 }}>
              図鑑 {ownedCount}/{TREND_CARDS.length}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div
              className="holo-wrap"
              style={{
                width: 64,
                height: 82,
                borderRadius: 12,
                border: '2.5px solid #141414',
                background: 'linear-gradient(135deg, #FF2E93, #FFE600, #00D4FF)',
                boxShadow: '3px 3px 0 #141414',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              <span style={{ fontSize: 28 }}>🎴</span>
              <span className="mono-font" style={{ fontSize: 9, fontWeight: 900, background: '#141414', color: '#FFE600', padding: '1px 5px', borderRadius: 4 }}>
                LR 5%
              </span>
            </div>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: 16.5, fontWeight: 900 }}>
                2026トレンドカードガチャ
              </h2>
              <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#2b2b2b', lineHeight: 1.48 }}>
                「ドパガキ」「フレネミー」など全30種をLR〜Rのキラキラトレカ化！無料でパック開封＆図鑑コンプを狙おう✨
              </p>
            </div>
          </div>

          <button type="button" className="neo-btn neo-btn-yellow neo-btn-sm" onClick={onOpenGacha}>
            <PackageOpen size={17} aria-hidden="true" />
            <span>無料でトレンドパックを開封する →</span>
          </button>
        </section>

        {/* Reward Preview Teaser */}
        <section className="neo-card" style={{ padding: '15px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ fontWeight: 900, fontSize: 14 }}>🎁 検定すると3種の限定カードが即発行！</div>
            <span className="sticker-tag" style={{ background: 'var(--lime)', fontSize: 11, padding: '2px 8px' }}>
              全16タイプ
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.22fr 1fr', gap: 10, alignItems: 'stretch' }}>
            <div
              style={{
                border: '2px solid #141414',
                borderRadius: 14,
                overflow: 'hidden',
                background: '#FFFFFF',
                boxShadow: '3px 3px 0 #141414',
                transform: 'rotate(-1deg)',
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #FFE600, #FFB800)',
                  borderBottom: '2px solid #141414',
                  padding: '5px 8px',
                  fontSize: 11,
                  fontWeight: 900,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>🪪 Z世代免許証</span>
                <span>★優良</span>
              </div>
              <div style={{ padding: '8px', fontSize: 11.5, fontWeight: 800, lineHeight: 1.45 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 22 }}>👑</span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 900 }}>特級Z世代</div>
                    <div className="mono-font" style={{ fontSize: 11, color: 'var(--pink-text)' }}>
                      純度 96% / 18歳
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                  ゴールド/ブルー/返納の4色展開
                </div>
              </div>
            </div>

            <div
              style={{
                border: '2px solid #141414',
                borderRadius: 14,
                background: '#FAF9F2',
                boxShadow: '3px 3px 0 #141414',
                padding: '8px 9px',
                transform: 'rotate(1.2deg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div className="mono-font" style={{ fontSize: 11, fontWeight: 900, textAlign: 'center', borderBottom: '1.5px dashed #141414', paddingBottom: 4 }}>
                  🧾 脳内レシート
                </div>
                <div className="mono-font" style={{ fontSize: 10.5, marginTop: 5, lineHeight: 1.5 }}>
                  <div>ドパガキ +22.9pt</div>
                  <div>フレネミー +26.5pt</div>
                  <div style={{ color: 'var(--green-text)', fontWeight: 800 }}>TOTAL 96.0%</div>
                </div>
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--ink-muted)', marginTop: 4 }}>
                ストーリー＆メンション枠付
              </div>
            </div>
          </div>
        </section>

        {/* Generation Gap TOP 3 */}
        <section className="neo-card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14.5 }}>
              <Flame size={17} color="var(--pink-btn)" aria-hidden="true" />
              <span>2026年 世代間ギャップ速報 TOP3</span>
            </div>
            <span className="sticker-tag" style={{ fontSize: 11, padding: '2px 8px' }}>
              Z世代 vs 上世代
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {GAP_TOP10.slice(0, 3).map((item) => (
              <div
                key={item.name}
                className="soft-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span
                    className="mono-font"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: item.rank === 1 ? '#FFE600' : item.rank === 2 ? '#C8FF2E' : '#00D4FF',
                      border: '2px solid #141414',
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
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 700 }}>
                      Z世代 {item.genZRate}% ／ 上世代 {item.olderRate}%
                    </div>
                  </div>
                </div>
                <div
                  className="mono-font"
                  style={{
                    background: '#141414',
                    color: '#C8FF2E',
                    padding: '4px 9px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  +{item.gapPt}pt
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            style={{ marginTop: 12 }}
            onClick={onOpenDictionary}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>トレカ図鑑＆2026年トレンド全データを見る</span>
          </button>
        </section>
      </div>
    </div>
  );
};
