import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ArrowSquareOut,
  BookOpen,
  CalendarCheck,
  ChartBar,
  CheckCircle,
  Fire,
  Flag,
  Globe,
  Heart,
  HourglassLow,
  Lightning,
  Play,
  PlayCircle,
  Sparkle,
  Timer,
  Trophy,
  X,
  XCircle,
} from '@phosphor-icons/react';
import { AXES, TREND_DICTIONARY } from '../data/rankings';
import { getCorrectOptionIndex, getTodayDateKey, QuizQuestion } from '../data/questions';
import { BEHAVIOR_QUESTIONS, BehaviorAnswer } from '../data/behaviorQuestions';
import { AnswerRecord } from '../utils/scoring';
import { playCorrect, playTap, playTick, playWrong } from '../utils/sound';
import { setActiveQuizProgress, trackEvent } from '../utils/analytics';

import { Modal } from './Modal';

interface QuizViewProps {
  questions: QuizQuestion[];
  mode: 'standard' | 'hard' | 'daily' | 'survival' | 'news';
  relaxedMode: boolean;
  timeAttack?: boolean;
  bestSurvivalStreak?: number;
  onProgressChange?: (inProgress: boolean) => void;
  onFinish: (records: AnswerRecord[], retiredEarly?: boolean, behaviorAnswers?: BehaviorAnswer[]) => void;
}

interface ShuffledOption {
  text: string;
  originalIndex: number;
}

