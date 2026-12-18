import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { QUIZ_QUESTIONS } from './data/questions';
import { TOP30_RANKING } from './data/rankings';
import {
  AnswerRecord,
  ChallengeData,
  DiagnosisResult,
  evaluateQuiz,
  evaluateTop30,
  parseChallengeFromUrl,
} from './utils/scoring';
import { playTap, setSoundMuted } from './utils/sound';
import {
  isAllModesMastered,
  loadLastResult,
  loadMasteryBook,
  loadNickname,
  loadRelaxedMode,
  loadSoundMuted,
  MasteryBook,
  PlayMode,
  recordModeClear,
  saveLastResult,
  saveNickname,
  saveRelaxedMode,
  saveSoundMuted,
} from './utils/storage';
import { HomeView } from './components/HomeView';
import { QuizView } from './components/QuizView';

const Top30CheckerView = lazy(() =>
  import('./components/Top30CheckerView').then((m) => ({ default: m.Top30CheckerView }))
);
const ResultView = lazy(() =>
  import('./components/ResultView').then((m) => ({ default: m.ResultView }))
);
const DictionaryView = lazy(() =>
  import('./components/DictionaryView').then((m) => ({ default: m.DictionaryView }))
);

type Screen = 'home' | 'quiz' | 'top30' | 'result' | 'dictionary';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('home');
  const [quizMode, setQuizMode] = useState<'standard' | 'hard'>('standard');
  const [sessionId, setSessionId] = useState(1);
  const [nickname, setNickname] = useState(() => loadNickname());
  const [muted, setMuted] = useState(() => {
    const initial = loadSoundMuted();
    setSoundMuted(initial);
    return initial;
  });
  const [relaxedMode, setRelaxedMode] = useState(() => loadRelaxedMode());
  const [tickerPaused, setTickerPaused] = useState(false);
  const [mastery, setMastery] = useState<MasteryBook>(() => loadMasteryBook());
  const [result, setResult] = useState<DiagnosisResult | null>(() => loadLastResult());
  const [prevScreenBeforeDict, setPrevScreenBeforeDict] = useState<Screen>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<ChallengeData | null>(null);
  const [inProgress, setInProgress] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setChallenge(parseChallengeFromUrl());
  }, []);

  // History API sync so mobile swipe-back navigates cleanly inside app
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const target = (e.state?.screen as Screen | undefined) ?? 'home';
      setConfirmExitOpen(false);
      setInProgress(false);
      setScreen(target === 'result' && !result ? 'home' : target);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [result]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigateTo = useCallback((next: Screen) => {
    setScreen(next);
    try {
      window.history.pushState({ screen: next }, '');
    } catch {
      // Ignore history restrictions in sandboxed frames
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.setTimeout(() => {
      mainRef.current?.focus({ preventScroll: true });
    }, 30);
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    saveSoundMuted(next);
    if (!next) {
      playTap();
      showToast('🔊 効果音をONにしました！');
    } else {
      showToast('🔇 効果音をミュートにしました');
    }
  };

  const toggleRelaxedMode = () => {
    playTap();
    const next = !relaxedMode;
    setRelaxedMode(next);
    saveRelaxedMode(next);
  };

  const activeQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => q.mode === quizMode);
  }, [quizMode]);

  const startMode = useCallback(
    (mode: PlayMode) => {
      playTap();
      setInProgress(false);
      setSessionId((s) => s + 1);
      if (mode === 'top30') {
        navigateTo('top30');
      } else {
        setQuizMode(mode);
        navigateTo('quiz');
      }
    },
    [navigateTo]
  );

  const handleFinishQuiz = useCallback(
    (records: AnswerRecord[]) => {
      const diagnosed = evaluateQuiz(records, quizMode, nickname);
      setResult(diagnosed);
      saveLastResult(diagnosed);
      setMastery(recordModeClear(diagnosed));
      setInProgress(false);
      navigateTo('result');
    },
    [quizMode, nickname, navigateTo]
  );

  const handleFinishTop30 = useCallback(
    (checked: Set<number>) => {
      playTap();
      const diagnosed = evaluateTop30(checked, nickname);
      setResult(diagnosed);
      saveLastResult(diagnosed);
      setMastery(recordModeClear(diagnosed));
      setInProgress(false);
      navigateTo('result');
    },
    [nickname, navigateTo]
  );

  const handleResultNicknameChange = useCallback((nextName: string) => {
    const trimmed = nextName.slice(0, 14);
    setNickname(trimmed);
    saveNickname(trimmed);
    setResult((prev) => {
      if (!prev) return prev;
      const updated: DiagnosisResult = {
        ...prev,
        nickname: trimmed.trim() || '名無しのZ民',
      };
      saveLastResult(updated);
      return updated;
    });
  }, []);

  const openDictionary = () => {
    playTap();
    setPrevScreenBeforeDict(screen === 'dictionary' ? 'home' : screen);
    navigateTo('dictionary');
  };

  const requestGoHome = () => {
    playTap();
    if ((screen === 'quiz' || screen === 'top30') && inProgress) {
      setConfirmExitOpen(true);
      return;
    }
    setInProgress(false);
    navigateTo('home');
  };

  const confirmGoHome = () => {
    playTap();
    setConfirmExitOpen(false);
    setInProgress(false);
    navigateTo('home');
  };

  const tickerItems = useMemo(() => {
    const list = TOP30_RANKING.slice(0, 14).map((x) => `${x.rank}位 ${x.name} ${x.genZRate}%`);
    return [...list, ...list];
  }, []);

  const allMastered = useMemo(() => isAllModesMastered(mastery), [mastery]);

  return (
    <>
      {/* Home-only Y2K Ticker Tape (Hidden in Quiz to prevent spoilers & visual noise, with WCAG Pause!) */}
      {screen === 'home' && (
        <div className="ticker-wrap">
          <div className={`ticker-track ${tickerPaused ? 'paused' : ''}`} aria-hidden="true">
            {tickerItems.map((text, idx) => (
              <span key={idx} className="ticker-item">
                <span className="ticker-dot">★</span>
                <span>{text}</span>
              </span>
            ))}
          </div>
          <button
            type="button"
            className="ticker-pause-btn"
            aria-label={tickerPaused ? '速報テロップを再生' : '速報テロップを一時停止'}
            aria-pressed={tickerPaused}
            onClick={() => setTickerPaused((p) => !p)}
          >
            {tickerPaused ? <Play size={11} aria-hidden="true" /> : <Pause size={11} aria-hidden="true" />}
          </button>
        </div>
      )}

      <div className="app-shell">
        {/* Semantic Header Landmark */}
        <header className="top-bar">
          <button type="button" className="brand-pill" onClick={requestGoHome}>
            <span className="brand-z" aria-hidden="true">Z</span>
            <span>Z世代検定 2026</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            {/* Hide Dictionary during Quiz/Top30 so users never lose progress or spoil answers */}
            {screen !== 'dictionary' && screen !== 'quiz' && screen !== 'top30' && (
              <button type="button" className="icon-btn" onClick={openDictionary} title="2026トレンド図鑑">
                <BookOpen size={15} aria-hidden="true" />
                <span>図鑑</span>
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              onClick={toggleSound}
              aria-pressed={!muted}
              aria-label={muted ? '効果音をオンにする' : '効果音をミュートにする'}
              style={{ background: muted ? '#FFFFFF' : 'var(--lime)' }}
            >
              {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
              <span>{muted ? '音OFF' : '音ON'}</span>
            </button>
          </div>
        </header>

        {/* Semantic Main Landmark */}
        <main ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
          {screen === 'home' && (
            <HomeView
              challenge={challenge}
              mastery={mastery}
              relaxedMode={relaxedMode}
              onToggleRelaxedMode={toggleRelaxedMode}
              onStartMode={startMode}
              onOpenDictionary={openDictionary}
            />
          )}

          {screen === 'quiz' && (
            <QuizView
              key={`${quizMode}-${sessionId}`}
              questions={activeQuestions}
              mode={quizMode}
              relaxedMode={relaxedMode}
              onProgressChange={setInProgress}
              onFinish={handleFinishQuiz}
            />
          )}

          <Suspense
            fallback={
              <div className="neo-card" style={{ textAlign: 'center', padding: '32px 16px', fontWeight: 800 }}>
                読み込み中…✨
              </div>
            }
          >
            {screen === 'top30' && (
              <Top30CheckerView
                key={`top30-${sessionId}`}
                onProgressChange={setInProgress}
                onComplete={handleFinishTop30}
              />
            )}

            {screen === 'result' && result && (
              <ResultView
                result={result}
                allMastered={allMastered}
                challenge={challenge}
                onNicknameChange={handleResultNicknameChange}
                onReplaySameMode={() => startMode(result.mode)}
                onRetryHome={() => {
                  playTap();
                  navigateTo('home');
                }}
                onTryHard={() => startMode('hard')}
                onTrySameChallengeMode={(m) => startMode(m)}
                onOpenDictionary={openDictionary}
                onToast={showToast}
              />
            )}

            {screen === 'dictionary' && (
              <DictionaryView
                onBack={() => {
                  navigateTo(prevScreenBeforeDict === 'result' && result ? 'result' : 'home');
                }}
              />
            )}
          </Suspense>
        </main>

        {/* Semantic Footer Landmark */}
        <footer className="source-footer">
          <div>
            データ出典：株式会社サイバーエージェント 次世代生活研究所
            <br />
            <a
              href="https://www.cyberagent.co.jp/news/detail/id=34093"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>「Z世代ヒットトレンドランキング2026」</span>
              <ExternalLink size={12} aria-hidden="true" />
              <span className="sr-only">（新しいタブで開く）</span>
            </a>
            （2026年11月調査／全国17〜59歳男女 1,114名）
          </div>
          <div style={{ marginTop: 4 }}>
            ※本サイトは上記公開調査データをもとに制作されたエンタメ検定アプリです。
          </div>
        </footer>
      </div>

      {/* Safe Mid-Quiz Exit Confirmation Modal */}
      {confirmExitOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          onClick={() => setConfirmExitOpen(false)}
        >
          <div className="modal-card pop-in" onClick={(e) => e.stopPropagation()}>
            <h2 id="exit-modal-title" style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 900 }}>
              診断を中断してトップに戻りますか？
            </h2>
            <p className="body-copy" style={{ margin: '0 0 16px', fontSize: 13.5 }}>
              現在までの回答・チェック状況はリセットされます。
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                onClick={() => {
                  playTap();
                  setConfirmExitOpen(false);
                }}
              >
                診断を続ける
              </button>
              <button
                type="button"
                className="neo-btn neo-btn-pink neo-btn-sm"
                onClick={confirmGoHome}
              >
                トップへ戻る
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
};

export default App;
