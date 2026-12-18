import React from 'react';
import { BookOpen, CheckSquare, Flame, Skull, Sparkles, Swords, Zap } from 'lucide-react';
import { GAP_TOP10 } from '../data/rankings';
import { ChallengeData } from '../utils/scoring';

interface HomeViewProps {
  nickname: string;
  onNicknameChange: (v: string) => void;
  challenge: ChallengeData | null;
  onStartStandard: () => void;
  onStartHard: () => void;
  onStartTop30: () => void;
  onOpenDictionary: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  nickname,
  onNicknameChange,
  challenge,
  onStartStandard,
  onStartHard,
  onStartTop30,
  onOpenDictionary,
}) => {
  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Friend Challenge Banner */}
      {challenge && (
        <div className="challenge-banner pop-in">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Swords size={18} />
            <span style={{ fontWeight: 900, fontSize: 13 }}>
              {challenge.name} さんからの挑戦状が届いています！
            </span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.5 }}>
            記録：<strong className="mono-font" style={{ fontSize: 16 }}>Z世代純度 {challenge.purity}%</strong>（{challenge.grade}・脳内年齢{challenge.mentalAge}歳）
            <br />
            この記録を超えてドヤ顔シェアできるか!?
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="hero-box">
        <div className="floating-badge">
          公式データ
          <br />
          完全準拠!!
        </div>
        <div className="hero-kicker">
          <Sparkles size={13} />
          2026年最新トレンド検定
        </div>
        <h1 className="hero-title">
          Z世代検定
          <span style={{ color: '#FF2E93', marginLeft: 4 }}>2026</span>
        </h1>
        <p className="hero-sub">
          <strong>ドパガキ・フレネミー・〇〇すぎて滅・クイヤ…</strong>
          <br />
          あなたの<strong>Z世代純度＆脳内年齢</strong>を1,114人のリアル調査データでガチ判定！
          結果の<strong>「Z世代免許証」＆「脳内レシート」</strong>をSNSで晒そう🔥
        </p>

        {/* Mini stats */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
            marginTop: 14,
          }}
        >
          {[
            { label: '公式調査', val: '1,114名' },
            { label: '所要時間', val: '約90秒' },
            { label: '発行カード', val: '免許証＆レシート' },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: 'rgba(255,255,255,0.9)',
                border: '2px solid #141414',
                borderRadius: 12,
                padding: '7px 6px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 800, color: '#555' }}>{stat.label}</div>
              <div style={{ fontSize: 12, fontWeight: 900, marginTop: 2 }}>{stat.val}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Nickname input + Mode Selection */}
      <section className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <label
            htmlFor="nickname-input"
            style={{
              display: 'block',
              fontSize: 12.5,
              fontWeight: 900,
              marginBottom: 6,
            }}
          >
            🪪 免許証・レシートに印字する名前（任意）
          </label>
          <input
            id="nickname-input"
            className="neo-input"
            type="text"
            maxLength={14}
            placeholder="例：渋谷のドパガキ / たくみ"
            value={nickname}
            onChange={(e) => onNicknameChange(e.target.value)}
          />
        </div>

        <button className="neo-btn" onClick={onStartStandard}>
          <Zap size={20} strokeWidth={2.8} />
          <div style={{ textAlign: 'left', flex: 1 }}>
            <div style={{ fontSize: 16 }}>ガチZ世代検定をはじめる</div>
            <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.85 }}>
              全10問・5秒早押しあり／まずは王道から！
            </div>
          </div>
          <span className="mono-font" style={{ fontSize: 18 }}>
            →
          </span>
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            className="neo-btn neo-btn-pink"
            style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '12px 13px', gap: 4 }}
            onClick={onStartHard}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13.5 }}>
              <Skull size={16} />
              <span>【裏】激ムズ検定</span>
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.92, lineHeight: 1.35 }}>
              上世代認知1.4%の壁に挑む全10問
            </div>
          </button>

          <button
            className="neo-btn neo-btn-cyan"
            style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '12px 13px', gap: 4 }}
            onClick={onStartTop30}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13.5 }}>
              <CheckSquare size={16} />
              <span>TOP30チェッカー</span>
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.88, lineHeight: 1.35 }}>
              30秒でタップするだけスピード診断
            </div>
          </button>
        </div>
      </section>

      {/* Teaser: Generation Gap TOP 3 */}
      <section className="neo-card" style={{ padding: '16px 16px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 14 }}>
            <Flame size={17} color="#FF2E93" />
            <span>2026年 世代間ギャップ速報 TOP3</span>
          </div>
          <span className="sticker-tag" style={{ fontSize: 10, padding: '2px 8px' }}>
            Z世代 vs 上世代
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GAP_TOP10.slice(0, 3).map((item) => (
            <div
              key={item.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#FFFDF5',
                border: '2px solid #141414',
                borderRadius: 12,
                padding: '9px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span
                  className="mono-font"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    background: item.rank === 1 ? '#FFE600' : item.rank === 2 ? '#C8FF2E' : '#00D4FF',
                    border: '2px solid #141414',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontSize: 12,
                  }}
                >
                  {item.rank}
                </span>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 14 }}>{item.name}</div>
                  <div style={{ fontSize: 11, color: '#555', fontWeight: 700 }}>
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
          className="neo-btn neo-btn-white neo-btn-sm"
          style={{ marginTop: 12 }}
          onClick={onOpenDictionary}
        >
          <BookOpen size={15} />
          <span>2026年Z世代トレンド図鑑＆全データを見る</span>
        </button>
      </section>
    </div>
  );
};
