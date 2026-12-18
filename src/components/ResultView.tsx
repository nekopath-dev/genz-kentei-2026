import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowsOutSimple,
  ArrowSquareOut,
  BookOpen,
  CaretDown,
  ChatCircleDots,
  Copy,
  DeviceMobile,
  DiceFive,
  DownloadSimple,
  Fire,
  Gift,
  IdentificationCard,
  Lightning,
  ShareNetwork,
  Skull,
  Sparkle,
  Star,
  Sword,
  Trophy,
  X,
} from '@phosphor-icons/react';
import {
  buildChallengeUrl,
  buildShareText,
  buildStoryCaption,
  ChallengeData,
  DiagnosisResult,
  MODE_LABELS,
  RANDOM_NICKNAMES,
  SHARE_COPY_PRESETS,
  ShareCopyStyle,
} from '../utils/scoring';
import { getLevelProgress, LastXpEvent } from '../utils/level';
import { RARITY_META, TREND_CARDS, TrendCard } from '../data/cards';
import { CollectionState, hasSeenRevealOnce, markRevealSeen } from '../utils/storage';
import {
  renderLicenseCardAsset,
  renderStoryCardAsset,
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
  lastXpEvent: LastXpEvent | null;
  challenge: ChallengeData | null;
  onNicknameChange: (nextName: string) => void;
  onEquipCard: (cardId: string | null) => void;
  onReplaySameMode: () => void;
  onRetryHome: () => void;
  onTrySurvival: () => void;
  onTryHard: () => void;
  onTrySameChallengeMode: (mode: ChallengeData['mode']) => void;
  onOpenGacha: () => void;
  onOpenDictionary: () => void;
  onToast: (msg: string) => void;
}

