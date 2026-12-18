import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Copy,
  CreditCard,
  Dices,
  Download,
  ExternalLink,
  IdCard,
  Maximize2,
  MessageCircle,
  PackageOpen,
  Receipt,
  RefreshCw,
  RotateCcw,
  Share2,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  buildChallengeUrl,
  buildShareText,
  ChallengeData,
  DiagnosisResult,
  MODE_LABELS,
  RANDOM_NICKNAMES,
} from '../utils/scoring';
import { RARITY_META, TREND_CARDS, TrendCard } from '../data/cards';
import { CollectionState, hasSeenRevealOnce, markRevealSeen } from '../utils/storage';
import {
  renderArchetypeCardAsset,
  renderChallengeVsCardAsset,
  renderLicenseCardAsset,
  renderReceiptCardAsset,
  RenderedCardAsset,
} from '../utils/shareCard';
import { copyTextSafely } from '../utils/clipboard';
import { playFanfare, playRetroReveal, playTap } from '../utils/sound';
import { RadarChart } from './RadarChart';
import { Modal } from './Modal';

interface ResultViewProps {
  result: DiagnosisResult;
  allMastered: boolean;
  collection: CollectionState;
  rewardPts: number;
  unlockedCardsCount: number;
  remainingUnseenCount?: number;
  challenge: ChallengeData | null;
  onNicknameChange: (nextName: string) => void;
  onEquipCard: (cardId: string | null) => void;
  onReplaySameMode: () => void;
  onRetryHome: () => void;
  onTryHard: () => void;
  onTrySameChallengeMode: (mode: ChallengeData['mode']) => void;
  onOpenGacha: () => void;
  onOpenDictionary: () => void;
  onToast: (msg: string) => void;
}

