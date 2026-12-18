import React, { useState } from 'react';
import { ArrowLeft, ExternalLink, Flame, Lock, PackageOpen, Search, Share2, Star, Trophy, X } from 'lucide-react';
import { GAP_TOP10, TOP30_RANKING, TREND_DICTIONARY } from '../data/rankings';
import { RARITY_META, Rarity, TREND_CARDS, TrendCard } from '../data/cards';
import { CollectionState } from '../utils/storage';
import { playTap } from '../utils/sound';

interface DictionaryViewProps {
  collection: CollectionState;
  initialTab?: 'binder' | 'words' | 'gap' | 'top30';
  onEquipCard: (cardId: string | null) => void;
  onOpenGacha: () => void;
  onBack: () => void;
  onToast: (msg: string) => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  collection,
  initialTab = 'binder',
  onEquipCard,
  onOpenGacha,
  onBack,
  onToast,
}) => {
  const [tab, setTab] = useState<'binder' | 'words' | 'gap' | 'top30'>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<'ALL' | Rarity>('ALL');
  const [query, setQuery] = useState('');
  const [selectedCard, setSelectedCard] = useState<TrendCard | null>(null);

  const ownedSet = new Set(collection.ownedIds);
  const completePct = Math.round((ownedSet.size / TREND_CARDS.length) * 100);

  const filteredCards = TREND_CARDS.filter((c) => rarityFilter === 'ALL' || c.rarity === rarityFilter);

  const filteredWords = TREND_DICTIONARY.filter(
    (item) =>
      !query.trim() ||
      item.word.toLowerCase().includes(query.toLowerCase()) ||
      item.meaning.toLowerCase().includes(query.toLowerCase()) ||
      item.department.toLowerCase().includes(query.toLowerCase())
  );

  const handleShareCardX = (card: TrendCard) => {
    playTap();
    const text = [
      `【Z世代トレンド図鑑2026】`,
      `${card.emoji} [${card.rarity}] ${card.item.name}（総合${card.item.rank}位）コレクション中！`,
      `🎴 図鑑コンプ率 ${completePct}%（${ownedSet.size}/${TREND_CARDS.length}）`,
      `#Z世代検定2026 #Z世代トレンドガチャ`,
    ].join('\n');
    const url = window.location.origin + window.location.pathname;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="neo-card" style={{ background: '#FFE600', padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              playTap();
              onBack();
            }}
          >
            <ArrowLeft size={15} aria-hidden="true" /> 戻る
          </button>
          <span className="sticker-tag" style={{ background: '#141414', color: '#C8FF2E' }}>
            🎴 トレカ図鑑 {ownedSet.size}/{TREND_CARDS.length}（{completePct}%）
          </span>
        </div>
        <h1 className="display-font" style={{ margin: '0 0 6px', fontSize: 22 }}>
          📖 2026年Z世代トレンド図鑑＆バインダー
        </h1>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, lineHeight: 1.55 }}>
          検定で正解したワードやトレンドガチャで引いたカードがここに集結！全30種コンプリートを目指そう✨
        </p>
      </section>

      {/* Accessible 4 Tabs */}
      <div
        role="tablist"
        aria-label="図鑑タブ"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}
      >
        {[
          { id: 'binder' as const, label: '🎴 トレカ図鑑' },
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
            style={{ fontSize: 12, padding: '10px 4px' }}
            onClick={() => {
              playTap();
              setTab(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: YouTuber Gacha Inspired Trading Card Binder! */}
      {tab === 'binder' && (
        <section role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="neo-card" style={{ padding: '13px 15px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['ALL', 'LR', 'UR', 'SSR', 'SR', 'R'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    playTap();
                    setRarityFilter(r);
                  }}
                  style={{
                    minHeight: 34,
                    padding: '4px 11px',
                    borderRadius: 999,
                    border: '2px solid #141414',
                    background: rarityFilter === r ? '#141414' : '#FFFFFF',
                    color: rarityFilter === r ? '#C8FF2E' : '#141414',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  {r === 'ALL' ? 'すべて' : r}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="neo-btn neo-btn-yellow neo-btn-sm"
              style={{ width: 'auto' }}
              onClick={onOpenGacha}
            >
              <PackageOpen size={15} aria-hidden="true" />
              <span>ガチャで未所持を狙う</span>
            </button>
          </div>

          <div className="binder-grid">
            {filteredCards.map((card) => {
              const owned = ownedSet.has(card.id);
              const meta = RARITY_META[card.rarity];
              return (
                <button
                  key={card.id}
                  type="button"
                  className={`tcg-card ${owned ? (card.rarity === 'LR' || card.rarity === 'UR' ? 'holo-wrap' : '') : 'locked'}`}
                  style={owned ? { background: meta.frameBg } : undefined}
                  onClick={() => {
                    playTap();
                    if (owned) {
                      setSelectedCard(card);
                    } else {
                      onOpenGacha();
                    }
                  }}
                >
                  <div className="tcg-card-inner">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        className="mono-font"
                        style={{
                          background: owned ? meta.badgeBg : '#666',
                          color: owned ? meta.badgeText : '#fff',
                          fontSize: 10.5,
                          fontWeight: 900,
                          padding: '2px 7px',
                          borderRadius: 6,
                        }}
                      >
                        {card.rarity}
                      </span>
                      <span className="mono-font" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                        #{card.item.rank}
                      </span>
                    </div>

                    <div style={{ fontSize: 34, textAlign: 'center', margin: '10px 0 6px' }} aria-hidden="true">
                      {owned ? card.emoji : <Lock size={26} color="#888" style={{ display: 'inline' }} />}
                    </div>

                    <div style={{ fontWeight: 900, fontSize: 12.5, lineHeight: 1.32, textAlign: 'center', minHeight: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {owned ? card.item.name : '？？？'}
                    </div>

                    <div
                      className="mono-font"
                      style={{
                        marginTop: 6,
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: owned ? 'var(--green-text)' : 'var(--ink-muted)',
                        textAlign: 'center',
                        borderTop: '1px dashed rgba(20,20,20,0.18)',
                        paddingTop: 5,
                      }}
                    >
                      {owned ? `Z世代 ${card.item.genZRate}%` : 'ガチャ/検定で解放'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: Words */}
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
              <div style={{ fontSize: 32, marginBottom: 6 }} aria-hidden="true">🌀</div>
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
            <div className="dict-grid-2">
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
                    <div className="soft-panel" style={{ marginTop: 9, padding: '8px 10px', fontSize: 12.5, fontWeight: 700, color: '#222' }}>
                      💬 用例：{item.example}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Gap TOP 10 */}
      {tab === 'gap' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5 }}>
            <Flame size={18} color="var(--pink-btn)" aria-hidden="true" />
            <span>ジェネレーションギャップ TOP10</span>
          </div>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
            Z世代（17〜28歳）と上世代（29〜59歳）の回答差トップ10（※バーは50%を最大幅として拡大表示）
          </p>
          <div className="dict-grid-2">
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
          </div>
        </section>
      )}

      {/* TAB 4: Overall TOP 30 */}
      {tab === 'top30' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15.5 }}>
            <Trophy size={18} color="#B87A00" aria-hidden="true" />
            <span>総合ヒットトレンドランキング TOP30</span>
          </div>
          <div className="dict-grid-2">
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
                    <span className="mono-font" style={{ display: 'inline-block', minWidth: 32, color: item.rank <= 3 ? 'var(--pink-text)' : '#141414' }}>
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
          </div>
        </section>
      )}

      {/* Card Detail Modal */}
      {selectedCard && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="binder-card-title"
          onClick={() => setSelectedCard(null)}
        >
          <div className="modal-card pop-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div
              className="holo-wrap"
              style={{
                background: RARITY_META[selectedCard.rarity].frameBg,
                border: '3px solid #141414',
                borderRadius: 18,
                padding: 10,
                marginBottom: 14,
              }}
            >
              <div style={{ background: '#FFFFFF', borderRadius: 12, padding: '14px', border: '2px solid #141414' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    className="mono-font"
                    style={{
                      background: RARITY_META[selectedCard.rarity].badgeBg,
                      color: RARITY_META[selectedCard.rarity].badgeText,
                      padding: '3px 10px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    {RARITY_META[selectedCard.rarity].label}
                  </span>
                  <span className="mono-font" style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>
                    No.{selectedCard.serial}
                  </span>
                </div>

                <div style={{ fontSize: 54, textAlign: 'center', margin: '10px 0 6px' }} aria-hidden="true">
                  {selectedCard.emoji}
                </div>
                <h2 id="binder-card-title" style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, textAlign: 'center' }}>
                  {selectedCard.item.name}
                </h2>
                <div className="mono-font" style={{ display: 'flex', justifyContent: 'center', gap: 10, fontSize: 12, fontWeight: 800, marginBottom: 10 }}>
                  <span>総合 {selectedCard.item.rank}位</span>
                  <span style={{ color: 'var(--green-text)' }}>Z世代 {selectedCard.item.genZRate}%</span>
                  {selectedCard.item.gapPt !== undefined && (
                    <span style={{ color: 'var(--pink-text)' }}>
                      差 {selectedCard.item.gapPt >= 0 ? `+${selectedCard.item.gapPt}` : selectedCard.item.gapPt}pt
                    </span>
                  )}
                </div>
                <p className="body-copy" style={{ margin: 0, fontSize: 13.5 }}>
                  {selectedCard.item.shortDesc}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                className={`neo-btn neo-btn-sm ${collection.equippedCardId === selectedCard.id ? 'neo-btn-yellow' : ''}`}
                onClick={() => {
                  playTap();
                  const already = collection.equippedCardId === selectedCard.id;
                  onEquipCard(already ? null : selectedCard.id);
                  onToast(
                    already
                      ? '免許証の推し装備を外しました'
                      : `🪪 [${selectedCard.rarity}] ${selectedCard.item.name} を免許証に装着しました！`
                  );
                }}
              >
                <Star size={15} aria-hidden="true" />
                <span>
                  {collection.equippedCardId === selectedCard.id
                    ? '✅ 免許証に推し装備中！（タップで解除）'
                    : '🪪 このカードを免許証の推しバッジに装着する'}
                </span>
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                <button type="button" className="neo-btn neo-btn-dark neo-btn-sm" onClick={() => handleShareCardX(selectedCard)}>
                  <Share2 size={15} aria-hidden="true" />
                  <span>このカードを𝕏でシェア</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="neo-btn neo-btn-white neo-btn-sm"
                  style={{ width: 'auto', padding: '0 14px' }}
                  onClick={() => setSelectedCard(null)}
                  aria-label="閉じる"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
