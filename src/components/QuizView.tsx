import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Play, Timer, XCircle, Zap } from 'lucide-react';
import { QuizQuestion } from '../data/questions';
import { AnswerRecord } from '../utils/scoring';
import { playCorrect, playTap, playTick, playWrong } from '../utils/sound';

interface QuizViewProps {
  questions: QuizQuestion[];
  mode: 'standard' | 'hard';
  relaxedMode: boolean;
  onProgressChange?: (inProgress: boolean) => void;
  onFinish: (records: AnswerRecord[]) => void;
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

export const QuizView: React.FC<QuizViewProps> = ({
  questions,
  mode,
  relaxedMode,
  onProgressChange,
  onFinish,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [selectedOrigIdx, setSelectedOrigIdx] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [streak, setStreak] = useState(0);

  // Speed question state (ready gate prevents unfair countdown before reading!)
  const [speedStarted, setSpeedStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [answeredRemaining, setAnsweredRemaining] = useState<number | null>(null);

  const lockForIdxRef = useRef<number>(-1);
  const finishedRef = useRef(false);
  const deadlineRef = useRef<number | null>(null);
  const lastWholeSecRef = useRef<number>(999);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

  const q = questions[currentIdx];

  const shuffledMap = useMemo(() => {
    return questions.map((item) => shuffleOptions(item.options));
  }, [questions]);

  useEffect(() => {
    onProgressChange?.(records.length > 0 || currentIdx > 0);
  }, [records.length, currentIdx, onProgressChange]);

  const hasSpeedLimit = Boolean(q?.timeLimitSec && !relaxedMode);
  const answered = selectedOrigIdx !== null || timedOut;

  // Drift-free real-time countdown using performance.now()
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
        playWrong();
        setRecords((prev) => [
          ...prev,
          { question: q, selectedIndex: -1, isCorrect: false, timeRemaining: 0 },
        ]);
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [q, hasSpeedLimit, speedStarted, answered, currentIdx]);

  // Smooth scroll to feedback card on answer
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
      const isCorrect = origIdx === q.correctIndex;

      if (isCorrect) {
        playCorrect();
        setStreak((s) => s + 1);
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (!reduced) {
          import('canvas-confetti')
            .then((mod) => {
              mod.default({
                particleCount: 22,
                spread: 52,
                startVelocity: 24,
                origin: { y: 0.65 },
                colors: ['#C8FF2E', '#00D4FF', '#FFE600'],
                disableForReducedMotion: true,
              });
            })
            .catch(() => {});
        }
      } else {
        playWrong();
        setStreak(0);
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
    [q, answered, currentIdx, hasSpeedLimit, speedStarted]
  );

  const handleNext = useCallback(() => {
    if (!answered) return;
    playTap();
    if (currentIdx + 1 >= questions.length) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onFinish(records);
      return;
    }
    // Synchronously reset state BEFORE moving index (prevents 1-frame answer flash!)
    setSelectedOrigIdx(null);
    setTimedOut(false);
    setSpeedStarted(false);
    setTimeLeft(null);
    setAnsweredRemaining(null);
    deadlineRef.current = null;
    setCurrentIdx((i) => i + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [answered, currentIdx, questions.length, onFinish, records]);

  // Keyboard shortcuts for PC: 1-4 / A-D to answer, Enter / Space for next or start speed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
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
  }, [answered, currentIdx, handleNext, handleSelect, hasSpeedLimit, shuffledMap, speedStarted]);

  if (!q) return null;

  const currentOptions = shuffledMap[currentIdx];
  const progressPct = ((currentIdx + (answered ? 1 : 0)) / questions.length) * 100;
  const isCorrectNow = selectedOrigIdx === q.correctIndex;
  const urgent = hasSpeedLimit && speedStarted && !answered && timeLeft !== null && timeLeft <= 2.2;

  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
      {/* Progress & Streak Bar */}
      <div className="neo-card" style={{ padding: '12px 14px' }}>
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
          <span className="mono-font">
            {mode === 'hard' ? '💀 【裏】激ムズ' : '⚡ ガチ検定'} Q{currentIdx + 1} / {questions.length}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {streak >= 2 && (
              <span
                className="sticker-tag pop-in"
                style={{ background: 'var(--pink-btn)', color: '#fff', fontSize: 11.5, padding: '2px 9px' }}
              >
                <Flame size={12} aria-hidden="true" /> {streak}連続正解！
              </span>
            )}
            <span className="mono-font" style={{ color: 'var(--green-text)' }}>
              正解 {records.filter((r) => r.isCorrect).length}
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
              background: mode === 'hard' ? 'var(--pink-btn)' : 'var(--lime)',
            }}
          />
        </div>
      </div>

      {/* Question Card (Includes fixed-height speed slot to eliminate CLS!) */}
      <section key={q.id} className="neo-card pop-in" style={{ padding: '18px 16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <span
            className="sticker-tag"
            style={{
              background: hasSpeedLimit
                ? '#FFE600'
                : mode === 'hard'
                  ? 'var(--pink-btn)'
                  : 'var(--lime)',
              color: mode === 'hard' && !hasSpeedLimit ? '#FFFFFF' : '#141414',
            }}
          >
            {hasSpeedLimit && <Zap size={12} aria-hidden="true" />}
            {q.badge}
          </span>
          <span className="sticker-tag" style={{ background: '#FFFDF5', fontSize: 11.5 }}>
            {q.rankLabel}
          </span>
        </div>

        {/* Speed Question Ready Gate — Fair, zero surprise timeouts! */}
        {hasSpeedLimit && !speedStarted ? (
          <div
            style={{
              background: '#141414',
              color: '#FFFFFF',
              borderRadius: 18,
              padding: '22px 16px',
              textAlign: 'center',
              marginTop: 6,
            }}
          >
            <div style={{ fontSize: 34, marginBottom: 6 }} aria-hidden="true">
              ⚡
            </div>
            <h1 className="display-font" style={{ margin: '0 0 8px', fontSize: 22, color: '#C8FF2E' }}>
              ドパガキ早押しチャレンジ！
            </h1>
            <p style={{ margin: '0 0 16px', fontSize: 13.5, lineHeight: 1.6, fontWeight: 700, color: '#EAEAEA' }}>
              制限時間は <strong className="mono-font" style={{ color: '#FFE600', fontSize: 16 }}>{q.timeLimitSec}秒</strong>！
              <br />
              残り2.5秒以上で正解すると<strong>神速ボーナス +2%</strong>！
            </p>
            <button
              type="button"
              className="neo-btn btn-sheen"
              onClick={() => {
                playTap();
                setSpeedStarted(true);
              }}
            >
              <Play size={18} aria-hidden="true" />
              <span>準備OK！問題を表示してスタート</span>
            </button>
          </div>
        ) : (
          <>
            {/* Fixed-height Speed Timer Slot (stays visible after answering -> CLS = 0!) */}
            {hasSpeedLimit && (
              <div
                className={urgent ? 'pulse-urgent' : ''}
                style={{
                  background: answered
                    ? timedOut
                      ? '#B8005A'
                      : '#141414'
                    : urgent
                      ? '#B8005A'
                      : '#141414',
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
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Timer size={15} aria-hidden="true" />
                    {answered
                      ? timedOut
                        ? '⏱️ タイムアップ！'
                        : isCorrectNow && (answeredRemaining ?? 0) >= 2.5
                          ? '⚡ 神速ボーナス +2% 獲得！'
                          : '⚡ 早押し回答完了！'
                      : '残り時間'}
                  </span>
                  <span className="mono-font" style={{ fontSize: 16, color: urgent ? '#FFFFFF' : '#C8FF2E' }}>
                    {answered
                      ? timedOut
                        ? '0.0s'
                        : `残 ${(answeredRemaining ?? 0).toFixed(1)}s`
                      : `${(timeLeft ?? q.timeLimitSec ?? 0).toFixed(1)}s`}
                  </span>
                </div>
                <div className="bar-track" style={{ height: 8, background: '#333' }}>
                  <div
                    className="bar-fill"
                    style={{
                      width: `${(((answered ? answeredRemaining ?? 0 : timeLeft ?? 0) / (q.timeLimitSec ?? 1)) * 100)}%`,
                      background: urgent ? '#FFE600' : '#C8FF2E',
                      transition: 'width 0.08s linear',
                    }}
                  />
                </div>
              </div>
            )}

            <h1
              style={{
                margin: '0 0 6px',
                fontSize: 18,
                lineHeight: 1.5,
                fontWeight: 900,
              }}
            >
              {q.prompt}
            </h1>
            {q.subPrompt && !relaxedMode && (
              <p style={{ margin: '0 0 10px', fontSize: 12.5, fontWeight: 800, color: 'var(--pink-text)' }}>
                {q.subPrompt}
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
              {currentOptions.map((opt, idx) => {
                const isThisCorrect = opt.originalIndex === q.correctIndex;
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
                    key={opt.originalIndex}
                    className={cls}
                    disabled={answered}
                    onClick={() => handleSelect(opt.originalIndex)}
                  >
                    <span
                      className="option-key"
                      style={
                        answered && isThisCorrect
                          ? { background: '#007A33', color: '#fff', borderColor: '#007A33' }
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
                        style={{
                          flexShrink: 0,
                          fontSize: 11.5,
                          fontWeight: 900,
                          color: 'var(--green-text)',
                          background: '#FFFFFF',
                          border: '1.5px solid var(--green-text)',
                          borderRadius: 999,
                          padding: '2px 8px',
                        }}
                      >
                        ✓ 正解
                      </span>
                    )}
                    {answered && isThisSelected && !isThisCorrect && (
                      <span
                        style={{
                          flexShrink: 0,
                          fontSize: 11.5,
                          fontWeight: 900,
                          color: 'var(--pink-btn)',
                          background: '#FFFFFF',
                          border: '1.5px solid var(--pink-btn)',
                          borderRadius: 999,
                          padding: '2px 8px',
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

      {/* Instant Feedback & Real Generation Gap Comparison */}
      {answered && (
        <div ref={feedbackRef} aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section
            className="neo-card pop-in"
            style={{
              background: isCorrectNow ? '#F2FFE0' : '#FFF0F6',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              {isCorrectNow ? (
                <CheckCircle2 size={24} color="#007A33" strokeWidth={2.8} aria-hidden="true" />
              ) : (
                <XCircle size={24} color="#C80064" strokeWidth={2.8} aria-hidden="true" />
              )}
              <div style={{ fontSize: 17.5, fontWeight: 900 }}>
                {timedOut
                  ? '⏱️ タイムアップ！ドパガキ耐性不足…！'
                  : isCorrectNow
                    ? '正解！！'
                    : '不正解…！'}
              </div>
            </div>

            <div
              style={{
                background: '#141414',
                color: isCorrectNow ? '#C8FF2E' : '#FFE600',
                borderRadius: 12,
                padding: '9px 12px',
                fontSize: 13.5,
                fontWeight: 800,
                lineHeight: 1.5,
                marginBottom: 12,
              }}
            >
              💬 {isCorrectNow ? q.roastCorrect : q.roastWrong}
            </div>

            {/* Clean Soft-Bordered Data Panel (Accurate 50% scale explicitly labeled!) */}
            <div className="soft-panel" style={{ background: '#FFFFFF', marginBottom: 12 }}>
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
                <span>📊 公式データ：{q.trendName}</span>
                <span
                  className="mono-font"
                  style={{
                    background: q.gapPt >= 15 ? 'var(--pink-btn)' : '#141414',
                    color: '#fff',
                    padding: '2px 9px',
                    borderRadius: 999,
                    fontSize: 11.5,
                  }}
                >
                  世代差 {q.gapPt >= 0 ? `+${q.gapPt}` : q.gapPt}pt
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginBottom: 3 }}>
                    <span>Z世代（17〜28歳）</span>
                    <span className="mono-font" style={{ color: 'var(--green-text)' }}>{q.genZRate}%</span>
                  </div>
                  <div className="bar-track" style={{ height: 10 }}>
                    <div className="bar-fill" style={{ width: `${Math.min(100, q.genZRate * 2)}%`, background: '#00C853' }} />
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800, marginBottom: 3 }}>
                    <span>上世代（29〜59歳）</span>
                    <span className="mono-font" style={{ color: 'var(--ink-muted)' }}>{q.olderRate}%</span>
                  </div>
                  <div className="bar-track" style={{ height: 10 }}>
                    <div className="bar-fill" style={{ width: `${Math.min(100, q.olderRate * 2)}%`, background: '#94A3B8' }} />
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', textAlign: 'right', fontWeight: 700 }}>
                  ※見やすさのためバーは50%を最大幅として拡大表示
                </div>
              </div>
            </div>

            <p className="body-copy" style={{ margin: 0 }}>
              {q.explanation}
            </p>
          </section>

          {/* Thumb-friendly Sticky Next Button */}
          <div className="sticky-cta" style={{ marginTop: 0 }}>
            <button type="button" className="neo-btn btn-sheen" onClick={handleNext}>
              <span>
                {currentIdx + 1 >= questions.length
                  ? '🪪 Z世代免許証＆レシートを発行する！'
                  : `次の問題へ（Q${currentIdx + 2}/${questions.length}）`}
              </span>
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
