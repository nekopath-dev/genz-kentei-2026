import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Timer, XCircle, Zap } from 'lucide-react';
import { QuizQuestion } from '../data/questions';
import { AnswerRecord } from '../utils/scoring';
import { playCorrect, playTap, playTick, playWrong } from '../utils/sound';

interface QuizViewProps {
  questions: QuizQuestion[];
  mode: 'standard' | 'hard';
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

export const QuizView: React.FC<QuizViewProps> = ({ questions, mode, onFinish }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [selectedOrigIdx, setSelectedOrigIdx] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const q = questions[currentIdx];
  const answered = selectedOrigIdx !== null || timedOut;

  // Shuffle options once per question mount
  const shuffledMap = useMemo(() => {
    return questions.map((item) => shuffleOptions(item.options));
  }, [questions]);

  const currentOptions = shuffledMap[currentIdx];
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedOrigIdx(null);
    setTimedOut(false);
    if (q.timeLimitSec) {
      setTimeLeft(q.timeLimitSec);
    } else {
      setTimeLeft(null);
    }
  }, [currentIdx, q.timeLimitSec]);

  useEffect(() => {
    if (answered || timeLeft === null) return;
    if (timeLeft <= 0) {
      setTimedOut(true);
      setStreak(0);
      playWrong();
      setRecords((prev) => [
        ...prev,
        { question: q, selectedIndex: -1, isCorrect: false, timeRemaining: 0 },
      ]);
      return;
    }

    timerRef.current = window.setTimeout(() => {
      const next = Number((timeLeft - 0.1).toFixed(1));
      if (Math.ceil(next) < Math.ceil(timeLeft) && next > 0) {
        playTick(next <= 2);
      }
      setTimeLeft(next);
    }, 100);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, answered, q]);

  const handleSelect = (origIdx: number) => {
    if (answered) return;
    setSelectedOrigIdx(origIdx);
    const isCorrect = origIdx === q.correctIndex;
    if (isCorrect) {
      playCorrect();
      setStreak((s) => s + 1);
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
        timeRemaining: timeLeft ?? undefined,
      },
    ]);
  };

  const handleNext = () => {
    playTap();
    if (currentIdx + 1 >= questions.length) {
      onFinish(records);
    } else {
      setCurrentIdx((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const progressPct = ((currentIdx + (answered ? 1 : 0)) / questions.length) * 100;
  const isCorrectNow = selectedOrigIdx === q.correctIndex;

  return (
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Progress & Streak Bar */}
      <div className="neo-card" style={{ padding: '12px 14px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
            fontSize: 12.5,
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
                style={{ background: '#FF2E93', color: '#fff', fontSize: 11, padding: '2px 8px' }}
              >
                <Flame size={12} /> {streak}連続正解！
              </span>
            )}
            <span className="mono-font" style={{ color: '#009944' }}>
              正解 {records.filter((r) => r.isCorrect).length}
            </span>
          </div>
        </div>
        <div className="bar-track" style={{ height: 11 }}>
          <div
            className="bar-fill"
            style={{
              width: `${progressPct}%`,
              background: mode === 'hard' ? '#FF2E93' : '#C8FF2E',
            }}
          />
        </div>
      </div>

      {/* Speed Question Countdown Banner */}
      {q.timeLimitSec && !answered && timeLeft !== null && (
        <div
          className={timeLeft <= 2 ? 'pulse-urgent' : ''}
          style={{
            background: timeLeft <= 2 ? '#FF2E93' : '#141414',
            color: '#FFFFFF',
            border: '2.5px solid #141414',
            borderRadius: 16,
            padding: '10px 14px',
            boxShadow: '3px 3px 0 #141414',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 6,
              fontWeight: 900,
              fontSize: 13,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Timer size={16} /> ドパガキ集中力チャレンジ！
            </span>
            <span className="mono-font" style={{ fontSize: 17, color: '#C8FF2E' }}>
              {Math.max(0, timeLeft).toFixed(1)}s
            </span>
          </div>
          <div className="bar-track" style={{ height: 9, background: '#333' }}>
            <div
              className="bar-fill"
              style={{
                width: `${(Math.max(0, timeLeft) / q.timeLimitSec) * 100}%`,
                background: timeLeft <= 2 ? '#FFE600' : '#C8FF2E',
                transition: 'width 0.1s linear',
              }}
            />
          </div>
        </div>
      )}

      {/* Question Card */}
      <div key={q.id} className="neo-card pop-in" style={{ padding: '18px 16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <span
            className="sticker-tag"
            style={{
              background: q.timeLimitSec ? '#FFE600' : mode === 'hard' ? '#FF2E93' : '#C8FF2E',
              color: mode === 'hard' && !q.timeLimitSec ? '#fff' : '#141414',
            }}
          >
            {q.timeLimitSec ? <Zap size={12} /> : null}
            {q.badge}
          </span>
          <span
            className="sticker-tag"
            style={{ background: '#FFFDF5', fontSize: 11 }}
          >
            {q.rankLabel}
          </span>
        </div>

        <h2
          style={{
            margin: '0 0 6px',
            fontSize: 18,
            lineHeight: 1.48,
            fontWeight: 900,
          }}
        >
          {q.prompt}
        </h2>
        {q.subPrompt && (
          <p style={{ margin: '0 0 12px', fontSize: 12.5, fontWeight: 700, color: '#FF2E93' }}>
            {q.subPrompt}
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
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
                key={opt.originalIndex}
                className={cls}
                disabled={answered}
                onClick={() => handleSelect(opt.originalIndex)}
              >
                <span
                  className="option-key"
                  style={
                    answered && isThisCorrect
                      ? { background: '#00C853', color: '#fff', borderColor: '#009944' }
                      : answered && isThisSelected
                        ? { background: '#FF2E93', color: '#fff', borderColor: '#FF2E93' }
                        : undefined
                  }
                >
                  {KEYS[idx]}
                </span>
                <span style={{ flex: 1 }}>{opt.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Instant Feedback & Real Generation Gap Comparison */}
      {answered && (
        <div
          className="neo-card pop-in"
          style={{
            background: isCorrectNow ? '#F2FFE0' : '#FFF0F6',
            borderColor: '#141414',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            {isCorrectNow ? (
              <CheckCircle2 size={24} color="#009944" strokeWidth={2.8} />
            ) : (
              <XCircle size={24} color="#FF2E93" strokeWidth={2.8} />
            )}
            <div style={{ fontSize: 17, fontWeight: 900 }}>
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
              padding: '8px 12px',
              fontSize: 13,
              fontWeight: 800,
              marginBottom: 12,
            }}
          >
            💬 {isCorrectNow ? q.roastCorrect : q.roastWrong}
          </div>

          {/* Live Z世代 vs 上世代 Comparison Bar */}
          <div
            style={{
              background: '#FFFFFF',
              border: '2px solid #141414',
              borderRadius: 14,
              padding: '11px 12px',
              marginBottom: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              <span>📊 公式データ：{q.trendName}</span>
              <span
                className="mono-font"
                style={{
                  background: q.gapPt >= 15 ? '#FF2E93' : '#141414',
                  color: '#fff',
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontSize: 11,
                }}
              >
                世代間ギャップ {q.gapPt >= 0 ? `+${q.gapPt}` : q.gapPt}pt
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 800, marginBottom: 3 }}>
                  <span>Z世代（17〜28歳）</span>
                  <span className="mono-font" style={{ color: '#009944' }}>{q.genZRate}%</span>
                </div>
                <div className="bar-track" style={{ height: 10 }}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, q.genZRate * 2)}%`, background: '#00C853' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 800, marginBottom: 3 }}>
                  <span>上世代（29〜59歳）</span>
                  <span className="mono-font" style={{ color: '#666' }}>{q.olderRate}%</span>
                </div>
                <div className="bar-track" style={{ height: 10 }}>
                  <div className="bar-fill" style={{ width: `${Math.min(100, q.olderRate * 2)}%`, background: '#94A3B8' }} />
                </div>
              </div>
            </div>
          </div>

          <p style={{ margin: '0 0 14px', fontSize: 13.5, lineHeight: 1.65, fontWeight: 700 }}>
            {q.explanation}
          </p>

          <button className="neo-btn" onClick={handleNext}>
            <span>
              {currentIdx + 1 >= questions.length
                ? '🪪 Z世代免許証＆レシートを発行する！'
                : `次の問題へ（Q${currentIdx + 2}/${questions.length}）`}
            </span>
            <ArrowRight size={19} />
          </button>
        </div>
      )}
    </div>
  );
};
