import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowsOutSimple,
  ArrowSquareOut,
  BookOpen,
  Camera,
  CaretDown,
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
  SlidersHorizontal,
  Sparkle,
  Star,
  Sword,
  Trash,
  Trophy,
  X,
} from '@phosphor-icons/react';
import { AXES } from '../data/rankings';
import { getDailyIssueNumber, getTimeUntilNextJstMidnight, getTodayDateKey } from '../data/questions';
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
import { ArchetypeAvatar } from './ArchetypeAvatar';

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
  const [dailyCountdown, setDailyCountdown] = useState(() => getTimeUntilNextJstMidnight());

  useEffect(() => {
    if (result.mode !== 'daily') return;
    const id = window.setInterval(() => setDailyCountdown(getTimeUntilNextJstMidnight()), 1000);
    return () => window.clearInterval(id);
  }, [result.mode]);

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
    const t = window.setTimeout(() => setRevealing(false), 580);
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
                particleCount: result.purity >= 90 ? 90 : 60,
                spread: 72,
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
    const duration = 520;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDispPurity(Math.round(result.purity * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [revealing, result.purity, result.passed, prefersReduced]);

  useEffect(() => {
    let cancelled = false;
    const created: RenderedCardAsset[] = [];

    setRendering(true);
    Promise.all([
      renderLicenseCardAsset(result, allMastered, equippedCard, challenge, customAvatarUrl, collection.equippedThemeId),
      renderStoryCardAsset(result, equippedCard, challenge, customAvatarUrl, collection.equippedThemeId),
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
  }, [result, allMastered, equippedCard, challenge, customAvatarUrl, collection.equippedThemeId]);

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
  const currentXText = useMemo(() => buildShareText(result, challenge), [result, challenge]);
  const currentStoryCaption = useMemo(() => buildStoryCaption(result), [result]);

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
    onToast(ok ? 'シェア文面＋URLをコピーしました！' : 'コピーできませんでした');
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
      {/* 1. COMPACT FIRST-SCREEN HERO (Character Illustration + Type Name + 2 Clean Metrics + Primary Share!) */}
      <div className="result-area-hero" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {challenge && (
          <section className="challenge-banner" aria-label="挑戦状バトル結果">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 190 }}>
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
                    {MODE_LABELS[challenge.mode]}で勝負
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

        {/* FOCUSED HERO CARD: Character + Type + 2 Metrics + Card Preview + Single Dominant Share CTA! */}
        <section className="neo-card" style={{ padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              className="sticker-tag mono-font"
              style={{ background: result.archetype.primaryColor, color: '#FFFFFF' }}
            >
              TYPE: {result.archetype.code}
            </span>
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
                      : '#15803D',
                color: '#FFFFFF',
              }}
            >
              {result.mode === 'survival'
                ? result.isNewSurvivalBest
                  ? '🏆 自己ベスト更新！'
                  : `🔥 ${result.survivalStreak ?? result.scoreCount}問突破`
                : result.passed
                  ? '🎉 認定クリア'
                  : '🌱 伸びしろ枠'}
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
              <span className="sticker-tag" style={{ background: '#FF3B8D', color: '#FFFFFF' }}>
                NEW! ({discoveredTypeCount}/24)
              </span>
            )}
          </div>

          {/* 24-Type Character Illustration + Type Title */}
          <div className="result-hero-char-row">
            <ArchetypeAvatar archetype={result.archetype} size={102} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <h1 className="display-font" style={{ margin: '0 0 5px', fontSize: 'clamp(1.45rem, 5.6vw, 2.05rem)', lineHeight: 1.2 }}>
                {result.archetype.name}
              </h1>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: 'var(--pink-text)', lineHeight: 1.45 }}>
                {result.archetype.tagline}
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)', marginTop: 4 }}>
                {result.viralHook}
              </div>
            </div>
          </div>

          {/* Clean 2-Axis Metrics ONLY (Purity + Score/Streak) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <div style={{ background: '#121A18', color: '#FFFFFF', borderRadius: 14, padding: '10px 8px', textAlign: 'center', border: '2px solid #121A18' }}>
              <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.85 }}>
                {result.mode === 'survival' ? '突破問題数' : result.mode === 'news' ? 'ニュース理解度' : 'Z世代純度'}
              </div>
              <div className="mono-font" style={{ fontSize: 'clamp(1.55rem, 5.5vw, 2rem)', fontWeight: 900, color: '#4ADEAA', lineHeight: 1.15 }}>
                {result.mode === 'survival' ? `${result.survivalStreak ?? result.scoreCount}問` : `${dispPurity}%`}
              </div>
            </div>
            <div style={{ background: '#FDE68A', color: '#121A18', borderRadius: 14, padding: '10px 8px', textAlign: 'center', border: '2px solid #121A18' }}>
              <div style={{ fontSize: 11, fontWeight: 800 }}>
                {result.mode === 'survival' ? `最大連続（BEST ${result.survivalBest ?? collection.bestSurvivalStreak}問）` : '正解数'}
              </div>
              <div className="mono-font" style={{ fontSize: 'clamp(1.5rem, 5.2vw, 1.95rem)', fontWeight: 900, lineHeight: 1.15 }}>
                {result.mode === 'survival' ? `${result.maxCombo ?? result.scoreCount}連` : `${result.scoreCount}/${result.totalCount}`}
              </div>
            </div>
          </div>

          {/* Wordle-Style Emoji Grid + JST 0:00 Countdown for Daily 10! */}
          {result.mode === 'daily' && (
            <div
              className="soft-panel"
              style={{ textAlign: 'center', padding: '10px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}
            >
              <div style={{ fontSize: 12, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                <span>今日の10問 No.{getDailyIssueNumber(result.dailyDateKey ?? getTodayDateKey())}</span>
                {result.isDailyPractice && (
                  <span style={{ background: '#475569', color: '#FFFFFF', padding: '1px 7px', borderRadius: 999, fontSize: 10.5 }}>
                    練習プレイ
                  </span>
                )}
              </div>
              <div style={{ fontSize: 20, letterSpacing: '0.12em', lineHeight: 1.4 }} aria-label="今日の10問 正誤グリッド">
                <div>{result.receiptItems.slice(0, 5).map((it) => (it.hit ? '🟩' : '⬛')).join('')}</div>
                <div>{result.receiptItems.slice(5, 10).map((it) => (it.hit ? '🟩' : '⬛')).join('')}</div>
              </div>
              <div className="mono-font" style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                次の問題まであと {dailyCountdown}（JST 0時更新）
              </div>
            </div>
          )}

          {(rewardPts > 0 || unlockedCardsCount > 0 || (result.mode !== 'survival' && result.mode !== 'news')) && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              {rewardPts > 0 && (
                <span className="soft-panel" style={{ padding: '3px 9px', fontSize: 11.5, fontWeight: 900, color: 'var(--green-text)' }}>
                  報酬 +{rewardPts} Z-PT
                </span>
              )}
              {unlockedCardsCount > 0 && (
                <span className="soft-panel" style={{ padding: '3px 9px', fontSize: 11.5, fontWeight: 900 }}>
                  トレカ NEW ×{unlockedCardsCount}
                </span>
              )}
              {result.mode !== 'survival' && result.mode !== 'news' && (
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  ※世代差が大きい問題ほど純度配点が高め
                </span>
              )}
            </div>
          )}

          {/* RIGHT HERE ON SCREEN 1: License / Story 9:16 Card Preview + SINGLE HERO SHARE BUTTON! */}
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}
            role="tablist"
            aria-label="シェア画像タイプ"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                playTap();
                const next = cardTab === 'x' ? 'story' : 'x';
                setCardTab(next);
                const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                btns[next === 'x' ? 0 : 1]?.focus();
              }
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={cardTab === 'x'}
              tabIndex={cardTab === 'x' ? 0 : -1}
              className={`tab-btn ${cardTab === 'x' ? 'active' : ''}`}
              style={{ fontSize: 12.5, padding: '8px 6px' }}
              onClick={() => {
                playTap();
                setCardTab('x');
              }}
            >
              <IdentificationCard size={16} aria-hidden="true" />
              <span>𝕏 免許証（16:9）</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={cardTab === 'story'}
              tabIndex={cardTab === 'story' ? 0 : -1}
              className={`tab-btn ${cardTab === 'story' ? 'active' : ''}`}
              style={{ fontSize: 12.5, padding: '8px 6px' }}
              onClick={() => {
                playTap();
                setCardTab('story');
              }}
            >
              <DeviceMobile size={16} aria-hidden="true" />
              <span>ストーリー（9:16）</span>
            </button>
          </div>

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
                borderRadius: 14,
                padding: 8,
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
                  maxWidth: cardTab === 'x' ? 580 : 250,
                  aspectRatio: cardTab === 'x' ? '1200 / 675' : '1080 / 1920',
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

                {equipAnim && (
                  <div key={equipAnim.key} className="equip-anim-overlay" aria-live="polite">
                    <div className="equip-anim-sweep" />
                    {equipAnim.isFullFrame && (
                      <div className="equip-spot-ring" style={{ inset: '0px', borderRadius: 10 }} />
                    )}
                    <div
                      className="equip-spot-ring"
                      style={
                        cardTab === 'x'
                          ? { ...LICENSE_STICKER_PCT, borderRadius: 8 }
                          : { ...STORY_STICKER_PCT, borderRadius: 8 }
                      }
                    />
                    <div className="equip-callout-pill" style={{ top: cardTab === 'x' ? '44%' : '36%' }}>
                      {equipAnim.label}
                    </div>
                  </div>
                )}
              </div>
              {activeAsset && !rendering && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: 14,
                    right: 14,
                    background: 'rgba(18,26,24,0.88)',
                    color: '#FFFFFF',
                    borderRadius: 999,
                    padding: '4px 10px',
                    fontSize: 11,
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <ArrowsOutSimple size={12} aria-hidden="true" /> 拡大
                </span>
              )}
            </button>
          </div>

          {/* SINGLE UNMISTAKABLE HERO SHARE BUTTON + CLEAN SECONDARY ROW */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {cardTab === 'x' ? (
              <button type="button" className="neo-btn" onClick={handleShareX}>
                <ShareNetwork size={19} aria-hidden="true" />
                <span>𝕏 で結果をシェアする</span>
                <ArrowSquareOut size={15} aria-hidden="true" />
              </button>
            ) : canNativeFileShare ? (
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
              <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={() => handleDownload(cardTab)}>
                <DownloadSimple size={16} aria-hidden="true" />
                <span>画像を保存（PNG）</span>
              </button>
              <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onReplaySameMode}>
                <ArrowsClockwise size={16} aria-hidden="true" />
                <span>{result.mode === 'survival' ? 'もう1回挑む' : '別の10問でもう1回'}</span>
              </button>
            </div>

            {/* Quiet Compact Utility Row (LINE / 挑戦状URL / 文面コピー) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
              <button type="button" className="share-circle-btn" onClick={handleShareLine}>
                <span className="share-circle-dot" style={{ background: '#06C755', color: '#FFFFFF' }}>
                  <ChatCircleDots size={15} aria-hidden="true" />
                </span>
                <span>LINE</span>
              </button>
              <button type="button" className="share-circle-btn" onClick={handleCopyChallengeUrl}>
                <span className="share-circle-dot" style={{ background: '#FDE68A', color: '#121A18' }}>
                  <Sword size={15} aria-hidden="true" />
                </span>
                <span>挑戦状URL</span>
              </button>
              <button type="button" className="share-circle-btn" onClick={handleCopyShareText}>
                <span className="share-circle-dot" style={{ background: 'var(--card-bg)', color: 'var(--ink)' }}>
                  <Copy size={15} aria-hidden="true" />
                </span>
                <span>文面コピー</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 2. SLEEK COLLAPSIBLE DETAILS (Keeps initial page height super crisp & fast to scan!) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Accordion A: Customize License Card (Name / Photo / Equipped Trading Card) */}
        <details className="neo-card result-accordion">
          <summary className="result-accordion-summary">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <SlidersHorizontal size={18} color="var(--pink-btn)" aria-hidden="true" />
              <span>免許証をカスタム（名前・写真・トレカ装着）</span>
            </span>
            <CaretDown size={17} className="accordion-caret" aria-hidden="true" />
          </summary>

          <div className="result-accordion-body">
            <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label htmlFor="result-name-input" style={{ fontSize: 12.5, fontWeight: 900 }}>
                カードに載せるニックネーム（すぐ反映）
              </label>
              <div style={{ display: 'flex', gap: 7 }}>
                <input
                  id="result-name-input"
                  type="text"
                  className="neo-input"
                  maxLength={14}
                  placeholder="例：みゆ、渋谷のドパガキ"
                  value={editName}
                  onChange={(e) => handleNameInput(e.target.value)}
                />
                <button
                  type="button"
                  className="neo-btn neo-btn-white neo-btn-sm"
                  style={{ width: 'auto', padding: '8px 11px', flexShrink: 0 }}
                  onClick={handleRandomName}
                >
                  <DiceFive size={17} aria-hidden="true" />
                  <span style={{ fontSize: 11.5 }}>おまかせ</span>
                </button>
              </div>
              <div className="avatar-upload-bar">
                <input
                  ref={avatarFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  style={{ display: 'none' }}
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
                  <span>{customAvatarUrl ? 'アイコン写真を変更する' : '自分のアイコン写真を使う'}</span>
                </button>
                {customAvatarUrl && (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ minHeight: 38, padding: '6px 10px', fontSize: 11.5, flexShrink: 0 }}
                    onClick={() => {
                      playTap();
                      onCustomAvatarChange(null);
                      onToast('タイプ専用キャラ絵に戻しました');
                    }}
                  >
                    <Trash size={14} aria-hidden="true" />
                    <span>戻す</span>
                  </button>
                )}
              </div>
            </div>

            <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Star size={15} color="#D97706" aria-hidden="true" />
                  <span>トレカで免許証をデコる</span>
                </span>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--green-text)' }}>
                  {equippedCard ? `装着中：${equippedCard.emoji} [${equippedCard.rarity}] ${equippedCard.item.name}` : '未装着'}
                </span>
              </div>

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
                      <span style={{ fontSize: 20 }} aria-hidden="true">🪪</span>
                      <div style={{ fontSize: 11, fontWeight: 900 }}>シンプル</div>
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
                          <span className="mono-font" style={{ background: meta.badgeBg, color: meta.badgeText, fontSize: 9.5, fontWeight: 900, padding: '1px 5px', borderRadius: 4 }}>
                            {c.rarity}
                          </span>
                          <span style={{ fontSize: 20 }} aria-hidden="true">{c.emoji}</span>
                          <div style={{ fontSize: 10.5, fontWeight: 900, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {c.item.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <button type="button" className="neo-btn neo-btn-yellow neo-btn-sm" onClick={onOpenGacha}>
                  <Gift size={16} aria-hidden="true" />
                  <span>無料ガチャで免許デコ用トレカを引く</span>
                </button>
              )}
            </div>
          </div>
        </details>

        {/* Accordion B: 5-Axis Radar + Full Type Bio & Compatibility */}
        <details className="neo-card result-accordion">
          <summary className="result-accordion-summary">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <ChartBar size={18} color="var(--green-text)" aria-hidden="true" />
              <span>5大界隈レーダー＆詳しいタイプ解説</span>
            </span>
            <CaretDown size={17} className="accordion-caret" aria-hidden="true" />
          </summary>

          <div className="result-accordion-body">
            <div className="analysis-grid">
              <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px 6px' }}>
                <RadarChart scores={result.axisScores} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 9 }}>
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
                            color: isMissing ? 'var(--ink-muted)' : val >= 70 ? 'var(--green-text)' : val <= 35 ? 'var(--pink-text)' : 'var(--ink)',
                          }}
                        >
                          {isMissing ? 'データ不足（未出題）' : `${val}%`}
                        </span>
                      </div>
                      <div className="bar-track" style={{ height: 9 }}>
                        {!isMissing && val > 0 && (
                          <div className="bar-fill" style={{ width: `${val}%`, background: ax.color }} />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontSize: 13.5, fontWeight: 900 }}>詳しいタイプ解説（{result.kaiwaiEmoji} {result.kaiwaiName}）</div>
              <p className="body-copy" style={{ margin: 0, fontSize: 13.5 }}>{result.comment}</p>
              <div style={{ fontSize: 12.5, fontWeight: 800, paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.28)' }}>
                💘 相性◎：<strong>{result.bestMatch}</strong> ／ 😈 天敵：<strong>{result.frenemyMatch}</strong>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--pink-text)' }}>
                ▼ 免許の条件等：{result.licenseCondition}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingTop: 6, borderTop: '1px dashed rgba(128,128,128,0.24)' }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)' }}>
                  24タイプ図鑑 発見済：<strong className="mono-font" style={{ color: 'var(--ink)' }}>{discoveredTypeCount} / 24</strong>
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: 11.5 }}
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
          </div>
        </details>

        {/* Accordion C: Full ○× Answer Log with User Answer + Correct Answer + Explanation */}
        <details className="neo-card result-accordion">
          <summary className="result-accordion-summary">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <BookOpen size={18} color="var(--ink)" aria-hidden="true" />
              <span>今回の回答一覧（{result.scoreCount}/{result.totalCount}問正解・解説つき）</span>
            </span>
            <CaretDown size={17} className="accordion-caret" aria-hidden="true" />
          </summary>

          <div className="result-accordion-body">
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
                          <p className="body-copy" style={{ margin: 0, fontSize: 12.5 }}>{item.explanation}</p>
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
        </details>
      </div>

      {/* 3. COMPACT NEXT-STEP NAVIGATION */}
      <div className="result-area-actions" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="home-mini-links">
          {result.mode !== 'survival' ? (
            <button type="button" className="home-sub-btn" onClick={onTrySurvival}>
              <span className="home-sub-icon" aria-hidden="true">
                <Fire size={16} color="#D61F6E" />
              </span>
              <div>
                <div className="home-sub-title">サバイバルに挑戦！</div>
                <div className="home-sub-desc">ライフ3で何問突破できる？</div>
              </div>
            </button>
          ) : (
            <button type="button" className="home-sub-btn" onClick={onTryHard}>
              <span className="home-sub-icon" aria-hidden="true">
                <Skull size={16} color="#7C3AED" />
              </span>
              <div>
                <div className="home-sub-title">裏・激ムズに挑戦！</div>
                <div className="home-sub-desc">【裏】限定タイプを狙う</div>
              </div>
            </button>
          )}

          <button type="button" className="home-sub-btn" onClick={onOpenGacha}>
            <span className="home-sub-icon" aria-hidden="true">
              <Gift size={16} color="#D97706" />
            </span>
            <div>
              <div className="home-sub-title">トレカガチャへ</div>
              <div className="home-sub-desc">免許証をデコるカードを引く</div>
            </div>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 7 }}>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onOpenTypeDex}>
            <Sparkle size={15} aria-hidden="true" />
            <span>図鑑 ({discoveredTypeCount}/24)</span>
          </button>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onOpenHistory}>
            <ClockCounterClockwise size={15} aria-hidden="true" />
            <span>履歴 ({historyCount})</span>
          </button>
          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onRetryHome}>
            <ArrowCounterClockwise size={15} aria-hidden="true" />
            <span>トップへ</span>
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenDictionary}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 12,
            fontWeight: 800,
            color: 'var(--ink-muted)',
            textDecoration: 'underline',
            padding: 4,
          }}
        >
          2026年トレンド辞典・ランキングを見る →
        </button>
      </div>

      {/* FULL-VIEWPORT LIGHTBOX ZOOM */}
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
              <img src={activeAsset.objectUrl} alt="拡大プレビュー" className="lightbox-img" />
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
