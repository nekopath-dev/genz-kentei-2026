import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Volume2, VolumeX } from 'lucide-react';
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
import { HomeView } from './components/HomeView';
import { QuizView } from './components/QuizView';
import { Top30CheckerView } from './components/Top30CheckerView';
import { ResultView } from './components/ResultView';
import { DictionaryView } from './components/DictionaryView';

type Screen = 'home' | 'quiz' | 'top30' | 'result' | 'dictionary';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<Screen>('home');
  const [quizMode, setQuizMode] = useState<'standard' | 'hard'>('standard');
  const [nickname, setNickname] = useState('');
  const [muted, setMuted] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [prevScreenBeforeDict, setPrevScreenBeforeDict] = useState<Screen>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<ChallengeData | null>(null);

  useEffect(() => {
    setChallenge(parseChallengeFromUrl());
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playTap();
  };

  const activeQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => q.mode === quizMode);
  }, [quizMode]);

  const startQuiz = (mode: 'standard' | 'hard') => {
    playTap();
    setQuizMode(mode);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startTop30 = () => {
    playTap();
    setScreen('top30');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishQuiz = (records: AnswerRecord[]) => {
    const diagnosed = evaluateQuiz(records, quizMode, nickname);
    setResult(diagnosed);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishTop30 = (checked: Set<number>) => {
    playTap();
    const diagnosed = evaluateTop30(checked, nickname);
    setResult(diagnosed);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDictionary = () => {
    playTap();
    setPrevScreenBeforeDict(screen === 'dictionary' ? 'home' : screen);
    setScreen('dictionary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goHome = () => {
    playTap();
    setScreen('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const tickerItems = useMemo(() => {
    const list = TOP30_RANKING.slice(0, 14).map((x) => `${x.rank}位 ${x.name} ${x.genZRate}%`);
    return [...list, ...list];
  }, []);

  return (
    <>
      {/* Live Y2K Ticker Tape */}
      <div className="ticker-wrap" aria-hidden="true">
        <div className="ticker-track">
          {tickerItems.map((text, idx) => (
            <span key={idx} className="ticker-item">
              <span className="ticker-dot">★</span>
              <span>{text}</span>
            </span>
          ))}
        </div>
      </div>

      <main className="app-shell">
        {/* Top Bar */}
        <header className="top-bar">
          <button className="brand-pill" onClick={goHome}>
            <span className="brand-z">Z</span>
            <span>Z世代検定 2026</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {screen !== 'dictionary' && (
              <button className="icon-btn" onClick={openDictionary} title="2026トレンド図鑑">
                <BookOpen size={14} />
                <span>図鑑</span>
              </button>
            )}
            <button
              className="icon-btn"
              onClick={toggleSound}
              aria-label={muted ? '効果音をオンにする' : '効果音をオフにする'}
              style={{ background: muted ? '#EAEAEA' : '#C8FF2E' }}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              <span>{muted ? 'OFF' : 'ON'}</span>
            </button>
          </div>
        </header>

        {/* Screens */}
        {screen === 'home' && (
          <HomeView
            nickname={nickname}
            onNicknameChange={setNickname}
            challenge={challenge}
            onStartStandard={() => startQuiz('standard')}
            onStartHard={() => startQuiz('hard')}
            onStartTop30={startTop30}
            onOpenDictionary={openDictionary}
          />
        )}

        {screen === 'quiz' && (
          <QuizView
            key={quizMode}
            questions={activeQuestions}
            mode={quizMode}
            onFinish={handleFinishQuiz}
          />
        )}

        {screen === 'top30' && <Top30CheckerView onComplete={handleFinishTop30} />}

        {screen === 'result' && result && (
          <ResultView
            result={result}
            challenge={challenge}
            onRetry={goHome}
            onTryHard={() => startQuiz('hard')}
            onOpenDictionary={openDictionary}
            onToast={showToast}
          />
        )}

        {screen === 'dictionary' && (
          <DictionaryView
            onBack={() => {
              setScreen(prevScreenBeforeDict);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* Attribution Footer */}
        <footer className="source-footer">
          <div>
            データ出典：株式会社サイバーエージェント 次世代生活研究所
            <br />
            <a
              href="https://www.cyberagent.co.jp/news/detail/id=34093"
              target="_blank"
              rel="noopener noreferrer"
            >
              「Z世代ヒットトレンドランキング2026」
            </a>
            （2026年11月調査／全国17〜59歳男女 1,114名）
          </div>
          <div style={{ marginTop: 4, opacity: 0.75 }}>
            ※本サイトは上記公開調査データをもとに制作されたエンタメ検定アプリです。
          </div>
        </footer>
      </main>

      {toast && <div className="toast-pill pop-in">{toast}</div>}
    </>
  );
};

export default App;
