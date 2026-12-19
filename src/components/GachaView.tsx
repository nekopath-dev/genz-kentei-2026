import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowSquareOut,
  BookOpen,
  CheckCircle,
  Coins,
  Crown,
  Gift,
  IdentificationCard,
  Lightning,
  Lock,
  Palette,
  ShareNetwork,
  Sparkle,
  Star,
  X,
} from '@phosphor-icons/react';
import {
  drawRandomCards,
  getHighestRarity,
  RARITY_META,
  Rarity,
  TREND_CARDS,
  TrendCard,
} from '../data/cards';
import { getLicenseTheme, LICENSE_THEMES, LicenseThemeId } from '../data/licenseThemes';
import { getTodayDateKey } from '../data/questions';
import {
  CollectionState,
  DAILY_FREE_PULL_LIMIT,
  getRemainingFreePulls,
} from '../utils/storage';
import { createProvisionalSampleResult, DiagnosisResult } from '../utils/scoring';
import {
  LICENSE_STICKER_PCT,
  renderLicenseCardAsset,
  RenderedCardAsset,
} from '../utils/shareCard';
import {
  playCorrect,
  playGachaRarityReveal,
  playScanBeep,
  playTap,
} from '../utils/sound';
import { Modal } from './Modal';
import { CompleteCelebrationModal } from './CompleteCelebrationModal';

interface GachaViewProps {
  nickname: string;
  collection: CollectionState;
  latestResult: DiagnosisResult | null;
  allMastered: boolean;
  customAvatarUrl: string | null;
  onUpdateCollection: (next: CollectionState) => void;
  onEquipCard: (cardId: string | null) => void;
  onSelectTheme: (themeId: LicenseThemeId) => void;
  onOpenAlbum: () => void;
  onGoToQuizHome: () => void;
  onToast: (msg: string) => void;
}

