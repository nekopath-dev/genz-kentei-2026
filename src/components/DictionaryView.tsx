import React, { useState } from 'react';
import { ArrowLeft, Flame, Search, Trophy } from 'lucide-react';
import { GAP_TOP10, TOP30_RANKING, TREND_DICTIONARY } from '../data/rankings';
import { playTap } from '../utils/sound';

interface DictionaryViewProps {
  onBack: () => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({ onBack }) => {
  const [tab, setTab] = useState<'words' | 'gap' | 'top30'>('words');
  const [query, setQuery] = useState('');

  const filteredWords = TREND_DICTIONARY.filter(
    (item) =>
      !query.trim() ||
      item.word.toLowerCase().includes(query.toLowerCase()) ||
      item.meaning.toLowerCase().includes(query.toLowerCase()) ||
      item.department.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="neo-card" style={{ background: '#FFE600', padding: '16px' }}>
        <button
          className="icon-btn"
          style={{ marginBottom: 10 }}
          onClick={() => {
            playTap();
            onBack();
          }}
        >
          <ArrowLeft size={14} /> 戻る
        </button>
        <h2 className="display-font" style={{ margin: '0 0 6px', fontSize: 22 }}>
          📖 2026年Z世代トレンド図鑑
        </h2>
        <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, lineHeight: 1.5 }}>
          知らなかった言葉を30秒で完全アップデート！サイバーエージェント次世代生活研究所の公式調査（1,114名）をもとに収録。
        </p>
      </div>

      {/* 3 Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
        {[
          { id: 'words' as const, label: '📖 ワード解説' },
          { id: 'gap' as const, label: '🔥 ギャップ10' },
          { id: 'top30' as const, label: '🏆 総合TOP30' },
        ].map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${tab === t.id ? 'active' : ''}`}
            style={{ fontSize: 12, padding: '9px 4px' }}
            onClick={() => {
              playTap();
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'words' && (
        <>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#555' }}
            />
            <input
              className="neo-input"
              style={{ paddingLeft: 38 }}
              placeholder="ワード検索（例：ドパガキ、クイヤ、メイク…）"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {filteredWords.map((item) => (
              <article key={item.id} className="neo-card" style={{ padding: '14px 15px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>{item.word}</h3>
                  <span
                    className="sticker-tag"
                    style={{ background: '#C8FF2E', fontSize: 10.5, padding: '2px 8px', flexShrink: 0 }}
                  >
                    {item.department}
                  </span>
                </div>

                <div
                  className="mono-font"
                  style={{
                    display: 'flex',
                    gap: 10,
                    fontSize: 11.5,
                    fontWeight: 800,
                    marginBottom: 8,
                    color: '#444',
                  }}
                >
                  <span style={{ color: '#009944' }}>Z世代 {item.genZRate}%</span>
                  <span>上世代 {item.olderRate}%</span>
                  <span style={{ color: '#FF2E93' }}>差 +{item.gapPt}pt</span>
                </div>

                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.62, fontWeight: 700 }}>
                  {item.meaning}
                </p>

                {item.example && (
                  <div
                    style={{
                      marginTop: 8,
                      background: '#FFFDF5',
                      border: '1.5px dashed #141414',
                      borderRadius: 10,
                      padding: '7px 10px',
                      fontSize: 12,
                      fontWeight: 800,
                      color: '#333',
                    }}
                  >
                    💬 用例：{item.example}
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}

      {tab === 'gap' && (
        <div className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15 }}>
            <Flame size={18} color="#FF2E93" />
            <span>ジェネレーションギャップ TOP10</span>
          </div>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#555' }}>
            Z世代（17〜28歳）と上世代（29〜59歳）の「流行った」回答差が大きいトップ10！
          </p>
          {GAP_TOP10.map((item) => (
            <div
              key={item.name}
              style={{
                border: '2px solid #141414',
                borderRadius: 14,
                padding: '10px 12px',
                background: '#FFFDF5',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div style={{ fontWeight: 900, fontSize: 14 }}>
                  <span className="mono-font" style={{ marginRight: 6, color: '#FF2E93' }}>
                    #{item.rank}
                  </span>
                  {item.name}
                  {item.sub && (
                    <span style={{ fontSize: 11, color: '#666', marginLeft: 5 }}>({item.sub})</span>
                  )}
                </div>
                <span
                  className="mono-font"
                  style={{
                    background: '#141414',
                    color: '#C8FF2E',
                    padding: '2px 8px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  +{item.gapPt}pt
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 800 }}>
                <span style={{ width: 64 }}>Z世代</span>
                <div className="bar-track" style={{ height: 8, flex: 1 }}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, item.genZRate * 2)}%`, background: '#00C853' }} />
                </div>
                <span className="mono-font" style={{ width: 42, textAlign: 'right' }}>{item.genZRate}%</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 800, marginTop: 4 }}>
                <span style={{ width: 64, color: '#666' }}>上世代</span>
                <div className="bar-track" style={{ height: 8, flex: 1 }}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, item.olderRate * 2)}%`, background: '#94A3B8' }} />
                </div>
                <span className="mono-font" style={{ width: 42, textAlign: 'right', color: '#666' }}>{item.olderRate}%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'top30' && (
        <div className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15, marginBottom: 2 }}>
            <Trophy size={18} color="#FFB800" />
            <span>総合ヒットトレンドランキング TOP30</span>
          </div>
          {TOP30_RANKING.map((item) => (
            <div
              key={`${item.rank}-${item.name}`}
              style={{
                border: '2px solid #141414',
                borderRadius: 12,
                padding: '10px 12px',
                background: item.rank <= 3 ? '#F4FFE0' : '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ fontWeight: 900, fontSize: 14 }}>
                  <span
                    className="mono-font"
                    style={{
                      display: 'inline-block',
                      minWidth: 28,
                      color: item.rank <= 3 ? '#FF2E93' : '#141414',
                    }}
                  >
                    {item.rank}位
                  </span>
                  {item.name}
                  {item.sub && <span style={{ fontSize: 11, color: '#666', marginLeft: 5 }}>({item.sub})</span>}
                </div>
                <span className="mono-font" style={{ fontWeight: 900, fontSize: 13, color: '#009944', flexShrink: 0 }}>
                  {item.genZRate}%
                </span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#555', marginTop: 4, lineHeight: 1.5 }}>
                {item.shortDesc}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