function shuffleOptions(options: string[]): ShuffledOption[] {
  const arr = options.map((text, idx) => ({ text, originalIndex: idx }));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const KEYS = ['A', 'B', 'C', 'D'];
const SURVIVAL_MAX_LIVES = 3;

export const QuizView: React.FC<QuizViewProps> = ({
  questions,
  mode,
  relaxedMode,
  timeAttack = false,
  bestSurvivalStreak = 0,
  onProgressChange,
  onFinish,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [selectedOrigIdx, setSelectedOrigIdx] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(SURVIVAL_MAX_LIVES);
  const [heartShakeKey, setHeartShakeKey] = useState(0);
  const [retireModalOpen, setRetireModalOpen] = useState(false);
  const [dictLookupOpen, setDictLookupOpen] = useState(false);
  const [behaviorStep, setBehaviorStep] = useState<number | null>(null);
  const [behaviorAnswers, setBehaviorAnswers] = useState<BehaviorAnswer[]>([]);

  const isSurvival = mode === 'survival';

  const [speedStarted, setSpeedStarted] = useState(Boolean(timeAttack));
  const [skipSpeedTimer, setSkipSpeedTimer] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [answeredRemaining, setAnsweredRemaining] = useState<number | null>(null);

  const lockForIdxRef = useRef<number>(-1);
  const finishedRef = useRef(false);
  const deadlineRef = useRef<number | null>(null);
  const lastWholeSecRef = useRef<number>(999);
  const feedbackRef = useRef<HTMLDivElement | null>(null);
  const nextCtaRef = useRef<HTMLDivElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);

  const q = questions[currentIdx];

  const matchedDictEntry = useMemo(() => {
    if (!q) return null;
    const t = q.trendName.toLowerCase();
    return (
      TREND_DICTIONARY.find(
        (d) => d.word.toLowerCase().includes(t) || t.includes(d.word.toLowerCase())
      ) ?? null
    );
  }, [q]);

  const shuffledMap = useMemo(() => {
    return questions.map((item) => shuffleOptions(item.options));
  }, [questions]);

  useEffect(() => {
    onProgressChange?.(records.length > 0 || currentIdx > 0);
  }, [records.length, currentIdx, onProgressChange]);

  // Track active question drop-off position & funnel milestones (Q1 / Q3 / Q5 / Q8 / Q10 / Survival!)
  useEffect(() => {
    const qNum = currentIdx + 1;
    setActiveQuizProgress(mode, qNum, questions.length);
    if (mode === 'survival') {
      if (qNum === 1 || qNum === 5 || qNum === 10 || qNum === 20 || qNum === 30) {
        trackEvent(`surv_reach_q${qNum}`);
      }
    } else if (qNum === 1 || qNum === 3 || qNum === 5 || qNum === 8 || qNum === 10) {
      trackEvent(`quiz_reach_q${qNum}`, { quiz_mode: mode });
    }
  }, [mode, currentIdx, questions.length]);

  const useRelaxedCopy = relaxedMode || skipSpeedTimer;
  const hasSpeedLimit = Boolean(q?.timeLimitSec && !useRelaxedCopy);
  const answered = selectedOrigIdx !== null || timedOut;

  useEffect(() => {
    if (!q || !hasSpeedLimit || !speedStarted || answered) return;
    const limit = q.timeLimitSec!;
    deadlineRef.current = performance.now() + limit * 1000;
    lastWholeSecRef.current = limit;
    setTimeLeft(limit);

    const interval = window.setInterval(() => {
      if (!deadlineRef.current) return;
      const remMs = deadlineRef.current - performance.now();
      const remSec = Math.max(0, remMs / 1000);
      const whole = Math.ceil(remSec);
      if (whole < lastWholeSecRef.current && whole > 0) {
        lastWholeSecRef.current = whole;
        playTick(whole <= 2);
      }
      setTimeLeft(remSec);

      if (remMs <= 0) {
        window.clearInterval(interval);
        if (lockForIdxRef.current === currentIdx) return;
        lockForIdxRef.current = currentIdx;
        setTimedOut(true);
        setAnsweredRemaining(0);
        setStreak(0);
        if (isSurvival) {
          setLives((l) => Math.max(0, l - 1));
          setHeartShakeKey((k) => k + 1);
        }
        playWrong();
        trackEvent('quiz_answer_timeout', {
          last_q_id: q.id,
          last_wrong_q_id: q.id,
          last_q_axis: q.axis,
          quiz_mode: mode,
        });
        setRecords((prev) => [
          ...prev,
          { question: q, selectedIndex: -1, isCorrect: false, timeRemaining: 0 },
        ]);
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [q, hasSpeedLimit, speedStarted, answered, currentIdx, isSurvival]);

  useEffect(() => {
    if (!answered) return;
    const t = window.setTimeout(() => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      feedbackRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }, 90);
    return () => window.clearTimeout(t);
  }, [answered]);

  const handleSelect = useCallback(
    (origIdx: number) => {
      if (!q || answered || lockForIdxRef.current === currentIdx) return;
      if (hasSpeedLimit && !speedStarted) return;
      lockForIdxRef.current = currentIdx;

      const rem = hasSpeedLimit && deadlineRef.current
        ? Math.max(0, (deadlineRef.current - performance.now()) / 1000)
        : undefined;

      setSelectedOrigIdx(origIdx);
      setAnsweredRemaining(rem ?? null);
      const isCorrect = origIdx === getCorrectOptionIndex(q);

      if (isCorrect) {
        playCorrect();
        trackEvent('quiz_answer_correct', {
          last_q_id: q.id,
          last_q_axis: q.axis,
          quiz_mode: mode,
        });
        setStreak((s) => s + 1);
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          import('canvas-confetti')
            .then((mod) => {
              mod.default({
                particleCount: 20,
                spread: 50,
                startVelocity: 24,
                origin: { y: 0.65 },
                colors: ['#4ADEAA', '#FF3B8D', '#FDE68A'],
                disableForReducedMotion: true,
              });
            })
            .catch(() => {});
        }
      } else {
        playWrong();
        trackEvent('quiz_answer_wrong', {
          last_q_id: q.id,
          last_wrong_q_id: q.id,
          last_q_axis: q.axis,
          quiz_mode: mode,
        });
        setStreak(0);
        if (isSurvival) {
          setLives((l) => Math.max(0, l - 1));
          setHeartShakeKey((k) => k + 1);
        }
      }

      setRecords((prev) => [
        ...prev,
        {
          question: q,
          selectedIndex: origIdx,
          isCorrect,
          timeRemaining: rem,
        },
      ]);
    },
    [q, answered, currentIdx, hasSpeedLimit, speedStarted, isSurvival]
  );

  const survivalEnded = isSurvival && answered && lives <= 0;

  // Gently bring the feedback banner into view AND preserve keyboard focus cleanly on Next CTA!
  useEffect(() => {
    if (!answered) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const focusTimer = window.setTimeout(() => {
      if (!document.querySelector('[role="dialog"]')) {
        nextBtnRef.current?.focus({ preventScroll: true });
      }
    }, 50);
    const timer = window.setTimeout(() => {
      const el = feedbackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight - 160) {
        window.scrollBy({
          top: Math.min(220, rect.top - window.innerHeight * 0.45),
          behavior: prefersReduced ? 'auto' : 'smooth',
        });
      }
    }, 90);
    return () => {
      window.clearTimeout(focusTimer);
      window.clearTimeout(timer);
    };
  }, [answered, currentIdx]);

  const handleNext = useCallback(() => {
    if (!answered) return;
    playTap();
    if (survivalEnded || currentIdx + 1 >= questions.length) {
      if (finishedRef.current) return;
      // ガチ10問 (standard) の最後に、1タップ×3問（約4秒）の「行動チェック」を挟んでタイプ診断の納得感を大幅UP!
      if (mode === 'standard' && behaviorStep === null) {
        trackEvent('behavior_step_start');
        setBehaviorStep(0);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      finishedRef.current = true;
      onFinish(records, false, behaviorAnswers);
      return;
    }
    setSelectedOrigIdx(null);
    setTimedOut(false);
    setSpeedStarted(Boolean(timeAttack));
    setSkipSpeedTimer(false);
    setTimeLeft(null);
    setAnsweredRemaining(null);
    deadlineRef.current = null;
    setCurrentIdx((i) => i + 1);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [answered, survivalEnded, currentIdx, questions.length, mode, behaviorStep, onFinish, records, behaviorAnswers, timeAttack]);

  const handleBehaviorPick = useCallback(
    (opt: { axisBoost?: import('../data/rankings').AxisKey; vibe: 'dopa' | 'active' | 'chill' }) => {
      if (behaviorStep === null || finishedRef.current) return;
      playTap();
      const bq = BEHAVIOR_QUESTIONS[behaviorStep];
      const nextAnswers: BehaviorAnswer[] = [
        ...behaviorAnswers,
        { questionId: bq.id, axisBoost: opt.axisBoost, vibe: opt.vibe },
      ];
      setBehaviorAnswers(nextAnswers);
      if (behaviorStep + 1 >= BEHAVIOR_QUESTIONS.length) {
        trackEvent('behavior_step_complete');
        finishedRef.current = true;
        onFinish(records, false, nextAnswers);
      } else {
        setBehaviorStep(behaviorStep + 1);
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }
    },
    [behaviorStep, behaviorAnswers, records, onFinish]
  );

  const handleSkipBehavior = useCallback(() => {
    if (finishedRef.current) return;
    playTap();
    trackEvent('behavior_step_skip', { behavior_step_at: (behaviorStep ?? 0) + 1 });
    finishedRef.current = true;
    onFinish(records, false, behaviorAnswers);
  }, [records, behaviorAnswers, onFinish, behaviorStep]);

  const requestRetireSurvival = useCallback(() => {
    if (!isSurvival || records.length === 0 || finishedRef.current) return;
    playTap();
    setRetireModalOpen(true);
  }, [isSurvival, records.length]);

  const confirmRetireSurvival = useCallback(() => {
    if (!isSurvival || records.length === 0 || finishedRef.current) return;
    playTap();
    trackEvent('survival_retire_early', { survival_retire_q: records.length, survival_lives_left: lives });
    setRetireModalOpen(false);
    finishedRef.current = true;
    onFinish(records, true);
  }, [isSurvival, records, onFinish, lives]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // Do NOT fire quiz shortcuts while any confirmation / dialog modal is open!
      if (document.querySelector('[role="dialog"]')) return;
      if (behaviorStep !== null) {
        const bq = BEHAVIOR_QUESTIONS[behaviorStep];
        const bKeyMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 };
        const bIdx = bKeyMap[e.key];
        if (bIdx !== undefined && bq?.options[bIdx]) {
          e.preventDefault();
          handleBehaviorPick(bq.options[bIdx]);
        }
        return;
      }
      if (hasSpeedLimit && !speedStarted && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        playTap();
        setSpeedStarted(true);
        return;
      }
      if (!answered) {
        const keyMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = keyMap[e.key.toLowerCase()];
        if (idx !== undefined && shuffledMap[currentIdx]?.[idx]) {
          e.preventDefault();
          handleSelect(shuffledMap[currentIdx][idx].originalIndex);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, behaviorStep, currentIdx, handleBehaviorPick, handleNext, handleSelect, hasSpeedLimit, shuffledMap, speedStarted]);

  if (!q) return null;

  // Quick 3-tap Behavior Check right after Q10 in standard mode (zero right/wrong penalty!)
  if (behaviorStep !== null) {
    const bq = BEHAVIOR_QUESTIONS[behaviorStep];
    return (
      <div className="pop-in quiz-layout">
        <section className="neo-card behavior-step-card" style={{ padding: '22px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <span className="sticker-tag" style={{ background: '#121A18', color: '#4ADEAA' }}>
              ✨ タイプ精密判定（あと{BEHAVIOR_QUESTIONS.length - behaviorStep}タップ）
            </span>
            <span className="mono-font" style={{ fontSize: 12, fontWeight: 900, color: 'var(--ink-muted)' }}>
              {behaviorStep + 1} / {BEHAVIOR_QUESTIONS.length}
            </span>
          </div>
          <div className="bar-track" style={{ height: 8 }}>
            <div
              className="bar-fill"
              style={{
                width: `${((behaviorStep + 1) / BEHAVIOR_QUESTIONS.length) * 100}%`,
                background: 'linear-gradient(90deg, #4ADEAA 0%, #D61F6E 100%)',
              }}
            />
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--pink-text)', marginBottom: 4 }}>
              正解・不正解なし！ふだんのあなたに近いものを1タップ
            </div>
            <h1 style={{ margin: 0, fontSize: 19, lineHeight: 1.45, fontWeight: 900 }}>
              {bq.prompt}
            </h1>
          </div>
          <div className="quiz-options-grid">
            {bq.options.map((opt, idx) => (
              <button
                key={`${bq.id}-${idx}`}
                type="button"
                className="option-btn"
                onClick={() => handleBehaviorPick(opt)}
              >
                <span className="option-key">{idx + 1}</span>
                <span style={{ flex: 1 }}>{opt.label}</span>
              </button>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 2 }}>
            <button
              type="button"
              onClick={handleSkipBehavior}
              style={{
                background: 'none',
                border: 'none',
                padding: '6px 10px',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 800,
                color: 'var(--ink-muted)',
                textDecoration: 'underline',
              }}
            >
              スキップしてすぐ結果を見る →
            </button>
          </div>
        </section>
      </div>
    );
  }

  const currentOptions = shuffledMap[currentIdx];
  const progressPct = ((currentIdx + (answered ? 1 : 0)) / questions.length) * 100;
  const isCorrectNow = selectedOrigIdx === getCorrectOptionIndex(q);
  const urgent = hasSpeedLimit && speedStarted && !answered && timeLeft !== null && timeLeft <= 2.2;

  const displayPrompt = useRelaxedCopy && q.relaxedPrompt ? q.relaxedPrompt : q.prompt;
  const axisMeta = AXES.find((a) => a.key === q.axis);
  const categoryBadgeLabel = hasSpeedLimit
    ? timeAttack
      ? `タイムアタック ${q.timeLimitSec}秒`
      : `${q.timeLimitSec}秒早押しボーナス`
    : mode === 'hard'
      ? `【裏】${axisMeta?.shortLabel ?? '深層トレンド'}`
      : axisMeta
        ? `${axisMeta.emoji} ${axisMeta.shortLabel}`
        : q.badge;
  const correctSoFar = records.filter((r) => r.isCorrect).length;
  const liveBest = Math.max(bestSurvivalStreak, correctSoFar);
  const survivalStageLabel =
    currentIdx < 10 ? 'STAGE 1 SNS・スラング編' : currentIdx < 45 ? 'STAGE 2 推し・トレンド編' : 'STAGE 3 深層ミーム編';
  const modeHeaderLabel =
    mode === 'hard'
      ? '【裏】激ムズ検定'
      : mode === 'daily'
        ? `今日の10問 (${getTodayDateKey().slice(5).replace('-', '/')})`
        : mode === 'survival'
          ? 'Z世代サバイバル'
          : mode === 'news'
            ? '2026ニュース検定'
            : 'ガチZ世代検定';

  const stageClass =
    mode === 'hard'
      ? 'hard-stage'
      : mode === 'survival'
        ? 'survival-stage'
        : mode === 'daily'
          ? 'daily-stage'
          : '';

  return (
    <div className={`pop-in quiz-layout ${stageClass}`}>
      {/* Question Stage */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
        {/* Progress & Streak Bar (Or Survival Hearts HUD!) */}
        {isSurvival ? (
          <div className="neo-card survival-hud-bar" style={{ padding: '13px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="mono-font" style={{ fontSize: 13, fontWeight: 900, color: '#4ADEAA' }}>
                  🔥 Q{currentIdx + 1} / {questions.length}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 900,
                    background: currentIdx >= 40 ? '#D61F6E' : 'rgba(74,222,170,0.18)',
                    color: currentIdx >= 40 ? '#FFFFFF' : '#4ADEAA',
                    border: '1px solid rgba(74,222,170,0.45)',
                    borderRadius: 999,
                    padding: '2px 9px',
                  }}
                >
                  {survivalStageLabel}
                </span>
              </div>

              {/* 3 Hearts Life Meter */}
              <div
                key={heartShakeKey}
                role="status"
                className={heartShakeKey > 0 ? 'heart-shake' : ''}
                aria-label={`残りライフ ${lives} / ${SURVIVAL_MAX_LIVES}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <span className="sr-only">残りライフ {lives} / {SURVIVAL_MAX_LIVES}</span>
                {Array.from({ length: SURVIVAL_MAX_LIVES }).map((_, i) => {
                  const alive = i < lives;
                  return (
                    <Heart
                      key={i}
                      size={21}
                      weight={alive ? 'fill' : 'regular'}
                      color={alive ? '#FF3B8D' : 'rgba(255,255,255,0.28)'}
                      aria-hidden="true"
                    />
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 12.5, fontWeight: 900 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="mono-font" style={{ color: '#FFFFFF' }}>
                  突破 <strong style={{ color: '#4ADEAA', fontSize: 16 }}>{correctSoFar}</strong>問
                </span>
                {streak >= 2 && (
                  <span
                    className="pop-in"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      background: '#D61F6E',
                      color: '#FFFFFF',
                      borderRadius: 999,
                      padding: '2px 8px',
                      fontSize: 11,
                    }}
                  >
                    <Fire size={12} aria-hidden="true" /> {streak}連続
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="mono-font" style={{ color: '#FDE68A', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Trophy size={13} aria-hidden="true" />
                  BEST {liveBest}問
                </span>
                {records.length >= 1 && lives > 0 && (
                  <button
                    type="button"
                    onClick={requestRetireSurvival}
                    style={{
                      background: 'rgba(255,255,255,0.1)',
                      color: '#D6EDE5',
                      border: '1px solid rgba(255,255,255,0.25)',
                      borderRadius: 999,
                      padding: '3px 9px',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                  >
                    <Flag size={11} aria-hidden="true" />
                    <span>終了して結果へ</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="neo-card" style={{ padding: '12px 15px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                fontSize: 13,
                fontWeight: 900,
              }}
            >
              <span className="mono-font" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {mode === 'daily' && <CalendarCheck size={15} color="#0284C7" aria-hidden="true" />}
                {modeHeaderLabel} Q{currentIdx + 1} / {questions.length}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {streak >= 2 && (
                  <span
                    className="sticker-tag pop-in"
                    style={{ background: 'var(--pink-btn)', color: '#fff', fontSize: 11.5, padding: '2px 9px' }}
                  >
                    <Fire size={13} aria-hidden="true" /> {streak}連続正解
                  </span>
                )}
                <span className="mono-font" style={{ color: 'var(--green-text)' }}>
                  正解 {correctSoFar}
                </span>
              </div>
            </div>
            <div
              className="bar-track"
              role="progressbar"
              aria-label="クイズ進捗"
              aria-valuenow={currentIdx + (answered ? 1 : 0)}
              aria-valuemin={0}
              aria-valuemax={questions.length}
              style={{ height: 10 }}
            >
              <div
                className="bar-fill"
                style={{
                  width: `${progressPct}%`,
                  background:
                    mode === 'hard'
                      ? '#A855F7'
                      : mode === 'daily'
                        ? '#0284C7'
                        : 'var(--lime)',
                }}
              />
            </div>
          </div>
        )}

        {/* Question Card */}
        <section key={q.id} className="neo-card question-enter" style={{ padding: '22px 20px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <span
              className="sticker-tag"
              style={{
                background: hasSpeedLimit
                  ? '#FDE68A'
                  : mode === 'hard'
                    ? '#7C3AED'
                    : mode === 'daily'
                      ? '#0284C7'
                      : mode === 'survival'
                        ? '#D61F6E'
                        : 'var(--lime)',
                color:
                  !hasSpeedLimit && (mode === 'hard' || mode === 'daily' || mode === 'survival')
                    ? '#FFFFFF'
                    : '#121A18',
              }}
            >
              {hasSpeedLimit && <Lightning size={13} weight="fill" aria-hidden="true" />}
              {categoryBadgeLabel}
            </span>
            {q.rankLabel && q.rankLabel !== categoryBadgeLabel && (
              <span className="sticker-tag" style={{ background: '#FFFFFF', color: '#121A18', fontSize: 11.5 }}>
                {q.rankLabel}
              </span>
            )}
          </div>

          {hasSpeedLimit && !speedStarted ? (
            <div
              style={{
                background: '#121A18',
                color: '#FFFFFF',
                borderRadius: 18,
                padding: '26px 18px',
                textAlign: 'center',
                marginTop: 6,
                border: '2px solid rgba(74,222,170,0.28)',
              }}
            >
              <div
                className="mono-font"
                style={{
                  display: 'inline-block',
                  background: '#D61F6E',
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: 900,
                  padding: '3px 11px',
                  borderRadius: 999,
                  marginBottom: 10,
                }}
              >
                {isSurvival ? `SPEED BOSS Q${currentIdx + 1}` : `FINAL Q${currentIdx + 1} / ${questions.length}`}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                <Timer size={34} color="#FDE68A" aria-hidden="true" />
              </div>
              <h1 className="display-font" style={{ margin: '0 0 8px', fontSize: 21, color: '#4ADEAA' }}>
                {isSurvival ? '早押しボス問題！' : 'ラスト1問・早押しボーナス！'}
              </h1>
              <p style={{ margin: '0 0 18px', fontSize: 13.5, lineHeight: 1.65, fontWeight: 700, color: '#D6EDE5' }}>
                この最終問題だけ制限時間 <strong className="mono-font" style={{ color: '#FDE68A', fontSize: 16 }}>{q.timeLimitSec}秒</strong> の早押しを選べます！
                <br />
                素早く正解すると純度＋2%ボーナス。ゆっくり解くこともできます。
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 340, margin: '0 auto' }}>
                <button
                  type="button"
                  className="neo-btn"
                  onClick={() => {
                    playTap();
                    trackEvent('quiz_speed_boss_accept', { quiz_mode: mode });
                    setSpeedStarted(true);
                  }}
                >
                  <Play size={18} weight="fill" aria-hidden="true" />
                  <span>{q.timeLimitSec}秒早押しに挑戦する！</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    trackEvent('quiz_speed_boss_relaxed', { quiz_mode: mode });
                    setSkipSpeedTimer(true);
                  }}
                  style={{
                    minHeight: 44,
                    padding: '10px 14px',
                    borderRadius: 14,
                    background: 'rgba(255,255,255,0.08)',
                    border: '2px solid rgba(255,255,255,0.34)',
                    color: '#ECFDF5',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <HourglassLow size={16} aria-hidden="true" />
                  <span>時間制限なしでじっくり解く</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {hasSpeedLimit && (
                <div
                  className={urgent ? 'pulse-urgent' : ''}
                  style={{
                    background: answered ? (timedOut ? '#BE185D' : '#121A18') : urgent ? '#BE185D' : '#121A18',
                    color: '#FFFFFF',
                    borderRadius: 14,
                    padding: '9px 12px',
                    marginBottom: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 6,
                      fontWeight: 900,
                      fontSize: 12.5,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Timer size={15} aria-hidden="true" />
                      {answered
                        ? timedOut
                          ? 'タイムアップ！'
                          : isCorrectNow && (answeredRemaining ?? 0) >= 2.5
                            ? '神速ボーナス +2% 獲得！'
                            : '早押し回答完了'
                        : '残り時間'}
                    </span>
                    <span className="mono-font" style={{ fontSize: 16, color: urgent ? '#FFFFFF' : '#4ADEAA' }}>
                      {answered
                        ? timedOut
                          ? '0.0s'
                          : `残 ${(answeredRemaining ?? 0).toFixed(1)}s`
                        : `${(timeLeft ?? q.timeLimitSec ?? 0).toFixed(1)}s`}
                    </span>
                  </div>
                  <div className="bar-track" style={{ height: 8, background: '#263833' }}>
                    <div
                      className="bar-fill"
                      style={{
                        width: `${(((answered ? answeredRemaining ?? 0 : timeLeft ?? 0) / (q.timeLimitSec ?? 1)) * 100)}%`,
                        background: urgent ? '#FDE68A' : '#4ADEAA',
                        transition: 'width 0.08s linear',
                      }}
                    />
                  </div>
                </div>
              )}

              <h1 style={{ margin: '0 0 6px', fontSize: 18.5, lineHeight: 1.5, fontWeight: 900 }}>
                {displayPrompt}
              </h1>
              {q.subPrompt && !relaxedMode && (
                <p style={{ margin: '0 0 10px', fontSize: 12.5, fontWeight: 800, color: 'var(--pink-text)' }}>
                  {q.subPrompt}
                </p>
              )}

              {/* Compact 2x2 grid when all 4 options are short so C & D NEVER fall off mobile screen! */}
              <div
                className={`quiz-options-grid ${currentOptions.every((o) => o.text.length <= 15) ? 'compact-2x2' : ''}`}
                style={{ marginTop: 12 }}
              >
                {currentOptions.map((opt, idx) => {
                  const isThisCorrect = opt.originalIndex === getCorrectOptionIndex(q);
                  const isThisSelected = opt.originalIndex === selectedOrigIdx;

                  let cls = 'option-btn';
                  if (answered) {
                    if (isThisCorrect) cls += ' correct';
                    else if (isThisSelected) cls += ' wrong';
                    else cls += ' dimmed';
                  }

                  return (
                    <button
                      type="button"
                      key={`${q.id}-${opt.originalIndex}`}
                      className={cls}
                      disabled={answered}
                      onClick={() => handleSelect(opt.originalIndex)}
                    >
                      <span
                        className="option-key"
                        style={
                          answered && isThisCorrect
                            ? { background: '#047857', color: '#fff', borderColor: '#047857' }
                            : answered && isThisSelected
                              ? { background: 'var(--pink-btn)', color: '#fff', borderColor: 'var(--pink-btn)' }
                              : undefined
                        }
                      >
                        {KEYS[idx]}
                      </span>
                      <span style={{ flex: 1 }}>{opt.text}</span>
                      {answered && isThisCorrect && (
                        <span
                          className="option-result-badge"
                          style={{
                            color: '#047857',
                            background: '#FFFFFF',
                            border: '1.5px solid #047857',
                          }}
                        >
                          ✓ 正解
                        </span>
                      )}
                      {answered && isThisSelected && !isThisCorrect && (
                        <span
                          className="option-result-badge"
                          style={{
                            color: '#D61F6E',
                            background: '#FFFFFF',
                            border: '1.5px solid #D61F6E',
                          }}
                        >
                          ✕ 選択
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* CENTERED INLINE FEEDBACK: Appears smoothly right underneath the options! */}
      {answered && (
        <div ref={feedbackRef} aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section className="neo-card feedback-reveal">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {isCorrectNow ? (
                    <CheckCircle size={25} color="#10B981" aria-hidden="true" />
                  ) : (
                    <XCircle size={25} color="#FF3B8D" aria-hidden="true" />
                  )}
                  <div style={{ fontSize: 18, fontWeight: 900 }}>
                    {survivalEnded
                      ? '💔 ライフ0！サバイバル終了'
                      : timedOut
                        ? 'タイムアップ！'
                        : isCorrectNow
                          ? '正解！！'
                          : isSurvival
                            ? `不正解…！（残りライフ ${lives}）`
                            : '不正解…！'}
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: '#121A18',
                  color: isCorrectNow ? '#4ADEAA' : '#FDE68A',
                  borderRadius: 12,
                  padding: '9px 12px',
                  fontSize: 13.5,
                  fontWeight: 800,
                  lineHeight: 1.5,
                  marginBottom: 12,
                }}
              >
                {isCorrectNow
                  ? useRelaxedCopy
                    ? q.roastCorrect
                        .replace(/(?:7|8|9|10)秒以内に[^！。!]*[！。!]?/g, 'バッチリ正解！')
                        .replace(/神速回答/g, 'ナイス正解')
                    : q.roastCorrect
                  : q.roastWrong}
              </div>

              {/* Explanation + Verified Official Site / Video Link Button */}
              <div
                className="soft-panel"
                style={{
                  marginBottom: 11,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--ink-muted)' }}>
                  💡 解説：{q.trendName}
                </div>
                <p className="body-copy" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65 }}>
                  {q.explanation}
                </p>
                {q.linkUrl && (
                  <a
                    href={q.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="explain-link-btn"
                    onClick={() => {
                      playTap();
                      trackEvent('quiz_explain_link_click', { clicked_link_q: q.id, link_kind: q.linkKind });
                    }}
                  >
                    {q.linkKind === 'video' ? (
                      <PlayCircle size={17} aria-hidden="true" />
                    ) : q.linkKind === 'tiktok' ? (
                      <Sparkle size={16} aria-hidden="true" />
                    ) : q.linkKind === 'survey' ? (
                      <ChartBar size={16} aria-hidden="true" />
                    ) : (
                      <Globe size={16} aria-hidden="true" />
                    )}
                    <span style={{ flex: 1 }}>{q.linkLabel}</span>
                    <ArrowSquareOut size={15} aria-hidden="true" />
                  </a>
                )}
                {matchedDictEntry && (
                  <button
                    type="button"
                    className="explain-link-btn"
                    style={{ width: '100%', textAlign: 'left', cursor: 'pointer' }}
                    onClick={() => {
                      playTap();
                      trackEvent('quiz_quick_dict_open', { dict_q_id: q.id });
                      setDictLookupOpen(true);
                    }}
                  >
                    <BookOpen size={16} aria-hidden="true" />
                    <span style={{ flex: 1 }}>
                      ワード辞典で「{matchedDictEntry.word}」の詳しい解説を見る（進捗そのまま）
                    </span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Accurate survey comparison bar OR Official Survey Citation */}
              {typeof q.genZRate === 'number' && typeof q.olderRate === 'number' && typeof q.gapPt === 'number' ? (
                <div className="soft-panel">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 8,
                      fontSize: 12.5,
                      fontWeight: 900,
                    }}
                  >
                    <span>「流行った」回答率：{q.trendName}</span>
                    <span
                      className="mono-font"
                      style={{
                        background: q.gapPt >= 15 ? 'var(--pink-btn)' : q.gapPt >= 8 ? '#141414' : 'var(--card-bg)',
                        color: q.gapPt >= 8 ? '#fff' : 'var(--ink-muted)',
                        border: q.gapPt >= 8 ? 'none' : '1px solid var(--ink-muted)',
                        padding: '2px 9px',
                        borderRadius: 999,
                        fontSize: 11.5,
                      }}
                    >
                      {q.gapPt >= 8
                        ? `世代差 +${q.gapPt}pt`
                        : q.gapPt < 0
                          ? `上世代が+${Math.abs(q.gapPt).toFixed(1)}pt高め`
                          : `差 +${q.gapPt}pt（小差）`}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginBottom: 3 }}>
                        <span>Z世代（17〜28歳・412名）</span>
                        <span className="mono-font" style={{ color: 'var(--green-text)' }}>{q.genZRate}%</span>
                      </div>
                      <div className="bar-track" style={{ height: 10 }}>
                        <div className="bar-fill" style={{ width: `${Math.min(100, q.genZRate)}%`, background: '#10B981' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginBottom: 3 }}>
                        <span>上世代（29〜59歳・702名）</span>
                        <span className="mono-font" style={{ color: 'var(--ink-muted)' }}>{q.olderRate}%</span>
                      </div>
                      <div className="bar-track" style={{ height: 10 }}>
                        <div className="bar-fill" style={{ width: `${Math.min(100, q.olderRate)}%`, background: '#94A3B8' }} />
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)', textAlign: 'right', fontWeight: 700 }}>
                      出典：{q.sourceOrg}（0〜100%実尺表示）
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="soft-panel"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 12,
                    fontWeight: 800,
                    color: 'var(--ink-muted)',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ChartBar size={15} aria-hidden="true" />
                    <span>出典：{q.sourceOrg}</span>
                  </span>
                  <span className="mono-font" style={{ color: 'var(--pink-text)', fontWeight: 900 }}>
                    {q.rankLabel}
                  </span>
                </div>
              )}
            </section>
        </div>
      )}

      {/* FIXED BOTTOM NEXT BAR — portaled to body so ancestor transforms NEVER break position:fixed! */}
      {answered &&
        typeof document !== 'undefined' &&
        createPortal(
          <div ref={nextCtaRef} className="quiz-fixed-next-bar">
            <div className="quiz-fixed-next-inner">
              <button
                ref={nextBtnRef}
                type="button"
                className={`neo-btn ${survivalEnded ? 'neo-btn-pink' : ''}`}
                onClick={handleNext}
              >
                <span>
                  {survivalEnded
                    ? `🔥 ${correctSoFar}問突破の結果＆カードを見る！`
                    : currentIdx + 1 >= questions.length
                      ? '結果とカードを見る！'
                      : isSurvival
                        ? `次の問題へ（Q${currentIdx + 2}・残り❤️${lives}）`
                        : `次の問題へ（Q${currentIdx + 2}/${questions.length}）`}
                </span>
                <ArrowRight size={19} aria-hidden="true" />
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Non-destructive Word Dictionary Quick-Lookup Modal (preserves mid-quiz progress!) */}
      <Modal
        open={dictLookupOpen && Boolean(matchedDictEntry)}
        onClose={() => setDictLookupOpen(false)}
        ariaLabelledBy="quiz-dict-lookup-title"
        maxWidth={460}
      >
        {matchedDictEntry && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="sticker-tag" style={{ background: '#121A18', color: '#4ADEAA', fontSize: 11.5 }}>
                📖 2026ワード辞典・クイック参照
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 36, minWidth: 36, padding: 6 }}
                onClick={() => setDictLookupOpen(false)}
                aria-label="閉じる"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--pink-text)', marginBottom: 3 }}>
                {matchedDictEntry.department}
              </div>
              <h2 id="quiz-dict-lookup-title" className="display-font" style={{ margin: 0, fontSize: 21 }}>
                {matchedDictEntry.word}
              </h2>
            </div>
            <div className="soft-panel">
              <p className="body-copy" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.7 }}>
                {matchedDictEntry.meaning}
              </p>
            </div>
            <button
              type="button"
              className="neo-btn neo-btn-sm"
              onClick={() => {
                playTap();
                setDictLookupOpen(false);
              }}
            >
              クイズに戻る
            </button>
          </div>
        )}
      </Modal>

      {/* Confirmation Modal for Early Survival Retire */}
      <Modal
        open={retireModalOpen}
        onClose={() => setRetireModalOpen(false)}
        ariaLabelledBy="retire-survival-title"
      >
        <h2 id="retire-survival-title" style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 900 }}>
          ここでサバイバルを終了しますか？
        </h2>
        <p className="body-copy" style={{ margin: '0 0 16px', fontSize: 13.5 }}>
          現在の突破記録（<strong>{correctSoFar}問</strong>）で結果と免許証を発行します。
          <br />
          ※ライフがまだ <strong>{lives}</strong> 残っています（最後まで挑むと完走ボーナス +10 Z-PT）。
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          <button
            type="button"
            className="neo-btn neo-btn-sm"
            onClick={() => {
              playTap();
              setRetireModalOpen(false);
            }}
          >
            挑戦を続ける
          </button>
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            onClick={confirmRetireSurvival}
          >
            終了して結果へ
          </button>
        </div>
      </Modal>
    </div>
  );
};
