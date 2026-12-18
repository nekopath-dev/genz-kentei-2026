import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowsOutSimple,
  ArrowSquareOut,
  BookOpen,
  Camera,
  ChartBar,
  ChatCircleDots,
  ClockCounterClockwise,
  Copy,
  DeviceMobile,
  DiceFive,
  DownloadSimple,
  Fire,
  Gift,
  IdentificationCard,
  ShareNetwork,
  Skull,
  Sparkle,
  Star,
  Sword,
  Trash,
  Trophy,
  X,
} from '@phosphor-icons/react';
import { AXES } from '../data/rankings';
import {
  buildChallengeUrl,
  buildShareText,
  buildStoryCaption,
  ChallengeData,
  DiagnosisResult,
  MODE_LABELS,
  RANDOM_NICKNAMES,
} from '../utils/scoring';
import { RARITY_META, TREND_CARDS, TrendCard } from '../data/cards';
import { CollectionState, hasSeenRevealOnce, markRevealSeen } from '../utils/storage';
import {
  LICENSE_STICKER_PCT,
  renderLicenseCardAsset,
  renderStoryCardAsset,
  RenderedCardAsset,
  STORY_STICKER_PCT,
} from '../utils/shareCard';
import { copyTextSafely } from '../utils/clipboard';
import { playCorrect, playFanfare, playRetroReveal, playTap } from '../utils/sound';
import { RadarChart } from './RadarChart';

interface ResultViewProps {
  result: DiagnosisResult;
  allMastered: boolean;
  collection: CollectionState;
  rewardPts: number;
  unlockedCardsCount: number;
  challenge: ChallengeData | null;
  onDismissChallenge: () => void;
  customAvatarUrl: string | null;
  historyCount: number;
  discoveredTypeCount: number;
  isNewType: boolean;
  onNicknameChange: (nextName: string) => void;
  onCustomAvatarChange: (nextDataUrl: string | null) => void;
  onEquipCard: (cardId: string | null) => void;
  onReplaySameMode: () => void;
  onRetryHome: () => void;
  onTrySurvival: () => void;
  onTryHard: () => void;
  onTrySameChallengeMode: (mode: ChallengeData['mode']) => void;
  onOpenGacha: () => void;
  onOpenDictionary: () => void;
  onOpenTypeDex: () => void;
  onOpenHistory: () => void;
  onToast: (msg: string) => void;
}

