import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  ExternalLink,
  Home,
  PackageOpen,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from './data/questions';
import { TOP30_RANKING } from './data/rankings';
import { findCardIdByTrendName, TREND_CARDS } from './data/cards';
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
  CollectionState,
  isAllModesMastered,
  loadCollection,
  loadLastResult,
  loadMasteryBook,
  loadNickname,
  loadRelaxedMode,
  loadSoundMuted,
  MasteryBook,
  PlayMode,
  recordModeClear,
  saveCollection,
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
const GachaView = lazy(() =>
  import('./components/GachaView').then((m) => ({ default: m.GachaView }))
);

type Screen = 'home' | 'quiz' | 'top30' | 'gacha' | 'result' | 'dictionary';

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
  const [collection, setCollection] = useState<CollectionState>(() => loadCollection());
  const [unlockedCardsCount, setUnlockedCardsCount] = useState(0);
  const [result, setResult] = useState<DiagnosisResult | null>(() => loadLastResult());
  const [prevScreenBeforeDict, setPrevScreenBeforeDict] = useState<Screen>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<ChallengeData | null>(null);
  const [inProgress, setInProgress] = useState(false);
  const [pendingNav, setPendingNav] = useState<Screen | null>(null);

  const mainRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setChallenge(parseChallengeFromUrl());
  }, []);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const target = (e.state?.screen as Screen | undefined) ?? 'home';
      setPendingNav(null);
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
      // Ignore sandbox history errors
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

  const updateCollection = useCallback((next: CollectionState) => {
    setCollection(next);
    saveCollection(next);
  }, []);

  const handleEquipCard = useCallback((cardId: string | null) => {
    setCollection((prev) => {
      const next = { ...prev, equippedCardId: cardId };
      saveCollection(next);
      return next;
    });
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

  const requestNavigate = useCallback(
    (target: Screen) => {
      playTap();
      if ((screen === 'quiz' || screen === 'top30') && inProgress && target !== screen) {
        setPendingNav(target);
        return;
      }
      if (target === 'dictionary') {
        setPrevScreenBeforeDict(screen === 'dictionary' ? 'home' : screen);
      }
      setInProgress(false);
      navigateTo(target);
    },
    [screen, inProgress, navigateTo]
  );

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

      // Unlock cards for correct answers + award +30 Z-PT!
      const nextOwned = new Set(collection.ownedIds);
      let newlyUnlocked = 0;
      records.forEach((r) => {
        if (!r.isCorrect) return;
        const cid = findCardIdByTrendName(r.question.trendName);
        if (cid && !nextOwned.has(cid)) {
          nextOwned.add(cid);
          newlyUnlocked += 1;
        }
      });
      setUnlockedCardsCount(newlyUnlocked);
      updateCollection({
        ...collection,
        ownedIds: Array.from(nextOwned),
        zPoints: collection.zPoints + 30,
      });

      setInProgress(false);
      navigateTo('result');
    },
    [quizMode, nickname, collection, updateCollection, navigateTo]
  );

  const handleFinishTop30 = useCallback(
    (checked: Set<number>) => {
      playTap();
      const diagnosed = evaluateTop30(checked, nickname);
      setResult(diagnosed);
      saveLastResult(diagnosed);
      setMastery(recordModeClear(diagnosed));

      // Unlock up to 3 random checked cards + award +30 Z-PT!
      const nextOwned = new Set(collection.ownedIds);
      let newlyUnlocked = 0;
      Array.from(checked)
        .slice(0, 5)
        .forEach((idx) => {
          const card = TREND_CARDS[idx];
          if (card && !nextOwned.has(card.id) && newlyUnlocked < 3) {
            nextOwned.add(card.id);
            newlyUnlocked += 1;
          }
        });
      setUnlockedCardsCount(newlyUnlocked);
      updateCollection({
        ...collection,
        ownedIds: Array.from(nextOwned),
        zPoints: collection.zPoints + 30,
      });

      setInProgress(false);
      navigateTo('result');
    },
    [nickname, collection, updateCollection, navigateTo]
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

  const confirmLeave = () => {
    playTap();
    const target = pendingNav ?? 'home';
    setPendingNav(null);
    setInProgress(false);
    if (target === 'quiz') {
      startMode('standard');
    } else {
      navigateTo(target);
    }
  };

  const tickerItems = useMemo(() => {
    const list = TOP30_RANKING.slice(0, 14).map((x) => `${x.rank}位 ${x.name} ${x.genZRate}%`);
    return [...list, ...list];
  }, []);

  const allMastered = useMemo(() => isAllModesMastered(mastery), [mastery]);
  const ownedCount = useMemo(() => new Set(collection.ownedIds).size, [collection.ownedIds]);
  const isPlayingQuiz = screen === 'quiz' || screen === 'top30';

  return (
    <>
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
        {/* Adaptive Header: Mobile compact / PC full navigation bar + status chips */}
        <header className="top-bar">
          <button type="button" className="brand-pill" onClick={() => requestNavigate('home')}>
            <span className="brand-z" aria-hidden="true">Z</span>
            <span>Z世代検定 2026</span>
          </button>

          {/* PC Navigation Tabs (>= 900px) */}
          <nav className="pc-nav-tabs" aria-label="メインナビゲーション">
            <button
              type="button"
              className={`pc-nav-tab ${screen === 'home' ? 'active' : ''}`}
              onClick={() => requestNavigate('home')}
            >
              <Home size={15} aria-hidden="true" />
              <span>ホーム</span>
            </button>
            <button
              type="button"
              className={`pc-nav-tab ${screen === 'quiz' || screen === 'top30' ? 'active' : ''}`}
              onClick={() => {
                if (screen === 'quiz' && inProgress) return;
                startMode('standard');
              }}
            >
              <Zap size={15} aria-hidden="true" />
              <span>ガチ検定</span>
            </button>
            <button
              type="button"
              className={`pc-nav-tab ${screen === 'gacha' ? 'active' : ''}`}
              onClick={() => requestNavigate('gacha')}
            >
              <PackageOpen size={15} aria-hidden="true" />
              <span>トレンドガチャ</span>
            </button>
            {!isPlayingQuiz && (
              <button
                type="button"
                className={`pc-nav-tab ${screen === 'dictionary' ? 'active' : ''}`}
                onClick={() => requestNavigate('dictionary')}
              >
                <BookOpen size={15} aria-hidden="true" />
                <span>トレカ図鑑 ({ownedCount}/{TREND_CARDS.length})</span>
              </button>
            )}
          </nav>

          {/* Right Status & Sound Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="status-chip hide-xs"
              onClick={() => requestNavigate('gacha')}
              title="トレンドガチャで使えるZ-PT"
            >
              <Coins size={14} color="#B87A00" aria-hidden="true" />
              <span>{collection.zPoints} PT</span>
            </button>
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

        {/* Main Stage */}
        <main ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
          {screen === 'home' && (
            <HomeView
              challenge={challenge}
              mastery={mastery}
              collection={collection}
              relaxedMode={relaxedMode}
              onToggleRelaxedMode={toggleRelaxedMode}
              onStartMode={startMode}
              onOpenGacha={() => requestNavigate('gacha')}
              onOpenDictionary={() => requestNavigate('dictionary')}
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

            {screen === 'gacha' && (
              <GachaView
                collection={collection}
                onUpdateCollection={updateCollection}
                onEquipCard={handleEquipCard}
                onOpenAlbum={() => requestNavigate('dictionary')}
                onStartQuiz={() => startMode('standard')}
                onToast={showToast}
              />
            )}

            {screen === 'result' && result && (
              <ResultView
                result={result}
                allMastered={allMastered}
                collection={collection}
                unlockedCardsCount={unlockedCardsCount}
                challenge={challenge}
                onNicknameChange={handleResultNicknameChange}
                onEquipCard={handleEquipCard}
                onReplaySameMode={() => startMode(result.mode)}
                onRetryHome={() => requestNavigate('home')}
                onTryHard={() => startMode('hard')}
                onTrySameChallengeMode={(m) => startMode(m)}
                onOpenGacha={() => requestNavigate('gacha')}
                onOpenDictionary={() => requestNavigate('dictionary')}
                onToast={showToast}
              />
            )}

            {screen === 'dictionary' && (
              <DictionaryView
                collection={collection}
                onEquipCard={handleEquipCard}
                onOpenGacha={() => requestNavigate('gacha')}
                onBack={() => {
                  navigateTo(prevScreenBeforeDict === 'result' && result ? 'result' : 'home');
                }}
                onToast={showToast}
              />
            )}
          </Suspense>
        </main>

        {/* Semantic Footer */}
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
            ※本サイトは上記公開調査データをもとに制作されたエンタメ検定＆トレカガチャアプリです。
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Dock (Hidden on PC >= 900px and during active quiz/top30) */}
      {!isPlayingQuiz && (
        <nav className="mobile-bottom-nav" aria-label="モバイルメニュー">
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'home' ? 'active' : ''}`}
            onClick={() => requestNavigate('home')}
          >
            <Home size={19} aria-hidden="true" />
            <span>ホーム</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'result' ? 'active' : ''}`}
            onClick={() => startMode('standard')}
          >
            <Zap size={19} aria-hidden="true" />
            <span>検定</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'gacha' ? 'active' : ''}`}
            onClick={() => requestNavigate('gacha')}
          >
            <PackageOpen size={19} aria-hidden="true" />
            <span>ガチャ</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'dictionary' ? 'active' : ''}`}
            onClick={() => requestNavigate('dictionary')}
          >
            <BookOpen size={19} aria-hidden="true" />
            <span>図鑑 {ownedCount}/30</span>
          </button>
        </nav>
      )}

      {/* Safe Mid-Quiz Exit Confirmation Modal */}
      {pendingNav && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          onClick={() => setPendingNav(null)}
        >
          <div className="modal-card pop-in" onClick={(e) => e.stopPropagation()}>
            <h2 id="exit-modal-title" style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 900 }}>
              診断を中断して移動しますか？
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
                  setPendingNav(null);
                }}
              >
                診断を続ける
              </button>
              <button
                type="button"
                className="neo-btn neo-btn-pink neo-btn-sm"
                onClick={confirmLeave}
              >
                移動する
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
