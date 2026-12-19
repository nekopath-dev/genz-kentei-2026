import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowsClockwise,
  ArrowsOutSimple,
  ArrowSquareOut,
  BookOpen,
  CaretDown,
  ChartBar,
  ChatCircleDots,
  ClockCounterClockwise,
  Copy,
  DeviceMobile,
  DownloadSimple,
  Export,
  Fire,
  Gift,
  IdentificationCard,
  Palette,
  ShareNetwork,
  Skull,
  Sparkle,
  Sword,
  Target,
  Trophy,
  X,
} from '@phosphor-icons/react';
import { AXES } from '../data/rankings';
import { findArchetypeByCode } from '../data/archetypes';
import { getDailyIssueNumber, getTimeUntilNextJstMidnight, getTodayDateKey } from '../data/questions';
import { BEHAVIOR_QUESTIONS, BehaviorAnswer } from '../data/behaviorQuestions';
import {
  buildChallengeUrl,
  buildShareText,
  buildStoryCaption,
  ChallengeData,
  DiagnosisResult,
  MODE_LABELS,
} from '../utils/scoring';
import { TREND_CARDS, TrendCard } from '../data/cards';
import { getLicenseTheme } from '../data/licenseThemes';
import {
  AvatarStyleMode,
  CollectionState,
  hasSeenRevealOnce,
  markRevealSeen,
} from '../utils/storage';
import {
  renderChallengeVsCardAsset,
  renderLicenseCardAsset,
  renderStoryCardAsset,
  RenderedCardAsset,
} from '../utils/shareCard';
import { copyTextSafely } from '../utils/clipboard';
import { buildLineShareUrl, buildNativeSharePlan } from '../utils/shareFlow';
import { playFanfare, playRetroReveal, playTap } from '../utils/sound';
import { trackEvent } from '../utils/analytics';
import { RadarChart } from './RadarChart';
import { ArchetypeAvatar } from './ArchetypeAvatar';
import { Modal } from './Modal';

interface ResultViewProps {
  result: DiagnosisResult;
  allMastered: boolean;
  collection: CollectionState;
  rewardPts: number;
  unlockedCardsCount: number;
  challenge: ChallengeData | null;
  onDismissChallenge: () => void;
  customAvatarUrl: string | null;
  avatarStyle: AvatarStyleMode;
  historyCount: number;
  discoveredTypeCount: number;
  isNewType: boolean;
  onRefineWithBehavior: (answers: BehaviorAnswer[]) => void;
  onOpenCustomizer: () => void;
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

type CardTab = 'vs' | 'x' | 'story';

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  allMastered,
  collection,
  rewardPts,
  unlockedCardsCount,
  challenge,
  onDismissChallenge,
  customAvatarUrl,
  avatarStyle,
  historyCount,
  discoveredTypeCount,
  isNewType,
  onRefineWithBehavior,
  onOpenCustomizer,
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

  const sameModeChallenge = challenge && challenge.mode === result.mode ? challenge : null;

  const [revealing, setRevealing] = useState(() => !prefersReduced && !hasSeenRevealOnce());
  const [cardTab, setCardTab] = useState<CardTab>(() => (sameModeChallenge ? 'vs' : 'x'));
  const [licenseAsset, setLicenseAsset] = useState<RenderedCardAsset | null>(null);
  const [storyAsset, setStoryAsset] = useState<RenderedCardAsset | null>(null);
  const [vsAsset, setVsAsset] = useState<RenderedCardAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const sharePreviewRef = useRef<HTMLDivElement | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [precisionOpen, setPrecisionOpen] = useState(false);
  const [precisionStep, setPrecisionStep] = useState(0);
  const [precisionAnswers, setPrecisionAnswers] = useState<BehaviorAnswer[]>([]);
  const [expandedLogIdx, setExpandedLogIdx] = useState<number | null>(null);
  const [dispPurity, setDispPurity] = useState(prefersReduced ? result.purity : 0);
  const [dailyCountdown, setDailyCountdown] = useState(() => getTimeUntilNextJstMidnight());

  useEffect(() => {
    if (result.mode !== 'daily') return;
    const id = window.setInterval(() => setDailyCountdown(getTimeUntilNextJstMidnight()), 1000);
    return () => window.clearInterval(id);
  }, [result.mode]);