export const GachaView: React.FC<GachaViewProps> = ({
  nickname,
  collection,
  latestResult,
  allMastered,
  customAvatarUrl,
  onUpdateCollection,
  onEquipCard,
  onSelectTheme,
  onOpenAlbum,
  onGoToQuizHome,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'gacha' | 'shop'>('gacha');
  const [opening, setOpening] = useState(false);
  const [packGlow, setPackGlow] = useState<Rarity | null>(null);
  const [cutinPhase, setCutinPhase] = useState<'none' | 'ssr' | 'ur' | 'lr-fake' | 'lr-upgrade'>('none');
  const [burstKey, setBurstKey] = useState(0);
  const [pulled, setPulled] = useState<Array<{ card: TrendCard; isNew: boolean; refundPts: number }>>([]);
  const [lastDeltaLabel, setLastDeltaLabel] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<TrendCard | null>(null);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);

  // Live License Preview inside Gacha (shows real license OR provisional sample license!)
  const [licensePreview, setLicensePreview] = useState<RenderedCardAsset | null>(null);
  const [equipAnim, setEquipAnim] = useState<{ key: number; label: string; isFullFrame: boolean; showStickerSpot?: boolean } | null>(null);
  const licensePreviewRef = useRef<HTMLDivElement | null>(null);
  const equipTimerRef = useRef<number | null>(null);

  const ownedSet = new Set(collection.ownedIds);
  const completePct = Math.round((ownedSet.size / TREND_CARDS.length) * 100);
  const allCollected = ownedSet.size >= TREND_CARDS.length;
  const freeLeft = getRemainingFreePulls(collection);

  const equippedCard = collection.equippedCardId
    ? TREND_CARDS.find((c) => c.id === collection.equippedCardId) ?? null
    : null;

  const isProvisional = !latestResult;
  const previewResult = useMemo(
    () => latestResult ?? createProvisionalSampleResult(nickname),
    [latestResult, nickname]
  );

  const equippedTheme = getLicenseTheme(collection.equippedThemeId);
  const unlockedThemeSet = useMemo(
    () => new Set(collection.unlockedThemes ?? ['classic']),
    [collection.unlockedThemes]
  );

  useEffect(() => {
    let cancelled = false;
    let builtUrl: string | null = null;
    renderLicenseCardAsset(
      previewResult,
      allMastered,
      equippedCard,
      null,
      customAvatarUrl,
      collection.equippedThemeId
    )
      .then((asset) => {
        if (cancelled) {
          URL.revokeObjectURL(asset.objectUrl);
          return;
        }
        builtUrl = asset.objectUrl;
        setLicensePreview(asset);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (builtUrl) URL.revokeObjectURL(builtUrl);
    };
  }, [previewResult, allMastered, equippedCard, customAvatarUrl, collection.equippedThemeId]);

  useEffect(() => {
    return () => {
      if (equipTimerRef.current) window.clearTimeout(equipTimerRef.current);
    };
  }, []);

  const triggerGachaEquip = (card: TrendCard | null) => {
    if (card) {
      playCorrect();
      onEquipCard(card.id);
      const meta = RARITY_META[card.rarity];
      const isFullFrame = card.rarity === 'LR' || card.rarity === 'UR';
      if (equipTimerRef.current) window.clearTimeout(equipTimerRef.current);
      setEquipAnim({
        key: Date.now(),
        label: `✨ ここに装着！${meta.equipEffectShort}`,
        isFullFrame,
        showStickerSpot: true,
      });
      equipTimerRef.current = window.setTimeout(() => setEquipAnim(null), 1900);
      onToast(`[${card.rarity}] ${card.item.name} を免許証に装着！（${meta.equipEffectShort}）`);
      window.setTimeout(() => {
        licensePreviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else {
      playTap();
      onEquipCard(null);
      setEquipAnim(null);
      onToast('免許証のデコ装着を外しました');
    }
  };

  const runPull = (count: number, costPts: number, isDailyFree: boolean, guaranteedNew = false) => {
    if (opening) return;
    if (!isDailyFree && collection.zPoints < costPts) {
      onToast('Z-PTが足りません！検定クリア（+40〜60 Z-PT）や毎日のログボで貯めよう！');
      return;
    }

    playTap();
    const wasAlreadyComplete = ownedSet.size >= TREND_CARDS.length;
    const cards = drawRandomCards(count, guaranteedNew ? ownedSet : undefined);
    const highest = getHighestRarity(cards);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const today = getTodayDateKey();

    const commit = () => {
      const nextOwned = new Set(collection.ownedIds);
      const nextCounts = { ...collection.cardCounts };
      let dupeRefundTotal = 0;

      const detailed = cards.map((card) => {
        const isNew = !nextOwned.has(card.id);
        nextOwned.add(card.id);
        nextCounts[card.id] = (nextCounts[card.id] ?? 0) + 1;
        // Economy fix: ONLY duplicates refund small Z-PT
        const refundPts = isNew ? 0 : RARITY_META[card.rarity].dupeRefundPts;
        dupeRefundTotal += refundPts;
        return { card, isNew, refundPts };
      });

      const nextState: CollectionState = {
        ...collection,
        ownedIds: Array.from(nextOwned),
        cardCounts: nextCounts,
        zPoints: Math.max(0, collection.zPoints - costPts + dupeRefundTotal),
        totalPulls: collection.totalPulls + count,
        dailyFreeDate: today,
        dailyFreeUsed: isDailyFree
          ? (collection.dailyFreeDate === today ? collection.dailyFreeUsed : 0) + 1
          : collection.dailyFreeDate === today
            ? collection.dailyFreeUsed
            : 0,
      };
      onUpdateCollection(nextState);
      setPulled(detailed);
      setOpening(false);
      setCutinPhase('none');
      setBurstKey((k) => k + 1);

      const parts: string[] = [];
      if (costPts > 0) parts.push(`-${costPts} Z-PT`);
      else parts.push('本日無料枠');
      if (dupeRefundTotal > 0) parts.push(`還元 +${dupeRefundTotal} Z-PT`);
      setLastDeltaLabel(parts.join(' ／ '));

      playGachaRarityReveal(highest);

      if (!reduced && (highest === 'LR' || highest === 'UR' || highest === 'SSR')) {
        import('canvas-confetti')
          .then((mod) => {
            mod.default({
              particleCount: highest === 'LR' ? 130 : highest === 'UR' ? 85 : 42,
              spread: highest === 'LR' ? 92 : 70,
              origin: { y: 0.52 },
              colors:
                highest === 'LR'
                  ? ['#FF3B8D', '#FDE68A', '#4ADEAA', '#67E8F9', '#FFFFFF']
                  : highest === 'UR'
                    ? ['#FDE68A', '#F59E0B', '#FFFFFF']
                    : ['#FF5EA8', '#A855F7', '#67E8F9'],
              disableForReducedMotion: true,
            });
          })
          .catch(() => {});
      }

      // Secret 30/30 Completion Celebration!
      if (!wasAlreadyComplete && nextOwned.size >= TREND_CARDS.length) {
        window.setTimeout(() => {
          setCompleteModalOpen(true);
        }, 700);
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

    // YouTuberガチャ / ポケポケ inspired Rarity-Differentiated Cut-In Timing!
    if (highest === 'LR') {
      // 偽演出(SR風) → 虹昇格カットイン!!
      setCutinPhase('lr-fake');
      window.setTimeout(() => {
        playScanBeep(2);
        setCutinPhase('lr-upgrade');
      }, 480);
      window.setTimeout(() => commit(), 1450);
    } else if (highest === 'UR') {
      window.setTimeout(() => {
        playScanBeep(1);
        setCutinPhase('ur');
      }, 260);
      window.setTimeout(() => commit(), 1100);
    } else if (highest === 'SSR') {
      window.setTimeout(() => {
        playScanBeep(1);
        setCutinPhase('ssr');
      }, 220);
      window.setTimeout(() => commit(), 820);
    } else if (highest === 'SR') {
      window.setTimeout(() => playScanBeep(1), 220);
      window.setTimeout(() => commit(), 560);
    } else {
      window.setTimeout(() => commit(), 420);
    }
  };

  const openCompleteReward = () => {
    playTap();
    setCompleteModalOpen(true);
  };

  const handleShareCardX = (card: TrendCard) => {
    playTap();
    const text = [
      `【Z世代トレンドガチャ2026】`,
      `${card.emoji} [${card.rarity}] ${card.item.name}（${card.rankDisplay}）を引き当てた！`,
      `図鑑コンプ ${ownedSet.size}/${TREND_CARDS.length}種`,
      `#Z世代検定2026`,
    ].join('\n');
    const url = window.location.origin + window.location.pathname;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const glowMeta = packGlow ? RARITY_META[packGlow] : null;
  const singleCost = freeLeft > 0 ? 0 : 15;

  return (
    <div className="pop-in gacha-layout">
      {/* Sub-tab Switcher: Gacha vs License Theme Exchange Shop */}
      <div
        role="tablist"
        aria-label="ガチャ・交換所切替"
        className="gacha-subtabs"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            playTap();
            setSubTab((cur) => (cur === 'gacha' ? 'shop' : 'gacha'));
          }
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'gacha'}
          className={`tab-btn ${subTab === 'gacha' ? 'active' : ''}`}
          onClick={() => {
            playTap();
            setSubTab('gacha');
          }}
        >
          <Gift size={16} aria-hidden="true" />
          <span>2026トレンドガチャ</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'shop'}
          className={`tab-btn ${subTab === 'shop' ? 'active' : ''}`}
          onClick={() => {
            playTap();
            setSubTab('shop');
          }}
        >
          <Palette size={16} aria-hidden="true" />
          <span>免許カスタム交換所 ({unlockedThemeSet.size}/{LICENSE_THEMES.length})</span>
        </button>
      </div>

      {subTab === 'shop' && (
        <section role="tabpanel" className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <span className="sticker-tag" style={{ background: '#121A18', color: '#FDE68A', fontSize: 11.5 }}>
                Z-PT 交換ショップ
              </span>
              <h1 className="display-font" style={{ margin: '7px 0 2px', fontSize: 22 }}>
                免許証カスタム交換所
              </h1>
              <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                余った Z-PT で免許証＆ストーリー画像の限定テーマ枠を解放！一度解放すれば何度でも着せ替えできます。
              </p>
            </div>
            <div
              className="soft-panel mono-font"
              style={{ padding: '8px 13px', fontSize: 16, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Coins size={16} color="#D97706" aria-hidden="true" />
              <span>{collection.zPoints} Z-PT</span>
            </div>
          </div>

          <div className="theme-shop-grid">
            {LICENSE_THEMES.map((t) => {
              const unlocked = unlockedThemeSet.has(t.id) || t.costPts === 0;
              const isEquipped = equippedTheme.id === t.id;
              const canAfford = collection.zPoints >= t.costPts;
              return (
                <article
                  key={t.id}
                  className={`theme-shop-card ${isEquipped ? 'is-equipped' : ''}`}
                >
                  <div
                    className="theme-shop-swatch"
                    style={{ background: t.swatch }}
                    aria-hidden="true"
                  >
                    <span
                      style={{
                        background: isEquipped ? '#121A18' : 'rgba(255,255,255,0.9)',
                        color: isEquipped ? '#4ADEAA' : '#121A18',
                        fontSize: 11,
                        fontWeight: 900,
                        padding: '3px 9px',
                        borderRadius: 999,
                        border: '2px solid #121A18',
                      }}
                    >
                      {isEquipped ? '★ 装着中' : unlocked ? '解放済' : `${t.costPts} Z-PT`}
                    </span>
                  </div>
                  <div style={{ padding: '11px 12px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 900 }}>{t.name}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', lineHeight: 1.45, flex: 1 }}>
                      {t.desc}
                    </div>
                    <button
                      type="button"
                      className={`neo-btn neo-btn-sm ${
                        isEquipped
                          ? 'neo-btn-white'
                          : unlocked
                            ? 'neo-btn-dark'
                            : canAfford
                              ? ''
                              : 'neo-btn-white'
                      }`}
                      disabled={isEquipped}
                      style={{ marginTop: 4, opacity: !unlocked && !canAfford ? 0.62 : 1 }}
                      onClick={() => {
                        onSelectTheme(t.id);
                        if (unlocked || canAfford) {
                          if (equipTimerRef.current) window.clearTimeout(equipTimerRef.current);
                          setEquipAnim({
                            key: Date.now(),
                            label: `🎨 ${t.name} に着せ替え完了！`,
                            isFullFrame: true,
                            showStickerSpot: false,
                          });
                          equipTimerRef.current = window.setTimeout(() => setEquipAnim(null), 1700);
                          window.setTimeout(() => {
                            licensePreviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }, 120);
                        }
                      }}
                    >
                      {isEquipped ? (
                        <>
                          <CheckCircle size={15} weight="fill" aria-hidden="true" />
                          <span>現在のテーマ</span>
                        </>
                      ) : unlocked ? (
                        <>
                          <Palette size={15} aria-hidden="true" />
                          <span>このテーマを着せ替え</span>
                        </>
                      ) : (
                        <>
                          <Lock size={14} aria-hidden="true" />
                          <span>{t.costPts} Z-PT で解放＆装着</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Pack Opener Stage */}
      {subTab === 'gacha' && (
      <section role="tabpanel" className="neo-card gacha-stage-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <span className="sticker-tag" style={{ background: '#121A18', color: '#4ADEAA', fontSize: 11.5 }}>
              本日無料 あと {freeLeft} / {DAILY_FREE_PULL_LIMIT} 回
            </span>
            <h1 className="display-font" style={{ margin: '7px 0 2px', fontSize: 23 }}>
              2026トレンドガチャ
            </h1>
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
              引いた推しカードは「Z世代免許証」に装着できます！
            </p>
          </div>
          <div
            className="soft-panel mono-font"
            style={{ padding: '8px 13px', fontSize: 16, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Coins size={16} color="#D97706" aria-hidden="true" />
            <span>{collection.zPoints} Z-PT</span>
          </div>
        </div>

        {/* 30/30 Complete Commemorative Banner! */}
        {allCollected && (
          <div className="secret-complete-banner">
            <div style={{ fontWeight: 900, fontSize: 13.5 }}>
              <Crown size={16} weight="fill" style={{ verticalAlign: 'middle', marginRight: 5 }} aria-hidden="true" />
              👑 隠し演出解放！全30種コンプリート「2026トレンド完全制覇者」
            </div>
            <button
              type="button"
              className="neo-btn neo-btn-dark neo-btn-sm"
              style={{ width: 'auto' }}
              onClick={openCompleteReward}
            >
              記念証を見る＆シェア
            </button>
          </div>
        )}

        {/* CENTER IN-PLACE THEATER: Rarity-Specific Cut-Ins (R/SR/SSR/UR/LR 昇格!) */}
        <div className={`gacha-theater ${cutinPhase !== 'none' ? `cutin-${cutinPhase}` : ''}`}>
          {cutinPhase !== 'none' && (
            <div className={`gacha-cutin-banner phase-${cutinPhase}`} aria-live="polite">
              {cutinPhase === 'lr-fake' && (
                <span>✨ ただのカードじゃない…！？</span>
              )}
              {cutinPhase === 'lr-upgrade' && (
                <span>🌈 虹昇格!! LEGEND RARE 確定!! 🌈</span>
              )}
              {cutinPhase === 'ur' && (
                <span>⚡ GOLD FLASH!! ULTRA RARE 確定!! ⚡</span>
              )}
              {cutinPhase === 'ssr' && (
                <span>💜 SUPER RARE 確定演出!! ✨</span>
              )}
            </div>
          )}
          {burstKey > 0 && !opening && pulled.length > 0 && (
            <div
              key={`burst-${burstKey}`}
              className="gacha-burst-overlay"
              aria-hidden="true"
              style={{
                background:
                  packGlow === 'LR'
                    ? 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(255,46,147,0.55) 40%, rgba(0,212,255,0.35) 70%, transparent 100%)'
                    : packGlow === 'UR'
                      ? 'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(255,214,0,0.6) 48%, transparent 100%)'
                      : 'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(200,255,46,0.45) 55%, transparent 100%)',
              }}
            />
          )}

          {opening || pulled.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                className={`gacha-pack ${opening ? 'ripping' : ''} ${packGlow === 'LR' ? 'pack-lr' : packGlow === 'UR' ? 'pack-ur' : ''}`}
                onClick={() => runPull(1, singleCost, freeLeft > 0, false)}
                disabled={opening}
                aria-label="パックをタップして1回ガチャを引く"
                style={
                  glowMeta && opening
                    ? { boxShadow: `0 0 42px ${glowMeta.glowColor}, 7px 7px 0 #141414` }
                    : undefined
                }
              >
                <div className="gacha-pack-crimp" aria-hidden="true" />
                <div className="gacha-pack-body">
                  <div className="mono-font" style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em' }}>
                    GEN-Z TREND BOOSTER
                  </div>
                  <div style={{ fontSize: 46, margin: '8px 0' }} aria-hidden="true">
                    {opening ? '💥' : '🎴'}
                  </div>
                  <div className="display-font" style={{ fontSize: 23, lineHeight: 1.2 }}>
                    Z世代2026
                    <br />
                    PACK
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      background: '#121A18',
                      color: '#4ADEAA',
                      borderRadius: 999,
                      padding: '5px 12px',
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    {opening
                      ? packGlow === 'LR'
                        ? '🌈 ビリビリッ!! LR確定!!'
                        : packGlow === 'UR'
                          ? '✨ ビリビリッ!! UR演出!!'
                          : '💥 ビリビリッ…開封中!!'
                      : freeLeft > 0
                        ? `タップで無料開封（残${freeLeft}）`
                        : 'タップで開封（15 Z-PT）'}
                  </div>
                </div>
                <div className="gacha-pack-crimp" aria-hidden="true" />
              </button>

              {!opening && (
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', textAlign: 'center' }}>
                  LRを引いて免許証に装着すると<strong>虹ホログラム枠</strong>に進化！
                </div>
              )}
            </div>
          ) : (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                <span style={{ fontWeight: 900, fontSize: 14.5 }}>
                  🎉 開封結果！（タップで詳細＆装着）
                </span>
                {lastDeltaLabel && (
                  <span className="mono-font" style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--pink-text)' }}>
                    {lastDeltaLabel}
                  </span>
                )}
              </div>

              <div className={pulled.length > 1 ? 'pulled-grid-multi' : 'pulled-grid-single'} style={{ width: '100%' }}>
                {pulled.map(({ card, isNew, refundPts }, idx) => {
                  const meta = RARITY_META[card.rarity];
                  return (
                    <button
                      key={`${card.id}-${idx}-${collection.totalPulls}`}
                      type="button"
                      className={`tcg-card card-flip-reveal ${card.rarity === 'LR' || card.rarity === 'UR' ? 'holo-wrap' : ''}`}
                      style={{ background: meta.frameBg, animationDelay: `${idx * 85}ms` }}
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
                              fontSize: 11,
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
                                fontSize: 10.5,
                                fontWeight: 900,
                                padding: '2px 7px',
                                borderRadius: 999,
                              }}
                            >
                              NEW!
                            </span>
                          ) : (
                            <span className="mono-font" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                              +{refundPts} Z-PT
                            </span>
                          )}
                        </div>

                        <div
                          className="tcg-art-box"
                          style={{ background: `linear-gradient(135deg, ${card.accentHex}22, ${card.accentHex}55)` }}
                        >
                          <span style={{ fontSize: pulled.length === 1 ? 52 : 34 }} aria-hidden="true">
                            {card.emoji}
                          </span>
                        </div>

                        <div style={{ fontWeight: 900, fontSize: pulled.length === 1 ? 17 : 12.5, lineHeight: 1.3, textAlign: 'center' }}>
                          {card.item.name}
                        </div>

                        <div
                          className="mono-font"
                          style={{
                            marginTop: 5,
                            fontSize: 10.5,
                            fontWeight: 800,
                            color: 'var(--ink-muted)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            borderTop: '1px dashed rgba(128,128,128,0.28)',
                            paddingTop: 4,
                          }}
                        >
                          <span>{card.serial}</span>
                          <span style={{ color: 'var(--green-text)' }}>{card.rankDisplay}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 2 }}>
                {pulled.length === 1 && (
                  <button
                    type="button"
                    className={`neo-btn neo-btn-sm ${collection.equippedCardId === pulled[0].card.id ? 'neo-btn-yellow' : 'neo-btn-dark'}`}
                    style={{ width: 'auto', padding: '7px 14px' }}
                    onClick={() => {
                      const c = pulled[0].card;
                      const already = collection.equippedCardId === c.id;
                      triggerGachaEquip(already ? null : c);
                    }}
                  >
                    <Star size={14} aria-hidden="true" />
                    <span>
                      {collection.equippedCardId === pulled[0].card.id
                        ? '免許証に装着中！（タップで解除）'
                        : `免許証に装着（${RARITY_META[pulled[0].card.rarity].equipEffectShort}）`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setPulled([]);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--ink-muted)',
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 10px',
                    textDecoration: 'underline',
                  }}
                >
                  <ArrowCounterClockwise size={14} aria-hidden="true" />
                  <span>パック画面に戻す</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Pull Controls right under the theater */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            type="button"
            className="neo-btn"
            disabled={opening}
            onClick={() => runPull(1, singleCost, freeLeft > 0, false)}
          >
            <Sparkle size={19} aria-hidden="true" />
            <span>
              {pulled.length > 0
                ? freeLeft > 0
                  ? `もう1回引く（本日無料・あと${freeLeft}回）`
                  : 'もう1回引く（15 Z-PT）'
                : freeLeft > 0
                  ? `1回引く（本日無料・あと${freeLeft}回）`
                  : '1回引く（15 Z-PT）'}
            </span>
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <button
              type="button"
              className="neo-btn neo-btn-yellow neo-btn-sm"
              style={{ flexDirection: 'column', gap: 1, padding: '8px 10px', lineHeight: 1.25 }}
              disabled={opening}
              onClick={() => runPull(5, 50, false, false)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Lightning size={15} aria-hidden="true" />
                5連開封
              </span>
              <span className="mono-font" style={{ fontSize: 11.5, opacity: 0.85 }}>50 Z-PT</span>
            </button>

            <button
              type="button"
              className="neo-btn neo-btn-pink neo-btn-sm"
              style={{ flexDirection: 'column', gap: 1, padding: '8px 10px', lineHeight: 1.25 }}
              disabled={opening || allCollected}
              onClick={() => runPull(1, 80, false, true)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Star size={14} aria-hidden="true" />
                {allCollected ? '全30種コンプ済' : '未所持確定'}
              </span>
              <span className="mono-font" style={{ fontSize: 11.5, opacity: 0.92 }}>
                {allCollected ? '30 / 30' : '80 Z-PT'}
              </span>
            </button>
          </div>
        </div>
      </section>
      )}

      {/* BELOW STAGE: Collection Progress + Drop Rates */}
      {subTab === 'gacha' && (
      <section className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, fontWeight: 900 }}>
            <span>トレカ図鑑（{ownedSet.size} / {TREND_CARDS.length}種）</span>
            <span className="mono-font" style={{ color: 'var(--green-text)' }}>{completePct}%</span>
          </div>
          <div className="bar-track" style={{ height: 10 }}>
            <div className="bar-fill" style={{ width: `${completePct}%`, background: '#10B981' }} />
          </div>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
            Z-PTは「検定クリア (+40〜60 Z-PT)」や「毎日ログボ (+30 Z-PT)」で貯まります！
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 2 }}>
            <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onOpenAlbum}>
              <BookOpen size={15} aria-hidden="true" />
              <span style={{ whiteSpace: 'nowrap' }}>トレカ図鑑</span>
            </button>
            <button type="button" className="neo-btn neo-btn-cyan neo-btn-sm" onClick={onGoToQuizHome}>
              <Lightning size={15} aria-hidden="true" />
              <span style={{ whiteSpace: 'nowrap' }}>検定ページへ</span>
            </button>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontWeight: 900, fontSize: 13.5 }}>レアリティ＆排出確率（本アプリ独自設定）</span>
            <span className="mono-font" style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
              累計 {collection.totalPulls} 回
            </span>
          </div>
          <p style={{ margin: '0 0 9px', fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
            ランキング順位と世代差をもとにレアリティを割り振っています。ダブり時のみ Z-PT が還元されます。
          </p>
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
                  <div className="mono-font" style={{ fontSize: 11.5, fontWeight: 900, marginTop: 4, color: '#141414', background: 'rgba(255,255,255,0.86)', borderRadius: 6, padding: '1px 0' }}>
                    {m.ratePct}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* LIVE LICENSE / PROVISIONAL LICENSE PREVIEW RIGHT ON GACHA SCREEN! */}
      <section ref={licensePreviewRef} className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 15 }}>
            <IdentificationCard size={18} color="var(--green-text)" aria-hidden="true" />
            <span>{isProvisional ? '仮免許証デコプレビュー' : 'あなたの免許証デコプレビュー'}</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="mono-font" style={{ fontSize: 11, fontWeight: 900, background: 'var(--surface-soft)', border: '1.5px solid var(--ink)', padding: '3px 9px', borderRadius: 999 }}>
              🎨 {equippedTheme.name}
            </span>
            {equippedCard ? (
              <>
                <span className="mono-font" style={{ fontSize: 11, fontWeight: 900, background: '#121A18', color: '#4ADEAA', padding: '3px 9px', borderRadius: 999 }}>
                  装着中：{equippedCard.emoji} [{equippedCard.rarity}] {equippedCard.item.name}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ minHeight: 28, padding: '3px 9px', fontSize: 11 }}
                  onClick={() => triggerGachaEquip(null)}
                >
                  外す
                </button>
              </>
            ) : (
              <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                カード未装着
              </span>
            )}
          </div>
        </div>

        <div style={{ fontSize: 12, fontWeight: 800, color: equippedCard ? 'var(--green-text)' : 'var(--ink-muted)' }}>
          {equippedCard
            ? `反映中：${RARITY_META[equippedCard.rarity].equipEffectDesc}`
            : '引いたカードの詳細から「装着」を押すと、免許証の写真下ステッカーや外枠（LR虹ホロ／UR金箔）がリアルタイムで変わります！'}
        </div>

        <div
          style={{
            background: 'var(--surface-soft)',
            border: 'var(--border-subtle)',
            borderRadius: 14,
            padding: 8,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div style={{ position: 'relative', width: '100%', maxWidth: 560, aspectRatio: '1200 / 675', borderRadius: 10, overflow: 'hidden' }}>
            {licensePreview ? (
              <img
                src={licensePreview.objectUrl}
                alt={isProvisional ? '仮免許証デコプレビュー' : '免許証デコプレビュー'}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                免許証を読み込み中…
              </div>
            )}

            {equipAnim && (
              <div key={equipAnim.key} className="equip-anim-overlay" aria-live="polite">
                <div className="equip-anim-sweep" />
                {equipAnim.isFullFrame && (
                  <div className="equip-spot-ring" style={{ inset: '0px', borderRadius: 10 }} />
                )}
                {equipAnim.showStickerSpot !== false && (
                  <div className="equip-spot-ring" style={{ ...LICENSE_STICKER_PCT, borderRadius: 8 }} />
                )}
                <div className="equip-callout-pill" style={{ top: '44%' }}>
                  {equipAnim.label}
                </div>
              </div>
            )}
          </div>
        </div>

        {isProvisional && (
          <div className="soft-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, lineHeight: 1.5 }}>
              <strong>これは仮免許証（サンプル）です！</strong>
              <br />
              検定を受けると、あなた自身の24タイプ＆純度の本免許に変わります。
            </div>
            <button
              type="button"
              className="neo-btn neo-btn-sm"
              style={{ width: 'auto' }}
              onClick={onGoToQuizHome}
            >
              <span>検定を受けて本免許を発行</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Portal Modal: Card Details */}
      <Modal
        open={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        ariaLabelledBy="card-detail-title"
      >
        {selectedCard && (
          <>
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
              <div style={{ background: '#FFFFFF', color: '#141414', borderRadius: 12, padding: '14px', border: '2px solid #141414' }}>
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
                  <span className="mono-font" style={{ fontSize: 12, fontWeight: 800, color: '#555' }}>
                    {selectedCard.serial} ・ 所持 ×{collection.cardCounts[selectedCard.id] ?? 1}
                  </span>
                </div>

                <div style={{ fontSize: 52, textAlign: 'center', margin: '10px 0 6px' }} aria-hidden="true">
                  {selectedCard.emoji}
                </div>
                <h2 id="card-detail-title" style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 900, textAlign: 'center' }}>
                  {selectedCard.item.name}
                </h2>
                <div className="mono-font" style={{ display: 'flex', justifyContent: 'center', gap: 10, fontSize: 12, fontWeight: 800, marginBottom: 10 }}>
                  <span>総合 {selectedCard.rankDisplay}</span>
                  <span style={{ color: '#007A33' }}>Z世代回答 {selectedCard.item.genZRate}%</span>
                </div>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, fontWeight: 500, color: '#222' }}>
                  {selectedCard.item.shortDesc}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                className={`neo-btn neo-btn-sm ${collection.equippedCardId === selectedCard.id ? 'neo-btn-yellow' : ''}`}
                onClick={() => {
                  const already = collection.equippedCardId === selectedCard.id;
                  triggerGachaEquip(already ? null : selectedCard);
                  setSelectedCard(null);
                }}
              >
                <Star size={15} aria-hidden="true" />
                <span>
                  {collection.equippedCardId === selectedCard.id
                    ? '免許証に装着中！（タップで解除）'
                    : `免許証に装着（${RARITY_META[selectedCard.rarity].equipEffectShort}）`}
                </span>
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                <button type="button" className="neo-btn neo-btn-dark neo-btn-sm" onClick={() => handleShareCardX(selectedCard)}>
                  <ShareNetwork size={16} aria-hidden="true" />
                  <span>𝕏 で自慢する</span>
                  <ArrowSquareOut size={13} aria-hidden="true" />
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
          </>
        )}
      </Modal>

      {/* Secret 30/30 Complete Celebration Modal (Confetti + Image Share!) */}
      <CompleteCelebrationModal
        open={completeModalOpen}
        nickname={nickname}
        totalPulls={collection.totalPulls}
        onClose={() => setCompleteModalOpen(false)}
        onToast={onToast}
      />
    </div>
  );
};