type CardTab = 'license' | 'archetype' | 'receipt' | 'vs';

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  allMastered,
  collection,
  rewardPts,
  unlockedCardsCount,
  remainingUnseenCount = 0,
  challenge,
  onNicknameChange,
  onEquipCard,
  onReplaySameMode,
  onRetryHome,
  onTryHard,
  onTrySameChallengeMode,
  onOpenGacha,
  onOpenDictionary,
  onToast,
}) => {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Quick 0.65s reveal ONLY on the very first result; instant thereafter!
  const [revealing, setRevealing] = useState(() => !prefersReduced && !hasSeenRevealOnce());
  const [cardTab, setCardTab] = useState<CardTab>(challenge ? 'vs' : 'license');
  const [licenseAsset, setLicenseAsset] = useState<RenderedCardAsset | null>(null);
  const [archetypeAsset, setArchetypeAsset] = useState<RenderedCardAsset | null>(null);
  const [receiptAsset, setReceiptAsset] = useState<RenderedCardAsset | null>(null);
  const [vsAsset, setVsAsset] = useState<RenderedCardAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [editName, setEditName] = useState(result.nickname === '名無しのZ民' ? '' : result.nickname);
  const [expandedLogIdx, setExpandedLogIdx] = useState<number | null>(null);

  const [dispPurity, setDispPurity] = useState(prefersReduced ? result.purity : 0);
  const [dispDev, setDispDev] = useState(prefersReduced ? result.deviation : 30);

  const celebratedRef = useRef(false);
  const nameDebounceRef = useRef<number | null>(null);

  const ownedCards: TrendCard[] = useMemo(() => {
    const ownedSet = new Set(collection.ownedIds);
    const order = { LR: 0, UR: 1, SSR: 2, SR: 3, R: 4 };
    return TREND_CARDS.filter((c) => ownedSet.has(c.id)).sort(
      (a, b) => order[a.rarity] - order[b.rarity] || a.cardNo - b.cardNo
    );
  }, [collection.ownedIds]);

  const equippedCard: TrendCard | null = useMemo(() => {
    if (!collection.equippedCardId) return null;
    return ownedCards.find((c) => c.id === collection.equippedCardId) ?? null;
  }, [collection.equippedCardId, ownedCards]);

  useEffect(() => {
    if (!revealing) return;
    markRevealSeen();
    const t = window.setTimeout(() => setRevealing(false), 620);
    return () => window.clearTimeout(t);
  }, [revealing]);

  useEffect(() => {
    if (revealing) return;

    if (!celebratedRef.current) {
      celebratedRef.current = true;
      // Confetti ONLY when passed!
      if (result.passed) {
        playFanfare();
        if (!prefersReduced) {
          import('canvas-confetti')
            .then((mod) => {
              mod.default({
                particleCount: result.purity >= 90 ? 95 : 65,
                spread: 72,
                origin: { y: 0.55 },
                colors: ['#FFE600', '#C8FF2E', '#FF2E93', '#00D4FF'],
                disableForReducedMotion: true,
              });
            })
            .catch(() => {});
        }
      } else {
        playRetroReveal();
      }
    }

    if (prefersReduced) {
      setDispPurity(result.purity);
      setDispDev(result.deviation);
      return;
    }

    const start = performance.now();
    const duration = 560;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDispPurity(Math.round(result.purity * eased));
      setDispDev(Math.round(25 + (result.deviation - 25) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [revealing, result.purity, result.deviation, result.passed, prefersReduced]);

  useEffect(() => {
    let cancelled = false;
    const created: RenderedCardAsset[] = [];

    setRendering(true);
    const jobs: Promise<RenderedCardAsset | null>[] = [
      renderLicenseCardAsset(result, allMastered, equippedCard),
      renderArchetypeCardAsset(result, equippedCard),
      renderReceiptCardAsset(result, equippedCard),
      challenge ? renderChallengeVsCardAsset(result, challenge) : Promise.resolve(null),
    ];

    Promise.all(jobs)
      .then(([lic, arch, rec, vs]) => {
        if (cancelled) {
          [lic, arch, rec, vs].forEach((a) => a && URL.revokeObjectURL(a.objectUrl));
          return;
        }
        [lic, arch, rec, vs].forEach((a) => a && created.push(a));
        setLicenseAsset(lic);
        setArchetypeAsset(arch);
        setReceiptAsset(rec);
        setVsAsset(vs);
        setRendering(false);
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      created.forEach((a) => URL.revokeObjectURL(a.objectUrl));
    };
  }, [result, allMastered, equippedCard, challenge]);

  const handleNameInput = (val: string) => {
    setEditName(val);
    if (nameDebounceRef.current) window.clearTimeout(nameDebounceRef.current);
    nameDebounceRef.current = window.setTimeout(() => {
      onNicknameChange(val);
    }, 260);
  };

  const handleRandomName = () => {
    playTap();
    const pick = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
    setEditName(pick);
    onNicknameChange(pick);
  };

  const activeAsset =
    cardTab === 'license'
      ? licenseAsset
      : cardTab === 'archetype'
        ? archetypeAsset
        : cardTab === 'vs'
          ? vsAsset
          : receiptAsset;

  const canNativeFileShare =
    typeof navigator !== 'undefined' &&
    Boolean(activeAsset && navigator.canShare?.({ files: [activeAsset.file] }));

  const handleNativeShareImage = async () => {
    playTap();
    if (!activeAsset) return;
    try {
      await navigator.share({
        title: 'Z世代検定 2026',
        text: buildShareText(result, challenge),
        url: buildChallengeUrl(result),
        files: [activeAsset.file],
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload(cardTab);
      }
    }
  };

  const handleDownload = (type: CardTab) => {
    playTap();
    const asset =
      type === 'license'
        ? licenseAsset
        : type === 'archetype'
          ? archetypeAsset
          : type === 'vs'
            ? vsAsset
            : receiptAsset;
    if (!asset) return;
    const a = document.createElement('a');
    a.href = asset.objectUrl;
    a.download = asset.file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast('PNG画像を保存しました！スマホは画像タップ→長押しでも保存OK');
  };

  const handleShareX = () => {
    playTap();
    const text = buildShareText(result, challenge);
    const challengeUrl = buildChallengeUrl(result);
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(challengeUrl)}`;
    window.open(intent, '_blank', 'noopener,noreferrer');
  };

  const handleShareLine = () => {
    playTap();
    const text = `${buildShareText(result, challenge)}\n${buildChallengeUrl(result)}`;
    window.open(`https://line.me/R/share?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleCopyChallenge = async () => {
    playTap();
    const url = buildChallengeUrl(result);
    const msg = challenge
      ? `${buildShareText(result, challenge)}\n${url}`
      : `【Z世代検定2026 挑戦状】\n${result.nickname}：純度${result.purity}%（[${result.archetype.code}] ${result.archetype.name}）\nこの記録、超えられる？👇\n${url}`;
    const ok = await copyTextSafely(msg);
    onToast(ok ? '挑戦状URLをコピーしました！' : 'コピーに失敗しました');
  };

  const handleCopyText = async () => {
    playTap();
    const ok = await copyTextSafely(buildShareText(result, challenge));
    onToast(ok ? '結果テキストをコピーしました！' : 'コピーに失敗しました');
  };

  if (revealing) {
    return (
      <section
        className="neo-card pop-in"
        aria-live="polite"
        style={{
          background: '#141414',
          color: '#FFFFFF',
          textAlign: 'center',
          padding: '44px 20px',
          maxWidth: 460,
          margin: '0 auto',
        }}
      >
        <div style={{ fontSize: 44, marginBottom: 10 }} className="pulse-urgent" aria-hidden="true">
          ⚡
        </div>
        <h1 className="display-font" style={{ margin: 0, fontSize: 22, color: '#C8FF2E' }}>
          結果を判定中…
        </h1>
      </section>
    );
  }

  const challengeDiff = challenge ? result.purity - challenge.purity : null;
  const challengeModeMismatch = challenge && challenge.mode !== result.mode;

  const tabCols = challenge ? 4 : 3;

  return (
    <div className={`pop-in result-layout ${result.mode === 'hard' ? 'hard-stage' : ''}`}>
      {/* AREA 1: COMPACT HERO RESULT */}
      <div className="result-area-hero" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {challenge && challengeDiff !== null && (
          <section className="challenge-banner pop-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 900, fontSize: 15, color: '#FFE600' }}>
              <Trophy size={18} aria-hidden="true" />
              <span>
                {challengeDiff > 0
                  ? `${challenge.name}さんに +${challengeDiff}% 差で勝利！`
                  : challengeDiff === 0
                    ? `${challenge.name}さんと完全ドロー！`
                    : `${challenge.name}さんに ${Math.abs(challengeDiff)}% 差で敗北…`}
              </span>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>
              あなた：{result.purity}% vs {challenge.name}：{challenge.purity}%
              {challengeModeMismatch && '（別モード参考記録）'}
            </div>
            {challengeModeMismatch && (
              <button
                type="button"
                className="neo-btn neo-btn-yellow neo-btn-sm"
                style={{ marginTop: 9 }}
                onClick={() => onTrySameChallengeMode(challenge.mode)}
              >
                <Swords size={15} aria-hidden="true" />
                <span>同じ「{MODE_LABELS[challenge.mode]}」で再戦する</span>
              </button>
            )}
          </section>
        )}

        <section className="neo-card" style={{ textAlign: 'center', padding: '18px 16px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <span
              className="sticker-tag"
              style={{
                background: result.passed ? '#007A33' : '#141414',
                color: result.passed ? '#FFFFFF' : '#FFE600',
                fontSize: 12.5,
                padding: '4px 12px',
              }}
            >
              {result.passed ? '検定 合格' : '検定 不合格'}
            </span>
            <span
              className="sticker-tag mono-font"
              style={{
                background: result.archetype.primaryColor,
                color: '#FFFFFF',
                fontSize: 12.5,
                padding: '4px 11px',
              }}
            >
              TYPE: {result.archetype.code}
            </span>
            <span
              className="sticker-tag"
              style={{
                background: result.gradeColor,
                color: result.gradeTextColor,
                fontSize: 12,
                padding: '4px 11px',
              }}
            >
              {result.grade}
            </span>
          </div>

          <h1 className="display-font" style={{ margin: '0 0 4px', fontSize: 23, lineHeight: 1.28 }}>
            {result.title}
          </h1>
          <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 800, color: 'var(--pink-text)' }}>
            {result.subtitle}
          </p>
          <p style={{ margin: '0 0 12px', fontSize: 12.5, fontWeight: 900 }}>
            {result.viralHook}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 10 }}>
            <div style={{ background: '#141414', color: '#C8FF2E', borderRadius: 14, padding: '10px 6px', border: '2px solid #141414' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#FFFFFF' }}>Z世代純度</div>
              <div className="mono-font" style={{ fontSize: 27, fontWeight: 800, lineHeight: 1.15 }}>
                {dispPurity}%
              </div>
            </div>
            <div style={{ background: '#FFE600', color: '#141414', borderRadius: 14, padding: '10px 6px', border: '2px solid #141414' }}>
              <div style={{ fontSize: 11, fontWeight: 800 }}>Z世代偏差値</div>
              <div className="mono-font" style={{ fontSize: 27, fontWeight: 800, lineHeight: 1.15 }}>
                {dispDev}
              </div>
            </div>
            <div style={{ background: '#E0FAFF', color: '#141414', borderRadius: 14, padding: '10px 6px', border: '2px solid #141414' }}>
              <div style={{ fontSize: 11, fontWeight: 800 }}>トレンド体感</div>
              <div style={{ fontSize: 14.5, fontWeight: 900, lineHeight: 2.1 }}>
                {result.trendEraLabel}
              </div>
            </div>
          </div>

          {(rewardPts > 0 || unlockedCardsCount > 0 || result.speedBonusPct > 0) && (
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
              {rewardPts > 0 && (
                <span className="soft-panel mono-font" style={{ padding: '3px 10px', fontSize: 11.5, fontWeight: 900 }}>
                  報酬 +{rewardPts} Z-PT
                </span>
              )}
              {unlockedCardsCount > 0 && (
                <span className="soft-panel" style={{ padding: '3px 10px', fontSize: 11.5, fontWeight: 900, color: 'var(--green-text)' }}>
                  新規トレカ {unlockedCardsCount}枚解放
                </span>
              )}
              {result.speedBonusPct > 0 && (
                <span className="soft-panel" style={{ padding: '3px 10px', fontSize: 11.5, fontWeight: 900, color: 'var(--pink-text)' }}>
                  早押し +{result.speedBonusPct}%
                </span>
              )}
            </div>
          )}
        </section>
      </div>

      {/* AREA 2: SHARE CARD STUDIO (Right sticky on PC / Immediately below Hero on Mobile!) */}
      <section className="neo-card result-area-studio pc-sticky-col" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 15.5 }}>シェア用カード（タップで拡大）</h2>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>QR・URL入り</span>
        </div>

        {/* Format Switch Tabs */}
        <div
          role="tablist"
          aria-label="シェアカードの種類"
          style={{ display: 'grid', gridTemplateColumns: `repeat(${tabCols}, 1fr)`, gap: 6 }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'license'}
            className={`tab-btn ${cardTab === 'license' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 3px' }}
            onClick={() => {
              playTap();
              setCardTab('license');
            }}
          >
            <CreditCard size={13} aria-hidden="true" />
            <span>免許証</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'archetype'}
            className={`tab-btn ${cardTab === 'archetype' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 3px' }}
            onClick={() => {
              playTap();
              setCardTab('archetype');
            }}
          >
            <IdCard size={13} aria-hidden="true" />
            <span>16タイプ</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'receipt'}
            className={`tab-btn ${cardTab === 'receipt' ? 'active' : ''}`}
            style={{ fontSize: 11.5, padding: '8px 3px' }}
            onClick={() => {
              playTap();
              setCardTab('receipt');
            }}
          >
            <Receipt size={13} aria-hidden="true" />
            <span>レシート</span>
          </button>
          {challenge && (
            <button
              type="button"
              role="tab"
              aria-selected={cardTab === 'vs'}
              className={`tab-btn ${cardTab === 'vs' ? 'active' : ''}`}
              style={{ fontSize: 11.5, padding: '8px 3px' }}
              onClick={() => {
                playTap();
                setCardTab('vs');
              }}
            >
              <Swords size={13} aria-hidden="true" />
              <span>VS比較</span>
            </button>
          )}
        </div>

        {/* Click-to-Zoom Card Preview */}
        <button
          type="button"
          onClick={() => {
            if (activeAsset && !rendering) {
              playTap();
              setZoomOpen(true);
            }
          }}
          aria-label="カードを全画面で拡大表示する"
          style={{
            background: 'var(--surface-soft)',
            border: 'var(--border-subtle)',
            borderRadius: 16,
            padding: 10,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: activeAsset ? 'zoom-in' : 'default',
            position: 'relative',
            width: '100%',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: cardTab === 'license' || cardTab === 'vs' ? '100%' : 245,
              aspectRatio: cardTab === 'license' || cardTab === 'vs' ? '1200 / 675' : '900 / 1600',
              background: '#E8E6DC',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {activeAsset && !rendering ? (
              <img
                src={activeAsset.objectUrl}
                alt={`${result.nickname}の診断結果カード`}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <span style={{ fontSize: 13, fontWeight: 800, color: '#555' }}>
                <Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} aria-hidden="true" />
                生成中…
              </span>
            )}
          </div>
          {activeAsset && !rendering && (
            <span
              style={{
                position: 'absolute',
                bottom: 16,
                right: 16,
                background: 'rgba(20,20,20,0.82)',
                color: '#FFFFFF',
                borderRadius: 999,
                padding: '4px 9px',
                fontSize: 11,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Maximize2 size={12} aria-hidden="true" /> 拡大
            </span>
          )}
        </button>

        {/* SINGLE DOMINANT PRIMARY ACTION + ALWAYS-AVAILABLE PNG DOWNLOAD */}
        <div style={{ display: 'flex', gap: 8 }}>
          {canNativeFileShare ? (
            <>
              <button type="button" className="neo-btn" style={{ flex: 1 }} onClick={handleNativeShareImage}>
                <Share2 size={18} aria-hidden="true" />
                <span>画像ごとSNSへシェア</span>
              </button>
              <button
                type="button"
                className="neo-btn neo-btn-white"
                style={{ width: 54, padding: 0, flexShrink: 0 }}
                onClick={() => handleDownload(cardTab)}
                aria-label="PNG画像を保存する"
                title="PNG画像を保存"
              >
                <Download size={18} aria-hidden="true" />
              </button>
            </>
          ) : (
            <button type="button" className="neo-btn" onClick={() => handleDownload(cardTab)}>
              <Download size={18} aria-hidden="true" />
              <span>
                {cardTab === 'license'
                  ? '免許証を保存（PNG）'
                  : cardTab === 'archetype'
                    ? '16タイプ縦長を保存（PNG）'
                    : cardTab === 'vs'
                      ? 'VS比較画像を保存（PNG）'
                      : '脳内レシートを保存（PNG）'}
              </span>
            </button>
          )}
        </div>

        {/* COMPACT 4-ICON SHARE ROW (Replaces cluttered 10-button stack!) */}
        <div className="share-circle-row">
          <button type="button" className="share-circle-btn" onClick={handleShareX}>
            <span className="share-circle-dot" style={{ background: '#141414', color: '#FFFFFF' }}>
              <Share2 size={14} aria-hidden="true" />
            </span>
            <span>𝕏 ポスト</span>
          </button>
          <button type="button" className="share-circle-btn" onClick={handleShareLine}>
            <span className="share-circle-dot" style={{ background: '#06C755', color: '#141414' }}>
              <MessageCircle size={14} aria-hidden="true" />
            </span>
            <span>LINE</span>
          </button>
          <button type="button" className="share-circle-btn" onClick={handleCopyChallenge}>
            <span className="share-circle-dot" style={{ background: '#FFE600', color: '#141414' }}>
              <Swords size={14} aria-hidden="true" />
            </span>
            <span>挑戦状URL</span>
          </button>
          <button type="button" className="share-circle-btn" onClick={handleCopyText}>
            <span className="share-circle-dot" style={{ background: '#FFFFFF', color: '#141414' }}>
              <Copy size={14} aria-hidden="true" />
            </span>
            <span>文字コピー</span>
          </button>
        </div>

        {/* Collapsible Customization Drawer (Name + Gacha Card Equip!) */}
        <details className="soft-panel log-details" style={{ padding: '10px 12px' }}>
          <summary
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontWeight: 900,
              fontSize: 13,
            }}
          >
            <span>名前変更・ガチャ推しトレカ装着（{ownedCards.length}/30）</span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            <div>
              <label htmlFor="result-name-input" style={{ display: 'block', fontSize: 11.5, fontWeight: 800, marginBottom: 5 }}>
                カードに印字する名前（14文字まで）
              </label>
              <div style={{ display: 'flex', gap: 7 }}>
                <input
                  id="result-name-input"
                  className="neo-input"
                  style={{ minHeight: 42, padding: '7px 11px' }}
                  type="text"
                  maxLength={14}
                  placeholder="例：渋谷のドパガキ"
                  value={editName}
                  onChange={(e) => handleNameInput(e.target.value)}
                />
                <button
                  type="button"
                  className="icon-btn"
                  style={{ flexShrink: 0, borderRadius: 12 }}
                  onClick={handleRandomName}
                >
                  <Dices size={15} aria-hidden="true" />
                  <span>おまかせ</span>
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 800, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Star size={13} color="#B87A00" aria-hidden="true" />
                <span>推しトレカ装着（LRは虹ホロ枠・URは金枠に変化！）</span>
              </div>
              {ownedCards.length > 0 ? (
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onEquipCard(null);
                    }}
                    style={{
                      flexShrink: 0,
                      minHeight: 34,
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: '2px solid #141414',
                      background: !equippedCard ? '#141414' : '#FFFFFF',
                      color: !equippedCard ? '#C8FF2E' : '#141414',
                      fontSize: 11.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    なし
                  </button>
                  {ownedCards.map((c) => {
                    const isEq = equippedCard?.id === c.id;
                    const rMeta = RARITY_META[c.rarity];
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          playTap();
                          onEquipCard(c.id);
                          onToast(`[${c.rarity}] ${c.item.name} をカードに装着しました！`);
                        }}
                        style={{
                          flexShrink: 0,
                          minHeight: 34,
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: '2px solid #141414',
                          background: isEq ? rMeta.frameBg : '#FFFFFF',
                          color: '#141414',
                          fontSize: 11.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                        }}
                      >
                        {c.emoji} [{c.rarity}] {c.item.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onOpenGacha}>
                  <PackageOpen size={14} aria-hidden="true" />
                  <span>トレカガチャで推しカードを引く</span>
                </button>
              )}
            </div>
          </div>
        </details>
      </section>

      {/* AREA 3: DETAILS (Comment, Radar, Collapsible Log, Next Actions) */}
      <div className="result-area-details" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <section className="neo-card" style={{ padding: '16px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 900 }}>詳しいタイプ解説</h2>
          <p className="body-copy" style={{ margin: '0 0 12px' }}>
            {result.comment}
          </p>
          <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 13, fontWeight: 800 }}>
              認定界隈：<strong>{result.kaiwaiEmoji} {result.kaiwaiName}</strong>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>
              相性◎：<strong>{result.bestMatch}</strong> ／ 天敵：<strong>{result.frenemyMatch}</strong>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--pink-text)', paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.3)' }}>
              免許の条件等：{result.licenseCondition}
            </div>
          </div>
        </section>

        <details className="neo-card log-details" style={{ padding: '14px 16px' }}>
          <summary style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 900, fontSize: 15 }}>
            <span>5大界隈レーダーを見る</span>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <div style={{ marginTop: 10 }}>
            <RadarChart scores={result.axisScores} />
          </div>
        </details>

        <details className="neo-card log-details" style={{ padding: '14px 16px' }}>
          <summary style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 900, fontSize: 15 }}>
            <span>今回の診断ログを見る（{result.scoreCount}/{result.totalCount}）</span>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 10 }}>
            {result.receiptItems.map((item, i) => {
              const isOpen = expandedLogIdx === i;
              return (
                <div key={`${item.label}-${i}`} className="soft-panel" style={{ padding: '9px 11px' }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      playTap();
                      setExpandedLogIdx(isOpen ? null : i);
                    }}
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      textAlign: 'left',
                      color: 'inherit',
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    <span>{item.label}</span>
                    <span className="mono-font" style={{ color: item.hit ? 'var(--green-text)' : 'var(--ink-muted)', fontSize: 12, flexShrink: 0 }}>
                      {item.rightText}
                    </span>
                  </button>
                  {isOpen && item.explanation && (
                    <div style={{ marginTop: 7, paddingTop: 7, borderTop: '1px dashed rgba(128,128,128,0.28)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <p className="body-copy" style={{ margin: 0, fontSize: 13 }}>
                        {item.explanation}
                      </p>
                      {item.linkUrl && (
                        <a
                          href={item.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="explain-link-btn"
                          style={{ padding: '7px 11px', fontSize: 12 }}
                          onClick={() => playTap()}
                        >
                          <span style={{ flex: 1 }}>{item.linkLabel || '公式・元ネタを見る'}</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </details>

        {/* Clean Secondary Next-Step Row */}
        <div className="home-mini-links">
          <button type="button" className="home-sub-btn" onClick={onOpenGacha}>
            <span className="home-sub-icon" aria-hidden="true">
              <PackageOpen size={15} color="#B87A00" />
            </span>
            <div>
              <div className="home-sub-title">トレカガチャ</div>
              <div className="home-sub-desc">貯まったPTで引く</div>
            </div>
          </button>

          {result.mode !== 'hard' ? (
            <button type="button" className="home-sub-btn" onClick={onTryHard}>
              <span className="home-sub-icon" aria-hidden="true">
                <Skull size={15} color="#C80064" />
              </span>
              <div>
                <div className="home-sub-title">裏・激ムズ検定</div>
                <div className="home-sub-desc">深層モードに挑戦</div>
              </div>
            </button>
          ) : (
            <button type="button" className="home-sub-btn" onClick={onOpenDictionary}>
              <span className="home-sub-icon" aria-hidden="true">
                <BookOpen size={15} />
              </span>
              <div>
                <div className="home-sub-title">2026トレンド図鑑</div>
                <div className="home-sub-desc">全データ＆解説</div>
              </div>
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onReplaySameMode}>
            <RefreshCw size={15} aria-hidden="true" />
            <span>
              {remainingUnseenCount > 0
                ? `新問題であと${remainingUnseenCount}問！`
                : '別問題でもう1回'}
            </span>
          </button>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onRetryHome}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>トップへ戻る</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Zoom Modal (Portal -> centered, Esc closes!) */}
      <Modal
        open={zoomOpen && Boolean(activeAsset)}
        onClose={() => setZoomOpen(false)}
        ariaLabel="シェアカード拡大プレビュー"
        maxWidth={680}
      >
        {activeAsset && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 900, fontSize: 15 }}>拡大プレビュー（長押し保存もOK）</span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 36, padding: '4px 10px' }}
                onClick={() => setZoomOpen(false)}
                aria-label="閉じる"
              >
                <X size={15} />
              </button>
            </div>
            <img
              src={activeAsset.objectUrl}
              alt="拡大されたシェアカード"
              style={{
                width: '100%',
                maxHeight: '72vh',
                objectFit: 'contain',
                borderRadius: 12,
                display: 'block',
                margin: '0 auto',
              }}
            />
            <button type="button" className="neo-btn neo-btn-sm" onClick={() => handleDownload(cardTab)}>
              <Download size={16} aria-hidden="true" />
              <span>この画像を保存する（PNG）</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