  const celebratedRef = useRef(false);

  const equippedCard: TrendCard | null = useMemo(() => {
    if (!collection.equippedCardId) return null;
    return TREND_CARDS.find((c) => c.id === collection.equippedCardId) ?? null;
  }, [collection.equippedCardId]);

  const equippedTheme = getLicenseTheme(collection.equippedThemeId);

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

  const prevSameChallengeRef = useRef<boolean>(Boolean(sameModeChallenge));
  useEffect(() => {
    const hasNow = Boolean(sameModeChallenge);
    if (hasNow && !prevSameChallengeRef.current) {
      setCardTab('vs');
    } else if (!hasNow && cardTab === 'vs') {
      setCardTab('x');
    }
    prevSameChallengeRef.current = hasNow;
  }, [sameModeChallenge, cardTab]);

  useEffect(() => {
    let cancelled = false;
    const created: RenderedCardAsset[] = [];

    setRendering(true);
    Promise.all([
      renderLicenseCardAsset(
        result,
        allMastered,
        equippedCard,
        challenge,
        customAvatarUrl,
        collection.equippedThemeId,
        collection.equippedStampId,
        avatarStyle
      ),
      renderStoryCardAsset(
        result,
        equippedCard,
        challenge,
        customAvatarUrl,
        collection.equippedThemeId,
        avatarStyle
      ),
      sameModeChallenge
        ? renderChallengeVsCardAsset(result, sameModeChallenge, customAvatarUrl, avatarStyle)
        : Promise.resolve(null),
    ])
      .then(([lic, story, vs]) => {
        if (cancelled) {
          URL.revokeObjectURL(lic.objectUrl);
          URL.revokeObjectURL(story.objectUrl);
          if (vs) URL.revokeObjectURL(vs.objectUrl);
          return;
        }
        created.push(lic, story);
        if (vs) created.push(vs);
        setLicenseAsset(lic);
        setStoryAsset(story);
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
  }, [result, allMastered, equippedCard, challenge, sameModeChallenge, customAvatarUrl, collection.equippedThemeId, collection.equippedStampId, avatarStyle]);

  const openPrecisionModal = () => {
    playTap();
    trackEvent('behavior_step_start');
    setPrecisionStep(0);
    setPrecisionAnswers([]);
    setPrecisionOpen(true);
  };

  const handlePrecisionPick = (opt: { axisBoost?: import('../data/rankings').AxisKey; vibe: 'dopa' | 'active' | 'chill' }) => {
    playTap();
    const bq = BEHAVIOR_QUESTIONS[precisionStep];
    if (!bq) return;
    const nextAnswers: BehaviorAnswer[] = [
      ...precisionAnswers,
      { questionId: bq.id, axisBoost: opt.axisBoost, vibe: opt.vibe },
    ];
    setPrecisionAnswers(nextAnswers);
    if (precisionStep + 1 >= BEHAVIOR_QUESTIONS.length) {
      setPrecisionOpen(false);
      onRefineWithBehavior(nextAnswers);
    } else {
      setPrecisionStep((s) => s + 1);
    }
  };

  const activeAsset =
    cardTab === 'vs' ? (vsAsset ?? licenseAsset) : cardTab === 'x' ? licenseAsset : storyAsset;
  const currentXText = useMemo(
    () => buildShareText(result, challenge, avatarStyle),
    [result, challenge, avatarStyle]
  );
  const currentStoryCaption = useMemo(
    () => buildStoryCaption(result, avatarStyle),
    [result, avatarStyle]
  );

  const canNativeFileShare =
    typeof navigator !== 'undefined' &&
    Boolean(activeAsset && navigator.canShare?.({ files: [activeAsset.file] }));

  const handleDownload = (tab: CardTab = cardTab) => {
    playTap();
    const asset = tab === 'vs' ? vsAsset : tab === 'x' ? licenseAsset : storyAsset;
    if (!asset) return;
    trackEvent(
      tab === 'vs' ? 'download_card_vs' : tab === 'x' ? 'download_card_x' : 'download_card_story',
      {
        share_mode: result.mode,
        share_archetype: result.archetype.code,
      }
    );
    const a = document.createElement('a');
    a.href = asset.objectUrl;
    a.download = asset.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onToast(
      tab === 'vs'
        ? 'VS勝敗カード（PNG）を保存しました！'
        : tab === 'x'
          ? '免許証カード（PNG）を保存しました！'
          : 'ストーリー用9:16画像（PNG）を保存しました！'
    );
  };

  const handleNativeShareImage = async () => {
    playTap();
    if (!activeAsset) return;
    const shareText = cardTab === 'story' ? currentStoryCaption : currentXText;
    const challengeUrl = buildChallengeUrl(result, avatarStyle);
    const canShareFiles =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.canShare?.({ files: [activeAsset.file] }));
    const plan = buildNativeSharePlan({
      kind: cardTab,
      file: activeAsset.file,
      fullText: shareText,
      challengeUrl,
      canShareFiles,
    });
    trackEvent(
      cardTab === 'vs'
        ? 'share_native_vs'
        : cardTab === 'x'
          ? 'share_native_license'
          : 'share_story_native',
      {
        share_mode: result.mode,
        share_archetype: result.archetype.code,
        share_card_tab: cardTab,
      }
    );
    if (typeof navigator !== 'undefined' && navigator.share) {
      // Safari等でユーザー操作直後の共有シート起動を維持するため、コピー完了を待たずに share を呼ぶ
      const copyPromise = copyTextSafely(plan.clipboardText).catch(() => false);
      try {
        await navigator.share(plan.payload);
        const copied = await copyPromise;
        if (copied) {
          onToast(plan.copiedToast);
        }
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
      // Web Share 失敗時フォールバック：PNG保存＋コピー（すでにコピー済みなら再利用）
      const a = document.createElement('a');
      a.href = activeAsset.objectUrl;
      a.download = activeAsset.file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      const copied = (await copyPromise) || (await copyTextSafely(plan.clipboardText));
      onToast(
        copied
          ? plan.fallbackCopiedToast
          : '画像を保存しました！お好みのSNSにそのまま貼れます'
      );
      return;
    }
    // PCなど Web Share API 非対応環境：PNG保存＋コピーを一発実行
    const a = document.createElement('a');
    a.href = activeAsset.objectUrl;
    a.download = activeAsset.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    const copied = await copyTextSafely(plan.clipboardText);
    onToast(
      copied
        ? plan.fallbackCopiedToast
        : '画像を保存しました！お好みのSNSにそのまま貼れます'
    );
  };

  const handleShareX = () => {
    playTap();
    trackEvent('share_x_click', {
      share_mode: result.mode,
      share_archetype: result.archetype.code,
    });
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(currentXText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareLine = () => {
    playTap();
    trackEvent('share_line_click', {
      share_mode: result.mode,
      share_archetype: result.archetype.code,
    });
    const lineUrl = buildLineShareUrl(currentXText, buildChallengeUrl(result, avatarStyle));
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyChallengeUrl = async () => {
    playTap();
    const ok = await copyTextSafely(buildChallengeUrl(result, avatarStyle));
    if (ok) {
      trackEvent('challenge_url_copy', {
        share_mode: result.mode,
        share_archetype: result.archetype.code,
      });
    }
    onToast(ok ? '挑戦状URLをコピーしました！' : 'コピーできませんでした');
  };

  const handleCopyShareText = async () => {
    playTap();
    const body = cardTab === 'story' ? currentStoryCaption : currentXText;
    const ok = await copyTextSafely(body);
    if (ok) {
      trackEvent('share_text_copy', { share_card_tab: cardTab });
    }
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

  const isSurvVs = Boolean(
    sameModeChallenge &&
      result.mode === 'survival' &&
      typeof sameModeChallenge.survivalStreak === 'number'
  );
  const vsMyScore = isSurvVs ? (result.survivalStreak ?? result.scoreCount) : result.purity;
  const vsOppScore = isSurvVs
    ? (sameModeChallenge?.survivalStreak ?? 0)
    : (sameModeChallenge?.purity ?? 0);
  const vsUnit = isSurvVs ? '問' : '%';
  const vsDiff = sameModeChallenge ? vsMyScore - vsOppScore : 0;
  const vsOutcome: 'win' | 'draw' | 'lose' = vsDiff > 0 ? 'win' : vsDiff === 0 ? 'draw' : 'lose';
  const challengerArch = sameModeChallenge
    ? findArchetypeByCode(sameModeChallenge.archetypeCode)
    : null;
  const vsTotal = Math.max(1, vsMyScore + vsOppScore);
  const vsMySharePct =
    vsMyScore === 0 && vsOppScore === 0 ? 50 : Math.min(88, Math.max(12, Math.round((vsMyScore / vsTotal) * 100)));

  return (
    <div className="pop-in result-layout">
      {/* 1. COMPACT FIRST-SCREEN HERO (Visual VS Battle Panel when accepting a Challenge + Type + Share!) */}
      <div className="result-area-hero" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {sameModeChallenge ? (
          <section className={`vs-battle-card vs-${vsOutcome}`} aria-label="挑戦状バトル勝敗結果">
            <div className="vs-battle-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <span className={`vs-outcome-pill vs-${vsOutcome}`}>
                  {vsOutcome === 'win' ? '👑 WIN!' : vsOutcome === 'draw' ? '⚡ DRAW!' : '🔥 LOSE...'}
                </span>
                <span className="vs-battle-mode">{MODE_LABELS[result.mode]}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 32, minWidth: 32, padding: 5, background: 'rgba(255,255,255,0.12)', color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.28)' }}
                onClick={onDismissChallenge}
                aria-label="挑戦状バナーを閉じる"
                title="挑戦状を解除"
              >
                <X size={14} />
              </button>
            </div>

            <div className="vs-headline display-font">
              {vsOutcome === 'win' ? (
                <>
                  <span data-clarity-mask="true">{sameModeChallenge.name}</span>さんに +{vsDiff}{vsUnit}差で勝利！
                </>
              ) : vsOutcome === 'draw' ? (
                <>
                  <span data-clarity-mask="true">{sameModeChallenge.name}</span>さんと完全ドロー！
                </>
              ) : (
                <>
                  <span data-clarity-mask="true">{sameModeChallenge.name}</span>さんに {Math.abs(vsDiff)}{vsUnit}届かず…
                </>
              )}
            </div>

            {/* Side-by-side Head-to-Head Fighters */}
            <div className="vs-fighters-row">
              <div className={`vs-fighter-box ${vsOutcome === 'win' || vsOutcome === 'draw' ? 'is-winner' : ''}`}>
                <div className="vs-fighter-role">
                  {vsOutcome === 'win' ? '👑 WINNER' : 'YOU'}
                </div>
                <div className="vs-fighter-avatar-wrap">
                  {customAvatarUrl ? (
                    <img
                      src={customAvatarUrl}
                      alt="あなたのプロフィール画像"
                      className="vs-fighter-photo ph-no-capture"
                      data-clarity-mask="true"
                    />
                  ) : (
                    <ArchetypeAvatar archetype={result.archetype} size={58} avatarStyle={avatarStyle} />
                  )}
                </div>
                <div className="vs-fighter-name" data-clarity-mask="true">{result.nickname}</div>
                <div className="vs-fighter-score mono-font">
                  {vsMyScore}
                  <span style={{ fontSize: 13 }}>{vsUnit}</span>
                </div>
                <div className="vs-fighter-type">{result.archetype.name}</div>
              </div>

              <div className="vs-center-badge display-font" aria-hidden="true">VS</div>

              <div className={`vs-fighter-box ${vsOutcome === 'lose' ? 'is-winner' : ''}`}>
                <div className="vs-fighter-role">
                  {vsOutcome === 'lose' ? '👑 WINNER' : 'CHALLENGER'}
                </div>
                <div className="vs-fighter-avatar-wrap">
                  {challengerArch ? (
                    <ArchetypeAvatar
                      archetype={challengerArch}
                      size={58}
                      avatarStyle={sameModeChallenge.avatarStyle ?? 'auto'}
                    />
                  ) : (
                    <div className="vs-fighter-fallback" aria-hidden="true">
                      <Sword size={26} color="#FDE68A" />
                    </div>
                  )}
                </div>
                <div className="vs-fighter-name" data-clarity-mask="true">{sameModeChallenge.name}</div>
                <div className="vs-fighter-score mono-font">
                  {vsOppScore}
                  <span style={{ fontSize: 13 }}>{vsUnit}</span>
                </div>
                <div className="vs-fighter-type">
                  {challengerArch ? challengerArch.name : sameModeChallenge.grade}
                </div>
              </div>
            </div>

            {/* Visual Tug-of-War Comparison Bar */}
            <div className="vs-gauge-wrap" aria-label={`比較バー：あなた ${vsMyScore}${vsUnit} 対 ${sameModeChallenge.name} ${vsOppScore}${vsUnit}`}>
              <div className="vs-gauge-track">
                <div className="vs-gauge-me" style={{ width: `${vsMySharePct}%` }} />
                <div className="vs-gauge-opp" style={{ width: `${100 - vsMySharePct}%` }} />
              </div>
              <div className="vs-gauge-labels mono-font">
                <span>あなた {vsMyScore}{vsUnit}</span>
                <span>{vsDiff > 0 ? `+${vsDiff}${vsUnit}` : vsDiff === 0 ? '±0' : `${vsDiff}${vsUnit}`}</span>
                <span><span data-clarity-mask="true">{sameModeChallenge.name}</span> {vsOppScore}{vsUnit}</span>
              </div>
            </div>

            {/* Quick Battle Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="neo-btn neo-btn-yellow neo-btn-sm"
                style={{ whiteSpace: 'nowrap', padding: '9px 8px', fontSize: 12.5 }}
                onClick={() => {
                  playTap();
                  setCardTab('vs');
                  sharePreviewRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
                }}
              >
                <Trophy size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
                <span>VSカードを見る</span>
              </button>
              {vsOutcome === 'win' ? (
                <button
                  type="button"
                  className="neo-btn neo-btn-white neo-btn-sm"
                  style={{ whiteSpace: 'nowrap', padding: '9px 8px', fontSize: 12.5 }}
                  onClick={handleCopyChallengeUrl}
                >
                  <Sword size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <span>次の友達へ挑戦状</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="neo-btn neo-btn-white neo-btn-sm"
                  style={{ whiteSpace: 'nowrap', padding: '9px 8px', fontSize: 12.5 }}
                  onClick={() => {
                    trackEvent('challenge_rematch_click', { rematch_mode: result.mode });
                    onReplaySameMode();
                  }}
                >
                  <ArrowsClockwise size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <span>もう1回リベンジ</span>
                </button>
              )}
            </div>
          </section>
        ) : challenge ? (
          <section className="challenge-banner" aria-label="挑戦状バトル案内">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 190 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4ADEAA', fontWeight: 900, fontSize: 14 }}>
                  <Sword size={16} aria-hidden="true" />
                  <span><span data-clarity-mask="true">{challenge.name}</span>さんの挑戦状は「{MODE_LABELS[challenge.mode]}」です</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 3, opacity: 0.9 }}>
                  同じモードでプレイすると勝敗判定＆VSカードが出ます
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <button
                  type="button"
                  className="neo-btn neo-btn-yellow neo-btn-sm"
                  style={{ width: 'auto' }}
                  onClick={() => onTrySameChallengeMode(challenge.mode)}
                >
                  {MODE_LABELS[challenge.mode]}で勝負
                </button>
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
        ) : null}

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

          {/* 24-Type Character Illustration + Type Title + Diagnosis Basis */}
          <div className="result-hero-char-row">
            <ArchetypeAvatar archetype={result.archetype} size={102} avatarStyle={avatarStyle} />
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
              {result.diagnosisBasis && (
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: 'var(--green-text)',
                    background: 'var(--surface-soft)',
                    border: '1px solid rgba(16, 185, 129, 0.28)',
                    borderRadius: 9,
                    padding: '4px 9px',
                    lineHeight: 1.45,
                  }}
                >
                  {result.diagnosisBasis}
                </div>
              )}
            </div>
          </div>

          {/* Optional Post-Result 3-Tap Precision Check (基本16タイプのみ対象・限定タイプの上書きを防止) */}
          {result.mode !== 'survival' && result.mode !== 'hard' && !result.archetype.isLimited && (
            <button
              type="button"
              className="neo-btn neo-btn-white neo-btn-sm"
              style={{
                justifyContent: 'space-between',
                padding: '9px 13px',
                borderStyle: result.precisionApplied ? 'solid' : 'dashed',
                background: result.precisionApplied ? 'var(--surface-soft)' : 'var(--card-bg)',
              }}
              onClick={openPrecisionModal}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 900 }}>
                <Target size={16} color="var(--pink-btn)" aria-hidden="true" />
                <span>
                  {result.precisionApplied
                    ? `精密診断済（${result.precisionVibeLabel ?? '行動反映'}）・再診断`
                    : '3問の行動チェックで精密診断（約5秒）'}
                </span>
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}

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
                  報酬 +{rewardPts} Z-PT{result.timeAttack && result.scoreCount >= 5 ? '（タイムアタック+15含）' : ''}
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

          {/* RIGHT HERE ON SCREEN 1: License / Story (and Special VS Card when Challenge settled!) */}
          <div
            ref={sharePreviewRef}
            style={{
              display: 'grid',
              gridTemplateColumns: sameModeChallenge ? 'repeat(3, 1fr)' : '1fr 1fr',
              gap: 6,
            }}
            role="tablist"
            aria-label="シェア画像タイプ"
            onKeyDown={(e) => {
              const order: CardTab[] = sameModeChallenge ? ['vs', 'x', 'story'] : ['x', 'story'];
              const idx = order.indexOf(cardTab);
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                playTap();
                const nextIdx =
                  e.key === 'ArrowRight'
                    ? (idx + 1) % order.length
                    : (idx - 1 + order.length) % order.length;
                setCardTab(order[nextIdx]);
                const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                btns[nextIdx]?.focus();
              }
            }}
          >
            {sameModeChallenge && (
              <button
                type="button"
                role="tab"
                aria-selected={cardTab === 'vs'}
                tabIndex={cardTab === 'vs' ? 0 : -1}
                className={`tab-btn ${cardTab === 'vs' ? 'active' : ''}`}
                style={{ fontSize: 12, padding: '8px 5px', whiteSpace: 'nowrap' }}
                onClick={() => {
                  playTap();
                  trackEvent('result_card_tab_vs');
                  setCardTab('vs');
                }}
              >
                <Sword size={15} aria-hidden="true" />
                <span>VS勝敗</span>
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={cardTab === 'x'}
              tabIndex={cardTab === 'x' ? 0 : -1}
              className={`tab-btn ${cardTab === 'x' ? 'active' : ''}`}
              style={{ fontSize: sameModeChallenge ? 12 : 12.5, padding: '8px 5px', whiteSpace: 'nowrap' }}
              onClick={() => {
                playTap();
                trackEvent('result_card_tab_x');
                setCardTab('x');
              }}
            >
              <IdentificationCard size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{sameModeChallenge ? '免許証' : '免許証カード（16:9）'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={cardTab === 'story'}
              tabIndex={cardTab === 'story' ? 0 : -1}
              className={`tab-btn ${cardTab === 'story' ? 'active' : ''}`}
              style={{ fontSize: sameModeChallenge ? 12 : 12.5, padding: '8px 5px', whiteSpace: 'nowrap' }}
              onClick={() => {
                playTap();
                trackEvent('result_card_tab_story');
                setCardTab('story');
              }}
            >
              <DeviceMobile size={15} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{sameModeChallenge ? 'ストーリー' : 'ストーリー（9:16）'}</span>
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => {
                if (activeAsset && !rendering) {
                  playTap();
                  trackEvent('result_card_zoom', { card_tab: cardTab });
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
                  maxWidth: cardTab === 'story' ? 250 : 580,
                  aspectRatio: cardTab === 'story' ? '1080 / 1920' : '1200 / 675',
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
                    alt={`${cardTab === 'vs' ? '挑戦状VS勝敗カード' : cardTab === 'x' ? 'Z世代認定免許証' : 'ストーリー用9:16カード'}`}
                    className="ph-no-capture"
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

          {/* SINGLE UNMISTAKABLE HERO SHARE BUTTON + DEDICATED LINE / STORY FLOW */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {canNativeFileShare ? (
              <button
                type="button"
                className="neo-btn"
                style={{ whiteSpace: 'nowrap', fontSize: 'clamp(13px, 3.6vw, 15.5px)' }}
                onClick={handleNativeShareImage}
              >
                <Export size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                <span>
                  {cardTab === 'story'
                    ? '9:16画像をストーリーへシェア'
                    : cardTab === 'vs'
                      ? 'VS勝敗カードを画像つきで送る'
                      : '画像つきシェア（𝕏・インスタ等）'}
                </span>
              </button>
            ) : cardTab === 'story' ? (
              <button type="button" className="neo-btn" onClick={() => handleDownload('story')}>
                <DownloadSimple size={19} aria-hidden="true" />
                <span>ストーリー用9:16画像を保存（PNG）</span>
              </button>
            ) : (
              <button type="button" className="neo-btn" onClick={handleShareX}>
                <ShareNetwork size={19} aria-hidden="true" />
                <span>{cardTab === 'vs' ? '𝕏 で勝敗をシェア（文面＋URL）' : '𝕏 で結果をシェア（文面＋URL）'}</span>
                <ArrowSquareOut size={15} aria-hidden="true" />
              </button>
            )}

            {cardTab === 'story' ? (
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: 'var(--ink)',
                  background: 'var(--surface-soft)',
                  border: '1.5px solid rgba(128,128,128,0.22)',
                  borderRadius: 10,
                  padding: '7px 10px',
                  textAlign: 'center',
                  lineHeight: 1.45,
                }}
              >
                共有先で Instagram →「ストーリーズ」を選択。URLはコピーされるのでリンクスタンプに貼れます
              </div>
            ) : (
              <button
                type="button"
                className="neo-btn neo-btn-line"
                style={{ whiteSpace: 'nowrap' }}
                onClick={handleShareLine}
              >
                <ChatCircleDots size={19} aria-hidden="true" />
                <span>LINEで送る</span>
                <ArrowSquareOut size={15} aria-hidden="true" />
              </button>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ whiteSpace: 'nowrap' }}
                onClick={() => handleDownload(cardTab)}
              >
                <DownloadSimple size={16} aria-hidden="true" />
                <span>PNGを保存</span>
              </button>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ whiteSpace: 'nowrap' }}
                onClick={() => {
                  trackEvent('result_replay_same_mode', { replay_mode: result.mode });
                  onReplaySameMode();
                }}
              >
                <ArrowsClockwise size={16} aria-hidden="true" />
                <span>{result.mode === 'survival' ? 'もう1回挑む' : 'もう1回遊ぶ'}</span>
              </button>
            </div>

            {/* Utility Row: Compact 2- or 3-button row (hide text-only X when native file share is available) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: canNativeFileShare ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
                gap: 6,
              }}
            >
              {!canNativeFileShare && (
                <button
                  type="button"
                  className="share-circle-btn"
                  disabled={!activeAsset}
                  onClick={handleNativeShareImage}
                >
                  <span className="share-circle-dot" style={{ background: '#4ADEAA', color: '#121A18' }}>
                    <Export size={15} aria-hidden="true" />
                  </span>
                  <span>保存+コピー</span>
                </button>
              )}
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

            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textAlign: 'center', lineHeight: 1.45 }}>
              {cardTab === 'story'
                ? canNativeFileShare
                  ? '※共有シートには画像のみ渡し、挑戦状URLを自動コピーします'
                  : '※「保存+コピー」で画像保存と挑戦状URLコピーを同時に行えます'
                : canNativeFileShare
                  ? '※画像つきシェアは文面も自動コピー。LINEで送るは文面＋URLを送ります'
                  : '※LINE・𝕏は文面＋URLを送ります。画像は「PNGを保存」して添付できます'}
            </div>
          </div>
        </section>
      </div>

      {/* 2. ONE-TAP ENTRY TO UNIFIED LICENSE CUSTOMIZER STUDIO + COLLAPSIBLE ANALYSIS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <section className="neo-card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: 14.5 }}>
              <Palette size={18} color="var(--pink-btn)" aria-hidden="true" />
              <span>免許証をカスタムする</span>
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
              枠テーマ・推しトレカ・名前/顔写真
            </span>
          </div>
          <div className="customizer-status-chips" style={{ justifyContent: 'flex-start' }}>
            <span className="customizer-chip">🎨 {equippedTheme.name}</span>
            <span className="customizer-chip">
              🎴 {equippedCard ? `[${equippedCard.rarity}] ${equippedCard.item.name}` : 'トレカ未装着'}
            </span>
            <span className="customizer-chip">🪪 <span data-clarity-mask="true">{result.nickname}</span></span>
          </div>
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            onClick={onOpenCustomizer}
          >
            <Palette size={16} color="var(--pink-btn)" aria-hidden="true" />
            <span>免許証カスタムスタジオを開く</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>

        {/* Accordion B: 5-Axis Radar + Full Type Bio & Compatibility */}
        <details
          className="neo-card result-accordion"
          onToggle={(e) => {
            if ((e.currentTarget as HTMLDetailsElement).open) {
              trackEvent('result_accordion_radar_open');
            }
          }}
        >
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
                    trackEvent('result_open_typedex');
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
        <details
          className="neo-card result-accordion"
          onToggle={(e) => {
            if ((e.currentTarget as HTMLDetailsElement).open) {
              trackEvent('result_accordion_log_open');
            }
          }}
        >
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
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            style={{ whiteSpace: 'nowrap', padding: '8px 6px' }}
            onClick={onOpenTypeDex}
          >
            <Sparkle size={14} aria-hidden="true" />
            <span>タイプ ({discoveredTypeCount}/24)</span>
          </button>
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            style={{ whiteSpace: 'nowrap', padding: '8px 6px' }}
            onClick={onOpenHistory}
          >
            <ClockCounterClockwise size={14} aria-hidden="true" />
            <span>履歴 ({historyCount})</span>
          </button>
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            style={{ whiteSpace: 'nowrap', padding: '8px 6px' }}
            onClick={onRetryHome}
          >
            <ArrowCounterClockwise size={14} aria-hidden="true" />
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

      {/* POST-RESULT 3-TAP BEHAVIOR PRECISION CHECK MODAL */}
      <Modal
        open={precisionOpen}
        onClose={() => setPrecisionOpen(false)}
        ariaLabelledBy="precision-modal-title"
        maxWidth={460}
      >
        {(() => {
          const bq = BEHAVIOR_QUESTIONS[precisionStep] ?? BEHAVIOR_QUESTIONS[0];
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="sticker-tag" style={{ background: '#121A18', color: '#4ADEAA', fontSize: 11.5 }}>
                  🎯 行動チェック精密診断（{precisionStep + 1} / {BEHAVIOR_QUESTIONS.length}）
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ minHeight: 34, minWidth: 34, padding: 6 }}
                  onClick={() => setPrecisionOpen(false)}
                  aria-label="閉じる"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
              <div className="bar-track" style={{ height: 7 }}>
                <div
                  className="bar-fill"
                  style={{
                    width: `${((precisionStep + 1) / BEHAVIOR_QUESTIONS.length) * 100}%`,
                    background: 'linear-gradient(90deg, #4ADEAA 0%, #D61F6E 100%)',
                  }}
                />
              </div>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--pink-text)', marginBottom: 4 }}>
                  正解・不正解なし！ふだんのスタイルに近いものを1タップ
                </div>
                <h2 id="precision-modal-title" style={{ margin: 0, fontSize: 17.5, lineHeight: 1.45, fontWeight: 900 }}>
                  {bq.prompt}
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {bq.options.map((opt, idx) => (
                  <button
                    key={`${bq.id}-${idx}`}
                    type="button"
                    className="option-btn"
                    style={{ textAlign: 'left', padding: '11px 12px' }}
                    onClick={() => handlePrecisionPick(opt)}
                  >
                    <span className="option-key">{idx + 1}</span>
                    <span style={{ flex: 1, fontSize: 13.5, fontWeight: 800 }}>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* FULL-VIEWPORT LIGHTBOX ZOOM (Uses Accessible Modal with Focus Trap & Scroll Lock) */}
      <Modal
        open={zoomOpen && Boolean(activeAsset)}
        onClose={() => setZoomOpen(false)}
        variant="lightbox"
        ariaLabel="シェアカード拡大プレビュー"
      >
        {activeAsset && (
          <>
            <img src={activeAsset.objectUrl} alt="拡大プレビュー" className="lightbox-img ph-no-capture" />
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
          </>
        )}
      </Modal>
    </div>
  );
};