type CardTab = 'x' | 'story';

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  allMastered,
  collection,
  rewardPts,
  unlockedCardsCount,
  remainingUnseenCount = 0,
  lastXpEvent,
  challenge,
  onNicknameChange,
  onEquipCard,
  onReplaySameMode,
  onRetryHome,
  onTrySurvival,
  onTryHard,
  onTrySameChallengeMode,
  onOpenGacha,
  onOpenDictionary,
  onToast,
}) => {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const levelInfo = useMemo(() => getLevelProgress(collection.xp), [collection.xp]);

  // Quick 0.62s reveal ONLY on the very first result; instant thereafter!
  const [revealing, setRevealing] = useState(() => !prefersReduced && !hasSeenRevealOnce());
  const [cardTab, setCardTab] = useState<CardTab>('x');
  const [copyStyle, setCopyStyle] = useState<ShareCopyStyle>(() =>
    challenge ? 'challenge' : result.passed ? 'viral' : 'roast'
  );
  const [licenseAsset, setLicenseAsset] = useState<RenderedCardAsset | null>(null);
  const [storyAsset, setStoryAsset] = useState<RenderedCardAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [editName, setEditName] = useState(result.nickname === '名無しのZ民' ? '' : result.nickname);
  const [expandedLogIdx, setExpandedLogIdx] = useState<number | null>(null);

  const [dispPurity, setDispPurity] = useState(prefersReduced ? result.purity : 0);
  const [dispDev, setDispDev] = useState(prefersReduced ? result.deviation : 30);
  const [animatedXpPct, setAnimatedXpPct] = useState(prefersReduced ? levelInfo.pct : 0);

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
      if (result.passed) {
        playFanfare();
        if (!prefersReduced) {
          import('canvas-confetti')
            .then((mod) => {
              mod.default({
                particleCount: result.purity >= 90 || lastXpEvent?.leveledUp ? 95 : 65,
                spread: 74,
                origin: { y: 0.55 },
                colors: ['#4ADEAA', '#FF3B8D', '#FDE68A', '#10B981'],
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
      setAnimatedXpPct(levelInfo.pct);
      return;
    }

    const xpTimer = window.setTimeout(() => {
      setAnimatedXpPct(levelInfo.pct);
    }, 180);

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
    return () => {
      window.clearTimeout(xpTimer);
      cancelAnimationFrame(raf);
    };
  }, [revealing, result.purity, result.deviation, result.passed, prefersReduced, levelInfo.pct, lastXpEvent?.leveledUp]);

  // Render ONLY the 2 purpose-built share cards (X 16:9 License + Instagram Story 9:16!)
  useEffect(() => {
    let cancelled = false;
    const created: RenderedCardAsset[] = [];

    setRendering(true);
    Promise.all([
      renderLicenseCardAsset(result, allMastered, equippedCard, levelInfo.level, challenge),
      renderStoryCardAsset(result, equippedCard, levelInfo.level, challenge),
    ])
      .then(([lic, story]) => {
        if (cancelled) {
          URL.revokeObjectURL(lic.objectUrl);
          URL.revokeObjectURL(story.objectUrl);
          return;
        }
        created.push(lic, story);
        setLicenseAsset(lic);
        setStoryAsset(story);
        setRendering(false);
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      created.forEach((a) => URL.revokeObjectURL(a.objectUrl));
    };
  }, [result, allMastered, equippedCard, levelInfo.level, challenge]);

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

  const activeAsset = cardTab === 'x' ? licenseAsset : storyAsset;
  const currentXText = useMemo(
    () => buildShareText(result, challenge, copyStyle, levelInfo.level),
    [result, challenge, copyStyle, levelInfo.level]
  );
  const currentStoryCaption = useMemo(
    () => buildStoryCaption(result, levelInfo.level),
    [result, levelInfo.level]
  );

  const canNativeFileShare =
    typeof navigator !== 'undefined' &&
    Boolean(activeAsset && navigator.canShare?.({ files: [activeAsset.file] }));

  const handleDownload = (tab: CardTab = cardTab) => {
    playTap();
    const asset = tab === 'x' ? licenseAsset : storyAsset;
    if (!asset) return;
    const a = document.createElement('a');
    a.href = asset.objectUrl;
    a.download = asset.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onToast(
      tab === 'x'
        ? '𝕏ポスト用免許証（PNG）を保存しました！'
        : 'ストーリー用9:16画像（PNG）を保存しました！'
    );
  };

  const handleNativeShareImage = async () => {
    playTap();
    if (!activeAsset) return;
    try {
      await navigator.share({
        title: 'Z世代検定 2026',
        text: cardTab === 'x' ? currentXText : currentStoryCaption,
        url: buildChallengeUrl(result),
        files: [activeAsset.file],
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload(cardTab);
      }
    }
  };

  const handleShareX = () => {
    playTap();
    const url = buildChallengeUrl(result);
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(currentXText)}&url=${encodeURIComponent(url)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareLine = () => {
    playTap();
    const url = buildChallengeUrl(result);
    window.open(
      `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(currentXText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCopyChallengeUrl = async () => {
    playTap();
    const ok = await copyTextSafely(buildChallengeUrl(result));
    onToast(ok ? '挑戦状URLをコピーしました！' : 'コピーできませんでした');
  };

  const handleCopyShareText = async () => {
    playTap();
    const url = buildChallengeUrl(result);
    const body = cardTab === 'x' ? `${currentXText}\n${url}` : `${currentStoryCaption}\n${url}`;
    const ok = await copyTextSafely(body);
    onToast(
      ok
        ? cardTab === 'x'
          ? '𝕏用シェア文面＋URLをコピーしました！'
          : 'ストーリー用文面＋URLをコピーしました！'
        : 'コピーできませんでした'
    );
  };

  if (revealing) {
    return (
      <section className="neo-card pop-in" style={{ textAlign: 'center', padding: '52px 20px' }}>
        <Sparkle size={42} color="#D61F6E" style={{ marginBottom: 10 }} aria-hidden="true" />
        <h1 className="display-font" style={{ margin: '0 0 8px', fontSize: 22 }}>
          結果カードを発行中…
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
          16タイプ診断＆Z世代認定免許証を作成しています
        </p>
      </section>
    );
  }

  const vsDiff = challenge ? result.purity - challenge.purity : 0;

  return (
    <div className="pop-in result-layout">
      {/* AREA 1: HERO (Score + Archetype + Animated XP Level-Up!) */}
      <div className="result-area-hero" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {challenge && (
          <section className="challenge-banner" aria-label="挑戦状バトル結果">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FFE600', fontWeight: 900, fontSize: 15 }}>
                  <Trophy size={17} aria-hidden="true" />
                  <span>
                    {vsDiff > 0
                      ? `${challenge.name}さんに +${vsDiff}% 差で勝利！`
                      : vsDiff === 0
                        ? `${challenge.name}さんと完全ドロー！`
                        : `${challenge.name}さんに ${Math.abs(vsDiff)}% 差で敗北…`}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 3 }}>
                  あなた：{result.purity}% vs {challenge.name}：{challenge.purity}%
                </div>
              </div>
              {result.mode !== challenge.mode && (
                <button
                  type="button"
                  className="neo-btn neo-btn-yellow neo-btn-sm"
                  style={{ width: 'auto' }}
                  onClick={() => onTrySameChallengeMode(challenge.mode)}
                >
                  {MODE_LABELS[challenge.mode]}で勝負する
                </button>
              )}
            </div>
          </section>
        )}

        <section className="neo-card" style={{ textAlign: 'center', padding: '22px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 7, flexWrap: 'wrap', marginBottom: 10 }}>
            <span
              className="sticker-tag"
              style={{
                background:
                  result.mode === 'survival'
                    ? result.isNewSurvivalBest
                      ? '#D61F6E'
                      : '#121A18'
                    : result.passed
                      ? '#047857'
                      : '#121A18',
                color:
                  result.mode === 'survival'
                    ? result.isNewSurvivalBest
                      ? '#FFFFFF'
                      : '#4ADEAA'
                    : result.passed
                      ? '#FFFFFF'
                      : '#FDE68A',
              }}
            >
              {result.mode === 'survival'
                ? result.isNewSurvivalBest
                  ? '🏆 自己ベスト更新！'
                  : `🔥 サバイバル ${result.survivalStreak ?? result.scoreCount}問突破`
                : result.passed
                  ? '検定 合格'
                  : '検定 不合格'}
            </span>
            <span
              className="sticker-tag mono-font"
              style={{ background: result.archetype.primaryColor, color: '#FFFFFF' }}
            >
              TYPE: {result.archetype.code}
            </span>
            <span
              className="sticker-tag"
              style={{ background: result.gradeColor, color: result.gradeTextColor }}
            >
              {result.grade}
            </span>
          </div>

          <h1 className="display-font" style={{ margin: '0 0 6px', fontSize: 'clamp(1.65rem, 6.2vw, 2.25rem)', lineHeight: 1.2 }}>
            {result.archetype.name}
          </h1>
          <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--pink-text)', marginBottom: 6 }}>
            {result.archetype.tagline}
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 14 }}>
            {result.viralHook}
          </div>

          {result.mode === 'survival' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div style={{ background: '#121A18', color: '#FFFFFF', borderRadius: 14, padding: '11px 6px', border: '2px solid #121A18' }}>
                <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.85 }}>突破問題数</div>
                <div className="mono-font" style={{ fontSize: 'clamp(1.45rem, 5vw, 1.9rem)', fontWeight: 900, color: '#4ADEAA', lineHeight: 1.15 }}>
                  {result.survivalStreak ?? result.scoreCount}問
                </div>
              </div>
              <div style={{ background: '#FDE68A', color: '#121A18', borderRadius: 14, padding: '11px 6px', border: '2px solid #121A18' }}>
                <div style={{ fontSize: 11, fontWeight: 800 }}>最大連続正解</div>
                <div className="mono-font" style={{ fontSize: 'clamp(1.45rem, 5vw, 1.9rem)', fontWeight: 900, lineHeight: 1.15 }}>
                  {result.maxCombo ?? result.scoreCount}連
                </div>
              </div>
              <div style={{ background: '#E0F7FA', color: '#121A18', borderRadius: 14, padding: '11px 6px', border: '2px solid #121A18' }}>
                <div style={{ fontSize: 11, fontWeight: 800 }}>自己ベスト</div>
                <div className="mono-font" style={{ fontSize: 'clamp(1.45rem, 5vw, 1.9rem)', fontWeight: 900, color: '#BE185D', lineHeight: 1.15 }}>
                  {result.survivalBest ?? collection.bestSurvivalStreak}問
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div style={{ background: '#121A18', color: '#FFFFFF', borderRadius: 14, padding: '11px 6px', border: '2px solid #121A18' }}>
                <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.85 }}>Z世代純度</div>
                <div className="mono-font" style={{ fontSize: 'clamp(1.5rem, 5vw, 1.95rem)', fontWeight: 900, color: '#4ADEAA', lineHeight: 1.15 }}>
                  {dispPurity}%
                </div>
              </div>
              <div style={{ background: '#FDE68A', color: '#121A18', borderRadius: 14, padding: '11px 6px', border: '2px solid #121A18' }}>
                <div style={{ fontSize: 11, fontWeight: 800 }}>Z世代偏差値</div>
                <div className="mono-font" style={{ fontSize: 'clamp(1.5rem, 5vw, 1.95rem)', fontWeight: 900, lineHeight: 1.15 }}>
                  {dispDev}
                </div>
              </div>
              <div style={{ background: '#E0F7FA', color: '#121A18', borderRadius: 14, padding: '11px 6px', border: '2px solid #121A18' }}>
                <div style={{ fontSize: 11, fontWeight: 800 }}>トレンド体感</div>
                <div style={{ fontSize: 'clamp(0.95rem, 3.2vw, 1.15rem)', fontWeight: 900, lineHeight: 1.35, marginTop: 4 }}>
                  {result.trendEraLabel}
                </div>
              </div>
            </div>
          )}

          {/* GAME-GRADE XP & LEVEL-UP PROGRESSION PANEL */}
          <div className={`xp-card ${lastXpEvent?.leveledUp ? 'xp-card-levelup' : ''}`}>
            {lastXpEvent?.leveledUp && (
              <div className="levelup-pill pop-in">
                <Lightning size={15} weight="fill" aria-hidden="true" />
                <span>
                  LEVEL UP! Lv.{lastXpEvent.prevLevel} → Lv.{lastXpEvent.nextLevel}（+{lastXpEvent.levelUpBonusPts} Z-PT！）
                </span>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span className="mono-font level-badge">Lv.{levelInfo.level}</span>
                <span style={{ fontWeight: 900, fontSize: 13.5 }}>{levelInfo.title}</span>
              </div>
              <div className="mono-font" style={{ fontSize: 12, fontWeight: 900, color: 'var(--green-text)' }}>
                {lastXpEvent ? `+${lastXpEvent.gainedXp} XP 獲得！` : `累計 ${levelInfo.totalXp} XP`}
              </div>
            </div>

            <div className="bar-track" style={{ height: 11 }}>
              <div
                className="bar-fill xp-bar-fill"
                style={{ width: `${animatedXpPct}%`, background: 'linear-gradient(90deg, #4ADEAA 0%, #10B981 100%)' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 6, fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
              <span>
                {levelInfo.remainingXp > 0
                  ? `あと ${levelInfo.remainingXp} XP で Lv.${levelInfo.level + 1}！`
                  : 'MAX LEVEL 到達！'}
              </span>
              {levelInfo.nextMilestone && (
                <span>
                  Lv.{levelInfo.nextMilestone.level}で「{levelInfo.nextMilestone.title}」解放
                </span>
              )}
            </div>
          </div>

          {(rewardPts > 0 || unlockedCardsCount > 0 || result.speedBonusPct > 0) && (
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {result.speedBonusPct > 0 && (
                <span className="soft-panel" style={{ padding: '4px 10px', fontSize: 11.5, fontWeight: 900, color: 'var(--pink-text)' }}>
                  早押し +{result.speedBonusPct}%
                </span>
              )}
              {rewardPts > 0 && (
                <span className="soft-panel" style={{ padding: '4px 10px', fontSize: 11.5, fontWeight: 900, color: 'var(--green-text)' }}>
                  報酬 +{rewardPts} Z-PT
                </span>
              )}
              {unlockedCardsCount > 0 && (
                <span className="soft-panel" style={{ padding: '4px 10px', fontSize: 11.5, fontWeight: 900 }}>
                  図鑑 NEW ×{unlockedCardsCount}
                </span>
              )}
            </div>
          )}
        </section>
      </div>

      {/* AREA 2: STREAMLINED 2-FORMAT VIRAL SHARE STUDIO (Zero Decision Paralysis!) */}
      <section className="neo-card result-area-studio" style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 900 }}>
            結果をシェアする（2種類から選択）
          </h2>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
            タップで拡大・QR入り
          </span>
        </div>

        {/* ONLY 2 PURPOSE-DRIVEN TABS: X (License 16:9) vs Story (9:16) */}
        <div
          role="tablist"
          aria-label="シェア画像タイプ"
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'x'}
            className={`tab-btn ${cardTab === 'x' ? 'active' : ''}`}
            style={{ fontSize: 13, padding: '10px 8px' }}
            onClick={() => {
              playTap();
              setCardTab('x');
            }}
          >
            <IdentificationCard size={17} aria-hidden="true" />
            <span>𝕏 ポスト用（免許証）</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'story'}
            className={`tab-btn ${cardTab === 'story' ? 'active' : ''}`}
            style={{ fontSize: 13, padding: '10px 8px' }}
            onClick={() => {
              playTap();
              setCardTab('story');
            }}
          >
            <DeviceMobile size={17} aria-hidden="true" />
            <span>ストーリー用（9:16）</span>
          </button>
        </div>

        {/* Big Tap-to-Zoom Card Preview */}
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
              maxWidth: cardTab === 'x' ? 600 : 285,
              aspectRatio: cardTab === 'x' ? '1200 / 675' : '1080 / 1920',
              background: 'var(--surface-soft)',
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
                alt={`${result.nickname}の${cardTab === 'x' ? 'Z世代認定免許証' : 'ストーリー用9:16カード'}`}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-muted)' }}>
                <Sparkle size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} aria-hidden="true" />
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
                background: 'rgba(18,26,24,0.86)',
                color: '#FFFFFF',
                borderRadius: 999,
                padding: '4px 10px',
                fontSize: 11.5,
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <ArrowsOutSimple size={13} aria-hidden="true" /> 拡大
            </span>
          )}
        </button>

        {/* SHARE COPY PRESET SELECTOR (X 4 patterns / Story caption) */}
        {cardTab === 'x' ? (
          <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 900 }}>見た人が試したくなる投稿文を選ぶ</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>4パターン切替</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
              {SHARE_COPY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={copyStyle === preset.id}
                  className={`copy-preset-chip ${copyStyle === preset.id ? 'active' : ''}`}
                  onClick={() => {
                    playTap();
                    setCopyStyle(preset.id);
                  }}
                >
                  <span aria-hidden="true">{preset.emoji}</span>
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>

            <pre className="share-preview-box">{currentXText}</pre>

            {/* Primary X Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button type="button" className="neo-btn" onClick={handleShareX}>
                <ShareNetwork size={19} aria-hidden="true" />
                <span>𝕏 でこの文面をポストする</span>
                <ArrowSquareOut size={15} aria-hidden="true" />
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: canNativeFileShare ? '1fr 1fr' : '1fr', gap: 8 }}>
                <button type="button" className="neo-btn neo-btn-dark neo-btn-sm" onClick={() => handleDownload('x')}>
                  <DownloadSimple size={17} aria-hidden="true" />
                  <span>免許証画像を保存（PNG）</span>
                </button>
                {canNativeFileShare && (
                  <button type="button" className="neo-btn neo-btn-yellow neo-btn-sm" onClick={handleNativeShareImage}>
                    <ShareNetwork size={16} aria-hidden="true" />
                    <span>画像ごとアプリへ送る</span>
                  </button>
                )}
              </div>
            </div>

            {/* Compact Utility Share Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, paddingTop: 2 }}>
              <button type="button" className="share-circle-btn" onClick={handleShareLine}>
                <span className="share-circle-dot" style={{ background: '#06C755', color: '#FFFFFF' }}>
                  <ChatCircleDots size={16} aria-hidden="true" />
                </span>
                <span>LINE</span>
              </button>
              <button type="button" className="share-circle-btn" onClick={handleCopyChallengeUrl}>
                <span className="share-circle-dot" style={{ background: '#FDE68A', color: '#121A18' }}>
                  <Sword size={16} aria-hidden="true" />
                </span>
                <span>挑戦状URL</span>
              </button>
              <button type="button" className="share-circle-btn" onClick={handleCopyShareText}>
                <span className="share-circle-dot" style={{ background: 'var(--card-bg)', color: 'var(--ink)' }}>
                  <Copy size={16} aria-hidden="true" />
                </span>
                <span>文面コピー</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ fontSize: 12.5, fontWeight: 900 }}>
              📱 Instagram ストーリーズにそのまま貼れる9:16サイズ！
            </div>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
              下部の枠に友達の <strong>@メンション</strong> とリンクスタンプを乗せると、友達にも挑戦の輪が広がります！
            </p>
            <pre className="share-preview-box">{currentStoryCaption}</pre>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {canNativeFileShare ? (
                <button type="button" className="neo-btn" onClick={handleNativeShareImage}>
                  <ShareNetwork size={19} aria-hidden="true" />
                  <span>9:16画像をストーリーへシェア</span>
                </button>
              ) : (
                <button type="button" className="neo-btn" onClick={() => handleDownload('story')}>
                  <DownloadSimple size={19} aria-hidden="true" />
                  <span>ストーリー用9:16画像を保存（PNG）</span>
                </button>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={handleCopyShareText}>
                  <Copy size={16} aria-hidden="true" />
                  <span>文面＋URLコピー</span>
                </button>
                <button type="button" className="neo-btn neo-btn-yellow neo-btn-sm" onClick={() => handleDownload('story')}>
                  <DownloadSimple size={16} aria-hidden="true" />
                  <span>PNGを保存</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Compact Collapsible Customization Drawer */}
        <details className="log-details soft-panel" style={{ padding: '10px 12px' }}>
          <summary style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 900, fontSize: 13 }}>
            <span>名前変更・ガチャ推しトレカ装着（{ownedCards.length}/{TREND_CARDS.length}）</span>
            <CaretDown size={16} aria-hidden="true" />
          </summary>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            <div style={{ display: 'flex', gap: 7 }}>
              <input
                id="result-name-input"
                type="text"
                className="neo-input"
                maxLength={14}
                placeholder="カードに載せる名前（任意）"
                value={editName}
                onChange={(e) => handleNameInput(e.target.value)}
                aria-label="カードに表示するニックネーム"
              />
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ width: 'auto', padding: '8px 11px', flexShrink: 0 }}
                onClick={handleRandomName}
                aria-label="ランダムなニックネームを入れる"
              >
                <DiceFive size={18} aria-hidden="true" />
              </button>
            </div>

            {ownedCards.length > 0 ? (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onEquipCard(null);
                  }}
                  style={{
                    borderRadius: 999,
                    border: '2px solid #121A18',
                    padding: '4px 10px',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                    background: !equippedCard ? '#121A18' : '#FFFFFF',
                    color: !equippedCard ? '#4ADEAA' : '#121A18',
                  }}
                >
                  装着なし
                </button>
                {ownedCards.slice(0, 10).map((c) => {
                  const active = equippedCard?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        playTap();
                        onEquipCard(c.id);
                      }}
                      style={{
                        borderRadius: 999,
                        border: '2px solid #141414',
                        padding: '4px 10px',
                        fontSize: 11.5,
                        fontWeight: 900,
                        cursor: 'pointer',
                        background: active ? RARITY_META[c.rarity].frameBg : '#FFFFFF',
                        color: '#141414',
                      }}
                    >
                      {c.emoji} [{c.rarity}] {c.item.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                <Star size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} aria-hidden="true" />
                ガチャで引いたトレカを装着すると、免許証や9:16カードが虹ホロ／金枠に進化します！
              </div>
            )}
          </div>
        </details>
      </section>

      {/* AREA 3: DETAILS, LOGS & NEXT-STEP NAVIGATION */}
      <div className="result-area-details" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <section className="neo-card">
          <h2 style={{ margin: '0 0 8px', fontSize: 15.5, fontWeight: 900 }}>詳しいタイプ解説</h2>
          <p className="body-copy" style={{ margin: '0 0 10px', fontSize: 14 }}>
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
            <CaretDown size={18} aria-hidden="true" />
          </summary>
          <div style={{ marginTop: 10 }}>
            <RadarChart scores={result.axisScores} />
          </div>
        </details>

        <details className="neo-card log-details" style={{ padding: '14px 16px' }}>
          <summary style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 900, fontSize: 15 }}>
            <span>今回の診断ログを見る（{result.scoreCount}/{result.totalCount}）</span>
            <CaretDown size={18} aria-hidden="true" />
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
                          <ArrowSquareOut size={14} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </details>

        {/* Next-Step Motivation Row: Navigates to Home pre-selected to Survival/Hard so user starts calmly! */}
        {result.mode !== 'survival' && (
          <button
            type="button"
            className="neo-btn neo-btn-pink"
            onClick={onTrySurvival}
          >
            <Fire size={20} aria-hidden="true" />
            <span>
              エンドレスサバイバルを見に行く（ライフ3・全120問
              {collection.bestSurvivalStreak > 0 ? `／BEST ${collection.bestSurvivalStreak}問` : ''}）
            </span>
          </button>
        )}

        <div className="home-mini-links">
          <button type="button" className="home-sub-btn" onClick={onOpenGacha}>
            <span className="home-sub-icon" aria-hidden="true">
              <Gift size={16} color="#D97706" />
            </span>
            <div>
              <div className="home-sub-title">トレカガチャ</div>
              <div className="home-sub-desc">新カードで +25XP＆装着</div>
            </div>
          </button>

          {result.mode !== 'hard' ? (
            <button type="button" className="home-sub-btn" onClick={onTryHard}>
              <span className="home-sub-icon" aria-hidden="true">
                <Skull size={16} color="#7C3AED" />
              </span>
              <div>
                <div className="home-sub-title">裏・激ムズ検定</div>
                <div className="home-sub-desc">モードを選んで挑戦</div>
              </div>
            </button>
          ) : (
            <button type="button" className="home-sub-btn" onClick={onOpenDictionary}>
              <span className="home-sub-icon" aria-hidden="true">
                <BookOpen size={16} />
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
            <ArrowsClockwise size={16} aria-hidden="true" />
            <span>
              {result.mode === 'survival'
                ? 'もう1回サバイバル！'
                : remainingUnseenCount > 0
                  ? `新問題であと${remainingUnseenCount}問！`
                  : '別問題でもう1回'}
            </span>
          </button>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onRetryHome}>
            <ArrowCounterClockwise size={16} aria-hidden="true" />
            <span>トップへ戻る</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Zoom Modal */}
      <Modal
        open={zoomOpen && Boolean(activeAsset)}
        onClose={() => setZoomOpen(false)}
        ariaLabel="シェアカード拡大プレビュー"
        maxWidth={680}
      >
        {activeAsset && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 900, fontSize: 15 }}>
                {cardTab === 'x' ? '𝕏ポスト用（Z世代認定免許証）' : 'ストーリー用（9:16 縦型カード）'}
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 34, padding: '4px 9px' }}
                onClick={() => setZoomOpen(false)}
                aria-label="閉じる"
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ maxHeight: '70vh', overflow: 'auto', display: 'flex', justifyContent: 'center' }}>
              <img
                src={activeAsset.objectUrl}
                alt="拡大プレビュー"
                style={{ maxWidth: '100%', maxHeight: '68vh', objectFit: 'contain', borderRadius: 10 }}
              />
            </div>
            <button type="button" className="neo-btn" onClick={() => handleDownload(cardTab)}>
              <DownloadSimple size={19} aria-hidden="true" />
              <span>この高画質PNG画像を保存する</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
