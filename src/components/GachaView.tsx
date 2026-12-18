import React, { useState } from 'react';
import { BookOpen, Coins, ExternalLink, Share2, Sparkles, Star, X, Zap } from 'lucide-react';
import {
  drawRandomCards,
  getHighestRarity,
  RARITY_META,
  Rarity,
  TREND_CARDS,
  TrendCard,
} from '../data/cards';
import { CollectionState } from '../utils/storage';
import { playCorrect, playFanfare, playScanBeep, playTap } from '../utils/sound';

interface GachaViewProps {
  collection: CollectionState;
  onUpdateCollection: (next: CollectionState) => void;
  onEquipCard: (cardId: string | null) => void;
  onOpenAlbum: () => void;
  onStartQuiz: () => void;
  onToast: (msg: string) => void;
}

export const GachaView: React.FC<GachaViewProps> = ({
  collection,
  onUpdateCollection,
  onEquipCard,
  onOpenAlbum,
  onStartQuiz,
  onToast,
}) => {
  const [opening, setOpening] = useState(false);
  const [packGlow, setPackGlow] = useState<Rarity | null>(null);
  const [pulled, setPulled] = useState<Array<{ card: TrendCard; isNew: boolean }>>([]);
  const [selectedCard, setSelectedCard] = useState<TrendCard | null>(null);

  const ownedSet = new Set(collection.ownedIds);
  const completePct = Math.round((ownedSet.size / TREND_CARDS.length) * 100);
  const allCollected = ownedSet.size >= TREND_CARDS.length;

  const runPull = (count: number, costPts: number, guaranteedNew = false) => {
    if (opening) return;
    if (collection.zPoints < costPts) {
      onToast(`🪙 Z-PTが足りません！無料1回ガチャや検定プレイで貯めよう！`);
      return;
    }

    playTap();
    const cards = drawRandomCards(count, guaranteedNew ? ownedSet : undefined);
    const highest = getHighestRarity(cards);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const commit = () => {
      const nextOwned = new Set(collection.ownedIds);
      let earnedPts = 0;
      const detailed = cards.map((card) => {
        const isNew = !nextOwned.has(card.id);
        nextOwned.add(card.id);
        earnedPts += RARITY_META[card.rarity].pts;
        return { card, isNew };
      });

      const nextState: CollectionState = {
        ...collection,
        ownedIds: Array.from(nextOwned),
        zPoints: collection.zPoints - costPts + earnedPts,
        totalPulls: collection.totalPulls + count,
      };
      onUpdateCollection(nextState);
      setPulled(detailed);
      setOpening(false);

      if (highest === 'LR' || highest === 'UR') {
        playFanfare();
        if (!reduced) {
          import('canvas-confetti')
            .then((mod) => {
              mod.default({
                particleCount: highest === 'LR' ? 110 : 65,
                spread: 76,
                origin: { y: 0.55 },
                colors:
                  highest === 'LR'
                    ? ['#FF2E93', '#FFE600', '#C8FF2E', '#00D4FF']
                    : ['#FFE600', '#FFB800', '#FFFFFF'],
                disableForReducedMotion: true,
              });
            })
            .catch(() => {});
        }
      } else {
        playCorrect();
      }
    };

    if (reduced) {
      setPackGlow(highest);
      commit();
      return;
    }

    setOpening(true);
    setPackGlow(highest);
    playScanBeep(0);
    window.setTimeout(() => playScanBeep(1), 220);
    window.setTimeout(() => {
      playScanBeep(2);
      commit();
    }, 560);
  };

  const handleShareCardX = (card: TrendCard) => {
    playTap();
    const text = [
      `【Z世代トレンドガチャ2026】`,
      `${card.emoji} [${card.rarity}] ${card.item.name}（総合${card.item.rank}位）を引き当てた！`,
      `📊 Z世代認知 ${card.item.genZRate}%（図鑑 ${ownedSet.size}/${TREND_CARDS.length}）`,
      `#Z世代検定2026 #Z世代トレンドガチャ`,
    ].join('\n');
    const url = window.location.origin + window.location.pathname;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const glowMeta = packGlow ? RARITY_META[packGlow] : null;

  return (
    <div className="pop-in gacha-layout">
      {/* Left Column (PC) / Top (Mobile): Pack Opener Stage */}
      <section className="neo-card gacha-stage-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span className="sticker-tag" style={{ background: '#141414', color: '#C8FF2E', fontSize: 11.5 }}>
              完全無料・ログイン不要
            </span>
            <h1 className="display-font" style={{ margin: '7px 0 2px', fontSize: 23 }}>
              2026トレンドガチャ
            </h1>
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
              公式TOP30がレアリティ別トレカに！パックをタップして開封👇
            </p>
          </div>
          <div
            className="mono-font"
            style={{
              background: '#FFF7DF',
              border: '2px solid #141414',
              borderRadius: 12,
              padding: '6px 11px',
              textAlign: 'right',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink-muted)' }}>所持ポイント</div>
            <div style={{ fontSize: 16, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Coins size={15} color="#B87A00" aria-hidden="true" />
              <span>{collection.zPoints} Z-PT</span>
            </div>
          </div>
        </div>

        {/* Interactive Booster Pack */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0' }}>
          <button
            type="button"
            className={`gacha-pack ${opening ? 'ripping' : ''} ${packGlow === 'LR' ? 'pack-lr' : packGlow === 'UR' ? 'pack-ur' : ''}`}
            onClick={() => runPull(1, 0, false)}
            disabled={opening}
            aria-label="パックをタップして無料1回ガチャを引く"
            style={
              glowMeta && opening
                ? { boxShadow: `0 0 36px ${glowMeta.glowColor}, 6px 6px 0 #141414` }
                : undefined
            }
          >
            <div className="gacha-pack-crimp" aria-hidden="true" />
            <div className="gacha-pack-body">
              <div className="mono-font" style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', opacity: 0.9 }}>
                GEN-Z TREND BOOSTER // 2026
              </div>
              <div style={{ fontSize: 44, margin: '6px 0' }} aria-hidden="true">
                {opening ? '💥' : '🎴'}
              </div>
              <div className="display-font" style={{ fontSize: 22, lineHeight: 1.2 }}>
                Z世代2026
                <br />
                PACK
              </div>
              <div
                style={{
                  marginTop: 10,
                  background: '#141414',
                  color: '#C8FF2E',
                  borderRadius: 999,
                  padding: '4px 12px',
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                {opening ? '開封中…✨' : '👆 タップで無料開封！'}
              </div>
            </div>
            <div className="gacha-pack-crimp" aria-hidden="true" />
          </button>
        </div>

        {/* Pull Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            type="button"
            className="neo-btn btn-sheen"
            disabled={opening}
            onClick={() => runPull(1, 0, false)}
          >
            <Sparkles size={18} aria-hidden="true" />
            <span>1回引く（完全無料・Z-PTも貯まる！）</span>
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <button
              type="button"
              className="neo-btn neo-btn-yellow neo-btn-sm"
              disabled={opening}
              onClick={() => runPull(5, 50, false)}
            >
              <Zap size={15} aria-hidden="true" />
              <span>5連開封（50 PT）</span>
            </button>

            <button
              type="button"
              className="neo-btn neo-btn-pink neo-btn-sm"
              disabled={opening || allCollected}
              onClick={() => runPull(1, 80, true)}
            >
              <Star size={15} aria-hidden="true" />
              <span>{allCollected ? '全30種コンプ済👑' : '未所持確定（80 PT）'}</span>
            </button>
          </div>
        </div>

        {/* Collection Progress Bar */}
        <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 900 }}>
            <span>🎴 トレカ図鑑コンプ率（{ownedSet.size} / {TREND_CARDS.length}種）</span>
            <span className="mono-font" style={{ color: 'var(--green-text)' }}>{completePct}%</span>
          </div>
          <div className="bar-track" style={{ height: 10 }}>
            <div className="bar-fill" style={{ width: `${completePct}%`, background: '#00C853' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 2 }}>
            <button type="button" className="neo-btn neo-btn-white neo-btn-sm" style={{ flex: 1 }} onClick={onOpenAlbum}>
              <BookOpen size={14} aria-hidden="true" />
              <span>図鑑バインダーを見る</span>
            </button>
            <button type="button" className="neo-btn neo-btn-cyan neo-btn-sm" style={{ flex: 1 }} onClick={onStartQuiz}>
              <Zap size={14} aria-hidden="true" />
              <span>検定で+30PT稼ぐ</span>
            </button>
          </div>
        </div>
      </section>

      {/* Right Column (PC) / Bottom (Mobile): Pulled Cards Showcase & Drop Rates */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section className="neo-card" style={{ minHeight: 280 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>
              ✨ 開封結果（タップで詳細＆シェア）
            </h2>
            <span className="mono-font" style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>
              累計 {collection.totalPulls} 回
            </span>
          </div>

          {pulled.length === 0 ? (
            <div
              className="soft-panel"
              style={{
                textAlign: 'center',
                padding: '38px 16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ fontSize: 40 }} aria-hidden="true">
                🎁
              </div>
              <div style={{ fontWeight: 900, fontSize: 15 }}>パックをタップしてカードを引こう！</div>
              <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                「ドパガキ」「フレネミー」「〇〇すぎて滅」「堀大輔」は
                <br />
                排出率5%の<strong>虹ホログラム【LR】</strong>！
              </p>
            </div>
          ) : (
            <div className={pulled.length > 1 ? 'pulled-grid-multi' : 'pulled-grid-single'}>
              {pulled.map(({ card, isNew }, idx) => {
                const meta = RARITY_META[card.rarity];
                return (
                  <button
                    key={`${card.id}-${idx}`}
                    type="button"
                    className={`tcg-card pop-in ${card.rarity === 'LR' || card.rarity === 'UR' ? 'holo-wrap' : ''}`}
                    style={{ background: meta.frameBg, animationDelay: `${idx * 70}ms` }}
                    onClick={() => {
                      playTap();
                      setSelectedCard(card);
                    }}
                  >
                    <div className="tcg-card-inner">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                        <span
                          className="mono-font"
                          style={{
                            background: meta.badgeBg,
                            color: meta.badgeText,
                            fontSize: 10.5,
                            fontWeight: 900,
                            padding: '2px 7px',
                            borderRadius: 6,
                          }}
                        >
                          {card.rarity}
                        </span>
                        {isNew ? (
                          <span
                            className="mono-font"
                            style={{
                              background: 'var(--pink-btn)',
                              color: '#fff',
                              fontSize: 10,
                              fontWeight: 900,
                              padding: '2px 6px',
                              borderRadius: 999,
                            }}
                          >
                            NEW!
                          </span>
                        ) : (
                          <span className="mono-font" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                            +{meta.pts}PT
                          </span>
                        )}
                      </div>

                      <div style={{ fontSize: pulled.length === 1 ? 48 : 34, margin: '8px 0 4px', textAlign: 'center' }} aria-hidden="true">
                        {card.emoji}
                      </div>

                      <div style={{ fontWeight: 900, fontSize: pulled.length === 1 ? 17 : 13, lineHeight: 1.3, textAlign: 'center' }}>
                        {card.item.name}
                      </div>

                      <div
                        className="mono-font"
                        style={{
                          marginTop: 6,
                          fontSize: 11,
                          fontWeight: 800,
                          color: 'var(--ink-muted)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          borderTop: '1px dashed rgba(20,20,20,0.2)',
                          paddingTop: 5,
                        }}
                      >
                        <span>#{card.item.rank}</span>
                        <span style={{ color: 'var(--green-text)' }}>{card.item.genZRate}%</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Rarity Legend Table */}
        <section className="neo-card" style={{ padding: '14px 16px' }}>
          <div style={{ fontWeight: 900, fontSize: 13.5, marginBottom: 8 }}>
            📊 レアリティ＆排出確率（公式データ準拠）
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
            {(['LR', 'UR', 'SSR', 'SR', 'R'] as Rarity[]).map((r) => {
              const m = RARITY_META[r];
              return (
                <div
                  key={r}
                  style={{
                    background: m.frameBg,
                    border: '2px solid #141414',
                    borderRadius: 10,
                    padding: '6px 4px',
                    textAlign: 'center',
                  }}
                >
                  <div
                    className="mono-font"
                    style={{
                      display: 'inline-block',
                      background: m.badgeBg,
                      color: m.badgeText,
                      fontSize: 11,
                      fontWeight: 900,
                      padding: '1px 6px',
                      borderRadius: 5,
                    }}
                  >
                    {r}
                  </div>
                  <div className="mono-font" style={{ fontSize: 11.5, fontWeight: 900, marginTop: 4, color: '#141414', background: 'rgba(255,255,255,0.82)', borderRadius: 6, padding: '1px 0' }}>
                    {m.ratePct}%
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Card Detail Modal */}
      {selectedCard && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-detail-title"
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
                <h2 id="card-detail-title" style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, textAlign: 'center' }}>
                  {selectedCard.item.name}
                </h2>
                <div
                  className="mono-font"
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: 10,
                    fontSize: 12,
                    fontWeight: 800,
                    marginBottom: 10,
                  }}
                >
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
                  <span>このカードを𝕏で自慢する</span>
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
