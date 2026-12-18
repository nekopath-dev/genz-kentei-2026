import React, { useState } from 'react';
import { ArrowLeft, Flame, Search, Trophy, X } from 'lucide-react';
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
      <section className="neo-card" style={{ background: '#FFE600', padding: '16px' }}>
        <button
          type="button"
          className="icon-btn"
          style={{ marginBottom: 10 }}
          onClick={() => {
            playTap();
            onBack();
          }}
        >
          <ArrowLeft size={15} aria-hidden="true" /> 戻る
        </button>
        <h1 className="display-font" style={{ margin: '0 0 6px', fontSize: 22 }}>
          📖 2026年Z世代トレンド図鑑
        </h1>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, lineHeight: 1.55 }}>
          知らなかった言葉を30秒で完全アップデート！サイバーエージェント次世代生活研究所の公式調査（1,114名）をもとに収録。
        </p>
      </section>

      {/* Accessible 3 Tabs */}
      <div
        role="tablist"
        aria-label="トレンド図鑑の切替"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}
      >
        {[
          { id: 'words' as const, label: '📖 ワード解説' },
          { id: 'gap' as const, label: '🔥 ギャップ10' },
          { id: 'top30' as const, label: '🏆 総合TOP30' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`tab-btn ${tab === t.id ? 'active' : ''}`}
            style={{ fontSize: 12.5, padding: '10px 4px' }}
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
        <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              aria-hidden="true"
              style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#555' }}
            />
            <input
              type="search"
              aria-label="トレンドワードを検索"
              className="neo-input"
              style={{ paddingLeft: 38, paddingRight: query ? 44 : 14 }}
              placeholder="ワード検索（例：ドパガキ、クイヤ、メイク…）"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                aria-label="検索キーワードをクリア"
                onClick={() => setQuery('')}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  border: '1.5px solid #141414',
                  background: '#F0F0F0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#141414',
                }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          {filteredWords.length === 0 ? (
            <div className="neo-card" style={{ textAlign: 'center', padding: '26px 16px' }}>
              <div style={{ fontSize: 32, marginBottom: 6 }} aria-hidden="true">
                🌀
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 800 }}>
                「{query}」に一致するワードが見つかりませんでした
              </p>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ maxWidth: 220, margin: '0 auto' }}
                onClick={() => setQuery('')}
              >
                検索をリセット
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {filteredWords.map((item) => (
                <article key={item.id} className="neo-card" style={{ padding: '14px 15px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                    <h2 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>{item.word}</h2>
                    <span
                      className="sticker-tag"
                      style={{ background: 'var(--lime)', fontSize: 11, padding: '2px 8px', flexShrink: 0 }}
                    >
                      {item.department}
                    </span>
                  </div>

                  <div
                    className="mono-font"
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 10,
                      fontSize: 12,
                      fontWeight: 800,
                      marginBottom: 8,
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span style={{ color: 'var(--green-text)' }}>Z世代 {item.genZRate}%</span>
                    <span>上世代 {item.olderRate}%</span>
                    <span style={{ color: 'var(--pink-text)' }}>差 +{item.gapPt}pt</span>
                  </div>

                  <p className="body-copy" style={{ margin: 0 }}>
                    {item.meaning}
                  </p>

                  {item.example && (
                    <div
                      className="soft-panel"
                      style={{
                        marginTop: 9,
                        padding: '8px 10px',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#222',
                      }}
                    >
                      💬 用例：{item.example}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'gap' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5 }}>
            <Flame size={18} color="var(--pink-btn)" aria-hidden="true" />
            <span>ジェネレーションギャップ TOP10</span>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
            Z世代（17〜28歳）と上世代（29〜59歳）の回答差トップ10（※バーは50%を最大幅として拡大表示）
          </p>
          {GAP_TOP10.map((item) => (
            <div key={item.name} className="soft-panel" style={{ padding: '10px 12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div style={{ fontWeight: 900, fontSize: 14.5 }}>
                  <span className="mono-font" style={{ marginRight: 6, color: 'var(--pink-text)' }}>
                    #{item.rank}
                  </span>
                  {item.name}
                  {item.sub && (
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 5 }}>({item.sub})</span>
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 800 }}>
                <span style={{ width: 52 }}>Z世代</span>
                <div className="bar-track" style={{ height: 9, flex: 1 }}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, item.genZRate * 2)}%`, background: '#00C853' }} />
                </div>
                <span className="mono-font" style={{ width: 46, textAlign: 'right', color: 'var(--green-text)' }}>{item.genZRate}%</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 800, marginTop: 4 }}>
                <span style={{ width: 52, color: 'var(--ink-muted)' }}>上世代</span>
                <div className="bar-track" style={{ height: 9, flex: 1 }}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, item.olderRate * 2)}%`, background: '#94A3B8' }} />
                </div>
                <span className="mono-font" style={{ width: 46, textAlign: 'right', color: 'var(--ink-muted)' }}>{item.olderRate}%</span>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === 'top30' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5, marginBottom: 2 }}>
            <Trophy size={18} color="#B87A00" aria-hidden="true" />
            <span>総合ヒットトレンドランキング TOP30</span>
          </div>
          {TOP30_RANKING.map((item) => (
            <div
              key={`${item.rank}-${item.name}`}
              className="soft-panel"
              style={{
                padding: '10px 12px',
                background: item.rank <= 3 ? '#F4FFE0' : 'var(--surface-soft)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ fontWeight: 900, fontSize: 14.5 }}>
                  <span
                    className="mono-font"
                    style={{
                      display: 'inline-block',
                      minWidth: 32,
                      color: item.rank <= 3 ? 'var(--pink-text)' : '#141414',
                    }}
                  >
                    {item.rank}位
                  </span>
                  {item.name}
                  {item.sub && <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginLeft: 5 }}>({item.sub})</span>}
                </div>
                <span className="mono-font" style={{ fontWeight: 900, fontSize: 13.5, color: 'var(--green-text)', flexShrink: 0 }}>
                  {item.genZRate}%
                </span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 500, color: '#333', marginTop: 4, lineHeight: 1.55 }}>
                {item.shortDesc}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