type CardTab = 'x' | 'story';

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode failed'));
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas unavailable'));
          return;
        }
        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - minSide) / 2;
        const sy = (img.naturalHeight - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  allMastered,
  collection,
  rewardPts,
  unlockedCardsCount,
  challenge,
  onDismissChallenge,
  customAvatarUrl,
  historyCount,
  discoveredTypeCount,
  isNewType,
  onNicknameChange,
  onCustomAvatarChange,
  onEquipCard,
  onReplaySameMode,
  onRetryHome,
  onTrySurvival,
  onTryHard,
  onTrySameChallengeMode,
  onOpenGacha,
  onOpenDictionary,
  onOpenTypeDex,
  onOpenHistory,
  onToast,
}) => {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Quick 0.62s reveal ONLY on the very first result; instant thereafter!
  const [revealing, setRevealing] = useState(() => !prefersReduced && !hasSeenRevealOnce());
  const [cardTab, setCardTab] = useState<CardTab>('x');
  const [licenseAsset, setLicenseAsset] = useState<RenderedCardAsset | null>(null);
  const [storyAsset, setStoryAsset] = useState<RenderedCardAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [editName, setEditName] = useState(result.nickname === '名無しのZ民' ? '' : result.nickname);
  const [expandedLogIdx, setExpandedLogIdx] = useState<number | null>(null);
  const [equipAnim, setEquipAnim] = useState<{ key: number; label: string; isFullFrame: boolean } | null>(null);

  const [dispPurity, setDispPurity] = useState(prefersReduced ? result.purity : 0);

  const celebratedRef = useRef(false);
  const nameDebounceRef = useRef<number | null>(null);
  const equipAnimTimerRef = useRef<number | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEditName(result.nickname === '名無しのZ民' ? '' : result.nickname);
  }, [result.nickname]);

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
                particleCount: result.purity >= 90 ? 95 : 65,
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
      return;
    }

    const start = performance.now();
    const duration = 560;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDispPurity(Math.round(result.purity * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [revealing, result.purity, result.passed, prefersReduced]);

  // Render ONLY the 2 purpose-built share cards (X 16:9 License + Instagram Story 9:16!)
  useEffect(() => {
    let cancelled = false;
    const created: RenderedCardAsset[] = [];

    setRendering(true);
    Promise.all([
      renderLicenseCardAsset(result, allMastered, equippedCard, challenge, customAvatarUrl),
      renderStoryCardAsset(result, equippedCard, challenge, customAvatarUrl),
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
  }, [result, allMastered, equippedCard, challenge, customAvatarUrl]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file);
      playCorrect();
      onCustomAvatarChange(dataUrl);
      onToast('免許証のアイコン画像を変更しました！');
    } catch {
      onToast('画像を読み込めませんでした。別の画像をお試しください');
    }
  };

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

  const handleSelectEquip = (card: TrendCard | null) => {
    if (card) {
      playCorrect();
      onEquipCard(card.id);
      const meta = RARITY_META[card.rarity];
      const isFullFrame = card.rarity === 'LR' || card.rarity === 'UR';
      if (equipAnimTimerRef.current) window.clearTimeout(equipAnimTimerRef.current);
      setEquipAnim({
        key: Date.now(),
        label: `✨ ここに装着！${meta.equipEffectShort}`,
        isFullFrame,
      });
      equipAnimTimerRef.current = window.setTimeout(() => setEquipAnim(null), 1800);
      previewWrapRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'nearest' });
    } else {
      playTap();
      onEquipCard(null);
      setEquipAnim(null);
      onToast('カード装飾を外しました');
    }
  };

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen]);

  useEffect(() => {
    return () => {
      if (equipAnimTimerRef.current) window.clearTimeout(equipAnimTimerRef.current);
    };
  }, []);

  const activeAsset = cardTab === 'x' ? licenseAsset : storyAsset;
  const currentXText = useMemo(
    () => buildShareText(result, challenge),
    [result, challenge]
  );
  const currentStoryCaption = useMemo(
    () => buildStoryCaption(result),
    [result]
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
          24タイプ診断＆Z世代認定免許証を作成しています
        </p>
      </section>
    );
  }

  const sameModeChallenge = challenge && challenge.mode === result.mode ? challenge : null;
  const vsDiff = sameModeChallenge
    ? result.mode === 'survival' && typeof sameModeChallenge.survivalStreak === 'number'
      ? (result.survivalStreak ?? result.scoreCount) - sameModeChallenge.survivalStreak
      : result.purity - sameModeChallenge.purity
    : 0;

  return (
    <div className="pop-in result-layout">
      {/* AREA 1: HERO (Score + Archetype — clean 2-axis purity & type focus, Lv removed!) */}
      <div className="result-area-hero" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {challenge && (
          <section className="challenge-banner" aria-label="挑戦状バトル結果">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                {sameModeChallenge ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FFE600', fontWeight: 900, fontSize: 15 }}>
                      <Trophy size={17} aria-hidden="true" />
                      <span>
                        {result.mode === 'survival' && typeof sameModeChallenge.survivalStreak === 'number'
                          ? vsDiff > 0
                            ? `${sameModeChallenge.name}さんに +${vsDiff}問差で勝利！`
                            : vsDiff === 0
                              ? `${sameModeChallenge.name}さんと同点ドロー！`
                              : `${sameModeChallenge.name}さんに ${Math.abs(vsDiff)}問届かず…`
                          : vsDiff > 0
                            ? `${sameModeChallenge.name}さんに +${vsDiff}% 差で勝利！`
                            : vsDiff === 0
                              ? `${sameModeChallenge.name}さんと完全ドロー！`
                              : `${sameModeChallenge.name}さんに ${Math.abs(vsDiff)}% 差で敗北…`}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 3 }}>
                      {result.mode === 'survival' && typeof sameModeChallenge.survivalStreak === 'number'
                        ? `あなた：${result.survivalStreak ?? result.scoreCount}問 vs ${sameModeChallenge.name}：${sameModeChallenge.survivalStreak}問`
                        : `あなた：${result.purity}% vs ${sameModeChallenge.name}：${sameModeChallenge.purity}%`}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4ADEAA', fontWeight: 900, fontSize: 14 }}>
                      <Sword size={16} aria-hidden="true" />
                      <span>{challenge.name}さんの挑戦状は「{MODE_LABELS[challenge.mode]}」です</span>
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, marginTop: 3, opacity: 0.9 }}>
                      同じモードでプレイすると勝敗判定ができます
                    </div>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                {!sameModeChallenge && (
                  <button
                    type="button"
                    className="neo-btn neo-btn-yellow neo-btn-sm"
                    style={{ width: 'auto' }}
                    onClick={() => onTrySameChallengeMode(challenge.mode)}
                  >
                    {MODE_LABELS[challenge.mode]}で勝負する
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  style={{ minHeight: 34, padding: '4px 9px', background: 'rgba(255,255,255,0.12)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)' }}
                  onClick={onDismissChallenge}
                  aria-label="挑戦状バナーを閉じる"
                  title="挑戦状を解除"
                >
                  <X size={14} />
                </button>
              </div>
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
            {result.archetype.isLimited && result.archetype.limitedBadge && (
              <span
                className="sticker-tag"
                style={{ background: '#121A18', color: '#FDE68A', borderColor: '#F59E0B' }}
              >
                ✨ {result.archetype.limitedBadge}
              </span>
            )}
            {isNewType && (
              <span
                className="sticker-tag"
                style={{ background: '#FF3B8D', color: '#FFFFFF' }}
              >
                NEW! タイプ図鑑 ({discoveredTypeCount}/24)
              </span>
            )}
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
                <div style={{ fontSize: 11, fontWeight: 800 }}>正解数</div>
                <div className="mono-font" style={{ fontSize: 'clamp(1.45rem, 5vw, 1.9rem)', fontWeight: 900, lineHeight: 1.15 }}>
                  {result.scoreCount}/{result.totalCount}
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

          {result.mode !== 'survival' && result.mode !== 'news' && (
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 8 }}>
              ※純度は世代差が大きい問題ほど配点が高くなる重み付け計算です
            </div>
          )}

          {(rewardPts > 0 || unlockedCardsCount > 0 || (result.mode !== 'survival' && result.speedBonusPct > 0)) && (
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
              {result.mode !== 'survival' && result.speedBonusPct > 0 && (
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

      {/* AREA 2: AT-A-GLANCE ANALYSIS DASHBOARD (Always visible right below hero!) */}
      <div className="result-area-details" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <section className="neo-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ChartBar size={19} color="var(--pink-btn)" aria-hidden="true" />
              <span>あなたのトレンド分析データ</span>
            </h2>
            <span className="mono-font" style={{ fontSize: 12, fontWeight: 900, color: 'var(--green-text)' }}>
              {result.kaiwaiEmoji} {result.kaiwaiName}
            </span>
          </div>

          {/* Side-by-side Radar Chart + 5-Axis Score Bars (1 glance!) */}
          <div className="analysis-grid">
            <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px 6px' }}>
              <RadarChart scores={result.axisScores} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 9 }}>
              <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--ink-muted)' }}>
                5大界隈シンクロ度
              </div>
              {AXES.map((ax) => {
                const rawVal = result.axisScores[ax.key];
                const isMissing = rawVal === null || rawVal === undefined;
                const val = isMissing ? 0 : rawVal;
                return (
                  <div key={ax.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 900, marginBottom: 4 }}>
                      <span>{ax.emoji} {ax.label}</span>
                      <span
                        className={isMissing ? undefined : 'mono-font'}
                        style={{
                          fontSize: isMissing ? 11 : 12.5,
                          color: isMissing
                            ? 'var(--ink-muted)'
                            : val >= 70
                              ? 'var(--green-text)'
                              : val <= 35
                                ? 'var(--pink-text)'
                                : 'var(--ink)',
                        }}
                      >
                        {isMissing ? 'データ不足（未出題）' : `${val}%`}
                      </span>
                    </div>
                    <div className="bar-track" style={{ height: 9 }}>
                      {!isMissing && val > 0 && (
                        <div
                          className="bar-fill"
                          style={{
                            width: `${val}%`,
                            background: ax.color,
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Type Explanation + Compatibility + Condition */}
          <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ fontSize: 13.5, fontWeight: 900 }}>詳しいタイプ解説</div>
            <p className="body-copy" style={{ margin: 0, fontSize: 13.5 }}>
              {result.comment}
            </p>
            <div style={{ fontSize: 12.5, fontWeight: 800, paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.28)' }}>
              💘 相性◎：<strong>{result.bestMatch}</strong> ／ 😈 天敵：<strong>{result.frenemyMatch}</strong>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--pink-text)' }}>
              ▼ 免許の条件等：{result.licenseCondition}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.24)' }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>
                タイプ図鑑 発見済：<strong className="mono-font" style={{ color: 'var(--ink)' }}>{discoveredTypeCount} / 24</strong>（うち限定8種）
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 32, padding: '4px 10px', fontSize: 11.5 }}
                onClick={() => {
                  playTap();
                  onOpenTypeDex();
                }}
              >
                <Sparkle size={13} aria-hidden="true" />
                <span>全24タイプ図鑑を見る</span>
              </button>
            </div>
          </div>

          {/* At-a-glance ○× Quiz Log (tap any row to read explanation & source link!) */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: 900 }}>
                今回の回答一覧（{result.scoreCount}/{result.totalCount}問正解）
              </span>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink-muted)' }}>
                タップで解説＆元ネタリンク
              </span>
            </div>
            <div className="log-glance-grid">
              {result.receiptItems.map((item, i) => {
                const isOpen = expandedLogIdx === i;
                return (
                  <div
                    key={`${item.label}-${i}`}
                    className={`log-glance-item ${item.hit ? 'hit' : 'miss'} ${isOpen ? 'open' : ''}`}
                  >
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
                        fontSize: 12.5,
                        fontWeight: 900,
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </span>
                      <span
                        className="mono-font"
                        style={{
                          color: item.hit ? 'var(--green-text)' : 'var(--pink-text)',
                          fontSize: 11.5,
                          flexShrink: 0,
                        }}
                      >
                        {item.hit ? '○ 正解' : '✕ 不正解'}
                      </span>
                    </button>
                    {isOpen && (
                      <div style={{ marginTop: 7, paddingTop: 7, borderTop: '1px dashed rgba(128,128,128,0.28)', display: 'flex', flexDirection: 'column', gap: 7 }}>
                        {(item.userAnswerText || item.correctAnswerText) && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12, fontWeight: 800, background: 'var(--card-bg)', padding: '7px 9px', borderRadius: 9 }}>
                            {!item.hit && item.userAnswerText && (
                              <div style={{ color: 'var(--pink-text)' }}>あなたの回答：{item.userAnswerText}</div>
                            )}
                            {item.correctAnswerText && (
                              <div style={{ color: 'var(--green-text)' }}>正解：{item.correctAnswerText}</div>
                            )}
                          </div>
                        )}
                        {item.explanation && (
                          <p className="body-copy" style={{ margin: 0, fontSize: 12.5 }}>
                            {item.explanation}
                          </p>
                        )}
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
          </div>
        </section>
      </div>

      {/* AREA 3: VIRAL SHARE CARD & CUSTOMIZATION STUDIO (Cleanly placed at the bottom!) */}
      <section className="neo-card result-area-studio" style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 900 }}>
            結果をカードでシェア
          </h2>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
            タップで全画面拡大・QR入り
          </span>
        </div>

        {/* ALWAYS-VISIBLE NICKNAME & CUSTOM PHOTO BAR RIGHT ABOVE THE CARD! */}
        <div className={`name-spotlight ${!editName.trim() ? 'needs-name' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <label htmlFor="result-name-input" style={{ fontSize: 12.5, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <IdentificationCard size={16} color="var(--green-text)" aria-hidden="true" />
              <span>カードに載せる名前＆アイコン（すぐ反映）</span>
            </label>
            {!editName.trim() && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 900,
                  background: 'var(--pink-btn)',
                  color: '#FFFFFF',
                  padding: '2px 8px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                おすすめ
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 7 }}>
            <input
              id="result-name-input"
              type="text"
              className="neo-input"
              maxLength={14}
              placeholder="ニックネームを入力（例：みゆ、渋谷のドパガキ）"
              value={editName}
              onChange={(e) => handleNameInput(e.target.value)}
              aria-label="カードに表示するニックネーム"
            />
            <button
              type="button"
              className="neo-btn neo-btn-white neo-btn-sm"
              style={{ width: 'auto', padding: '8px 11px', flexShrink: 0 }}
              onClick={handleRandomName}
              title="おまかせニックネームを入れる"
              aria-label="ランダムなニックネームを入れる"
            >
              <DiceFive size={18} aria-hidden="true" />
              <span style={{ fontSize: 11.5 }}>おまかせ</span>
            </button>
          </div>

          {/* Local Custom Avatar Upload (Use X/Instagram icon or any camera roll photo — 100% browser-local!) */}
          <div className="avatar-upload-bar">
            <input
              ref={avatarFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileChange}
              style={{ display: 'none' }}
              aria-label="免許証のアイコン画像を選択"
            />
            <button
              type="button"
              className="neo-btn neo-btn-white neo-btn-sm"
              style={{ width: 'auto', flex: 1, minHeight: 38, padding: '6px 12px', fontSize: 12 }}
              onClick={() => {
                playTap();
                avatarFileInputRef.current?.click();
              }}
            >
              <Camera size={16} color="var(--pink-btn)" aria-hidden="true" />
              <span>
                {customAvatarUrl ? 'アイコン写真を変更する' : '自分のアイコン画像を使う（X・インスタ写真OK）'}
              </span>
            </button>
            {customAvatarUrl && (
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 38, padding: '6px 10px', fontSize: 11.5, flexShrink: 0 }}
                onClick={() => {
                  playTap();
                  onCustomAvatarChange(null);
                  onToast('デフォルトのIDアイコンに戻しました');
                }}
              >
                <Trash size={14} aria-hidden="true" />
                <span>戻す</span>
              </button>
            )}
          </div>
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

        {/* Big Tap-to-Zoom Card Preview WITH Live Equip Animation Overlay! */}
        <div ref={previewWrapRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              if (activeAsset && !rendering) {
                playTap();
                setZoomOpen(true);
              }
            }}
            aria-label="カードを全画面で大きく拡大表示する"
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
                maxWidth: cardTab === 'x' ? 620 : 290,
                aspectRatio: cardTab === 'x' ? '1200 / 675' : '1080 / 1920',
                background: 'var(--surface-soft)',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                position: 'relative',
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

              {/* LIVE EQUIP ANIMATION: Pixel-exact highlight synced with Canvas sticker coordinates! */}
              {equipAnim && (
                <div key={equipAnim.key} className="equip-anim-overlay" aria-live="polite">
                  <div className="equip-anim-sweep" />
                  {equipAnim.isFullFrame && (
                    <div
                      className="equip-spot-ring"
                      style={{ inset: '0px', borderRadius: 10 }}
                    />
                  )}
                  <div
                    className="equip-spot-ring"
                    style={
                      cardTab === 'x'
                        ? { ...LICENSE_STICKER_PCT, borderRadius: 8 }
                        : { ...STORY_STICKER_PCT, borderRadius: 8 }
                    }
                  />
                  <div
                    className="equip-callout-pill"
                    style={{ top: cardTab === 'x' ? '44%' : '20%' }}
                  >
                    {equipAnim.label}
                  </div>
                </div>
              )}
            </div>
            {activeAsset && !rendering && (
              <span
                style={{
                  position: 'absolute',
                  bottom: 16,
                  right: 16,
                  background: 'rgba(18,26,24,0.88)',
                  color: '#FFFFFF',
                  borderRadius: 999,
                  padding: '5px 11px',
                  fontSize: 11.5,
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <ArrowsOutSimple size={13} aria-hidden="true" /> 大きく拡大
              </span>
            )}
          </button>
        </div>

        {/* ALWAYS-VISIBLE CARD DECORATOR SHELF (Splatoon 3 / PokePoke style!) */}
        <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ fontSize: 12.5, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Star size={15} color="#D97706" aria-hidden="true" />
              <span>ガチャカードで免許証をデコる</span>
            </div>
            {equippedCard ? (
              <span
                className="mono-font"
                style={{
                  fontSize: 11,
                  fontWeight: 900,
                  background: '#121A18',
                  color: '#4ADEAA',
                  padding: '3px 9px',
                  borderRadius: 999,
                }}
              >
                装着中：{equippedCard.emoji} [{equippedCard.rarity}] {equippedCard.item.name}
              </span>
            ) : (
              <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                未装着（タップで枠＆写真に装着）
              </span>
            )}
          </div>

          {equippedCard && (
            <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--green-text)' }}>
              反映中の効果：{RARITY_META[equippedCard.rarity].equipEffectDesc}
            </div>
          )}

          {ownedCards.length > 0 ? (
            <div className="equip-shelf" role="listbox" aria-label="免許証に装着するトレカを選ぶ">
              <button
                type="button"
                role="option"
                aria-selected={!equippedCard}
                className={`equip-slot-card ${!equippedCard ? 'active' : ''}`}
                onClick={() => handleSelectEquip(null)}
              >
                <div className="equip-slot-inner">
                  <span style={{ fontSize: 22 }} aria-hidden="true">🪪</span>
                  <div style={{ fontSize: 11.5, fontWeight: 900 }}>シンプル</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-muted)' }}>装着なし</div>
                </div>
              </button>

              {ownedCards.map((c) => {
                const active = equippedCard?.id === c.id;
                const meta = RARITY_META[c.rarity];
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`equip-slot-card ${active ? 'active' : ''}`}
                    style={{ background: meta.frameBg }}
                    onClick={() => handleSelectEquip(c)}
                  >
                    <div className="equip-slot-inner">
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                        <span
                          className="mono-font"
                          style={{
                            background: meta.badgeBg,
                            color: meta.badgeText,
                            fontSize: 9.5,
                            fontWeight: 900,
                            padding: '1px 5px',
                            borderRadius: 4,
                          }}
                        >
                          {c.rarity}
                        </span>
                        {active && (
                          <span style={{ fontSize: 9.5, fontWeight: 900, color: 'var(--green-text)' }}>装着中</span>
                        )}
                      </div>
                      <span style={{ fontSize: 22 }} aria-hidden="true">{c.emoji}</span>
                      <div style={{ fontSize: 10.5, fontWeight: 900, lineHeight: 1.2, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.item.name}
                      </div>
                      <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--pink-text)' }}>
                        {c.rarity === 'LR' ? '🌈 虹ホロ枠' : c.rarity === 'UR' ? '✨ 金箔枠' : '🎴 ステッカー'}
                      </div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                className="equip-slot-card"
                style={{ borderStyle: 'dashed' }}
                onClick={onOpenGacha}
              >
                <div className="equip-slot-inner" style={{ borderStyle: 'dashed' }}>
                  <Gift size={22} color="var(--pink-btn)" aria-hidden="true" />
                  <div style={{ fontSize: 11, fontWeight: 900 }}>ガチャを引く</div>
                  <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                    所持 {ownedCards.length}/{TREND_CARDS.length}
                  </div>
                </div>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                無料ガチャでカードを引くと、免許証を<strong>虹ホロ枠・金箔枠・写真ステッカー</strong>でデコれます！
              </span>
              <button
                type="button"
                className="neo-btn neo-btn-yellow neo-btn-sm"
                style={{ width: 'auto' }}
                onClick={onOpenGacha}
              >
                <Gift size={15} aria-hidden="true" />
                <span>無料ガチャを引く</span>
              </button>
            </div>
          )}
        </div>

        {/* ZERO-FRICTION SINGLE-CLICK SHARE (NO Preset Selector!) */}
        {cardTab === 'x' ? (
          <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <pre className="share-preview-box">{currentXText}</pre>

            {/* Primary X Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button type="button" className="neo-btn" onClick={handleShareX}>
                <ShareNetwork size={19} aria-hidden="true" />
                <span>𝕏 で結果をポストする</span>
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
      </section>

      {/* AREA 4: NEXT-STEP NAVIGATION & REPLAY */}
      <div className="result-area-actions" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Direct Challenge CTAs — wording matches instant launch 100%! */}
        {result.mode !== 'survival' && (
          <button
            type="button"
            className="neo-btn neo-btn-pink"
            onClick={onTrySurvival}
          >
            <Fire size={20} aria-hidden="true" />
            <span>
              エンドレスサバイバルに挑戦！（ライフ3・全200問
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
              <div className="home-sub-title">トレカガチャへ</div>
              <div className="home-sub-desc">免許証をデコるトレカを引く</div>
            </div>
          </button>

          {result.mode !== 'hard' ? (
            <button type="button" className="home-sub-btn" onClick={onTryHard}>
              <span className="home-sub-icon" aria-hidden="true">
                <Skull size={16} color="#7C3AED" />
              </span>
              <div>
                <div className="home-sub-title">裏・激ムズに挑戦！</div>
                <div className="home-sub-desc">上級10問をすぐスタート</div>
              </div>
            </button>
          ) : (
            <button type="button" className="home-sub-btn" onClick={onOpenDictionary}>
              <span className="home-sub-icon" aria-hidden="true">
                <BookOpen size={16} />
              </span>
              <div>
                <div className="home-sub-title">2026トレンド図鑑</div>
                <div className="home-sub-desc">全データ＆解説を見る</div>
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
                : !result.passed
                  ? '別の10問でリベンジ'
                  : '別の10問でもう1回'}
            </span>
          </button>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onOpenHistory}>
            <ClockCounterClockwise size={16} aria-hidden="true" />
            <span>診断履歴 ({historyCount})</span>
          </button>
        </div>

        <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onRetryHome}>
          <ArrowCounterClockwise size={16} aria-hidden="true" />
          <span>トップへ戻る</span>
        </button>
      </div>

      {/* TRUE FULL-VIEWPORT LIGHTBOX ZOOM (Portaled to body — actually scales up huge!) */}
      {zoomOpen &&
        activeAsset &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="シェアカード拡大プレビュー"
            onClick={(e) => {
              if (e.target === e.currentTarget) setZoomOpen(false);
            }}
          >
            <div className="lightbox-stage">
              <img
                src={activeAsset.objectUrl}
                alt="拡大プレビュー"
                className="lightbox-img"
              />
              <div className="lightbox-bar">
                <button
                  type="button"
                  className="neo-btn neo-btn-sm"
                  style={{ width: 'auto', padding: '10px 22px' }}
                  onClick={() => handleDownload(cardTab)}
                >
                  <DownloadSimple size={18} aria-hidden="true" />
                  <span>高画質PNGを保存</span>
                </button>
                <button
                  type="button"
                  className="neo-btn neo-btn-white neo-btn-sm lightbox-close-btn"
                  style={{ width: 'auto', padding: '10px 18px' }}
                  onClick={() => setZoomOpen(false)}
                >
                  <X size={16} aria-hidden="true" />
                  <span>閉じる</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
