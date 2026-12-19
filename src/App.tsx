import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowSquareOut,
  BookOpen,
  ClockCounterClockwise,
  Coins,
  FileText,
  Gift,
  IconContext,
  Lightning,
  MoonStars,
  ShieldCheck,
  SpeakerHigh,
  SpeakerSlash,
  Sun,
  X,
} from '@phosphor-icons/react';
import {
  getTodayDateKey,
  pickDailyQuestions,
  pickRandomQuestions,
  pickSurvivalDeck,
  QUIZ_QUESTIONS,
  QuizQuestion,
} from './data/questions';
import { BehaviorAnswer } from './data/behaviorQuestions';
import { findCardIdsForQuestion, TREND_CARDS } from './data/cards';
import { getLicenseStamp, getLicenseTheme, LicenseStampId, LicenseThemeId } from './data/licenseThemes';
import {
  AnswerRecord,
  ChallengeData,
  DiagnosisResult,
  evaluateQuiz,
  evaluateSurvival,
  parseChallengeFromUrl,
  refineResultWithBehavior,
} from './utils/scoring';
import { playSoundOnChime, playTap, setSoundMuted } from './utils/sound';
import {
  bucketPurity,
  bucketSeconds,
  clearActiveQuizProgress,
  initAnalytics,
  setAnalyticsTag,
  trackEvent,
  trackScreenView,
} from './utils/analytics';
import {
  appendResultHistory,
  AvatarStyleMode,
  CollectionState,
  DAILY_SURVIVAL_PT_CAP,
  getRemainingSurvivalPtsToday,
  hasSoundPreferenceSaved,
  isAllModesMastered,
  isDailyQuizDoneForDate,
  loadAvatarStyle,
  loadCollection,
  loadCustomAvatar,
  loadDiscoveredArchetypes,
  loadLastResult,
  loadMasteryBook,
  loadNickname,
  loadQuestionHistory,
  loadResultHistory,
  loadSoundMuted,
  loadThemeMode,
  MasteryBook,
  mutateCollection,
  PlayMode,
  readLatestCollection,
  recordDiscoveredArchetype,
  recordModeClear,
  recordQuestionHistory,
  ResultHistoryEntry,
  saveAvatarStyle,
  saveCustomAvatar,
  saveLastResult,
  saveNickname,
  saveSoundMuted,
  saveThemeMode,
  ThemeMode,
  truncateChars,
  updateResultHistoryEntry,
  updateResultHistoryNickname,
} from './utils/storage';
import { HomeView } from './components/HomeView';
import { QuizView } from './components/QuizView';
import { ResultView } from './components/ResultView';
import type { DictTab } from './components/DictionaryView';
import { Modal } from './components/Modal';

const DictionaryView = lazy(() =>
  import('./components/DictionaryView').then((m) => ({ default: m.DictionaryView }))
);
const GachaView = lazy(() =>
  import('./components/GachaView').then((m) => ({ default: m.GachaView }))
);
const LicenseCustomizerStudio = lazy(() =>
  import('./components/LicenseCustomizerStudio').then((m) => ({ default: m.LicenseCustomizerStudio }))
);

type Screen = 'home' | 'quiz' | 'gacha' | 'result' | 'dictionary' | 'customizer';

const CHALLENGE_QUERY_KEYS = ['ch', 'p', 'm', 's', 't', 'a', 'k'];

/**
 * 挑戦状URLのクエリパラメータ（?ch=ニックネーム等）をGA4/PostHog初期化前にURLから除去する
 * ※ utm_* 等の流入計測パラメータは保持する
 */
function stripChallengeParamsFromUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    let mutated = false;
    for (const key of CHALLENGE_QUERY_KEYS) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        mutated = true;
      }
    }
    if (mutated) {
      const clean = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(window.history.state, '', clean);
    }
  } catch {
    // Ignore sandboxed history errors
  }
}

let initialChallengeConsumed = false;
let cachedInitialChallenge: ChallengeData | null = null;

function consumeInitialChallenge(): ChallengeData | null {
  if (!initialChallengeConsumed && typeof window !== 'undefined') {
    initialChallengeConsumed = true;
    cachedInitialChallenge = parseChallengeFromUrl();
    stripChallengeParamsFromUrl();
  }
  return cachedInitialChallenge;
}

function parseHashScreen(): Screen {
  const h = window.location.hash.replace('#', '').split('?')[0];
  if (h === 'gacha' || h === 'dict' || h === 'dictionary') return h === 'gacha' ? 'gacha' : 'dictionary';
  if (h === 'customizer') return 'customizer';
  if (h === 'result') return 'result';
  if (h === 'quiz') {
    try {
      window.history.replaceState({ screen: 'home' }, '', '#home');
    } catch {
      // Ignore
    }
  }
  return 'home';
}

export const App: React.FC = () => {
  const initialCollectionBundle = useMemo(() => loadCollection(), []);
  const initialHistory = useMemo(() => loadResultHistory(), []);
  const initialResult = useMemo(() => initialHistory[0]?.result ?? loadLastResult(), [initialHistory]);
  const initialChallenge = useMemo(() => consumeInitialChallenge(), []);

  const [screen, setScreen] = useState<Screen>(() => {
    const fromHash = parseHashScreen();
    if (fromHash === 'result' && !initialResult) return 'home';
    return fromHash;
  });
  const [selectedHomeMode, setSelectedHomeMode] = useState<PlayMode>(
    () => initialChallenge?.mode ?? 'standard'
  );
  const [quizMode, setQuizMode] = useState<PlayMode>('standard');
  const [quizDailyDateKey, setQuizDailyDateKey] = useState<string>(() => getTodayDateKey());
  const [timeAttack, setTimeAttack] = useState(false);
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(() =>
    pickRandomQuestions('standard', 10, loadQuestionHistory())
  );
  const [sessionId, setSessionId] = useState(1);
  const [dictInitialTab, setDictInitialTab] = useState<DictTab>('binder');
  const [nickname, setNickname] = useState(() => loadNickname());
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(() => loadCustomAvatar());
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyleMode>(() => loadAvatarStyle());
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [muted, setMuted] = useState(() => {
    const initial = loadSoundMuted();
    setSoundMuted(initial);
    return initial;
  });
  const [mastery, setMastery] = useState<MasteryBook>(() => loadMasteryBook());
  const [collection, setCollection] = useState<CollectionState>(() => initialCollectionBundle.state);
  const [resultHistory, setResultHistory] = useState<ResultHistoryEntry[]>(() => initialHistory);
  const [discoveredTypeIds, setDiscoveredTypeIds] = useState<string[]>(() =>
    loadDiscoveredArchetypes(initialHistory)
  );
  const [lastTypeIsNew, setLastTypeIsNew] = useState(false);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(() => initialHistory[0]?.id ?? null);
  const [lastRewardPts, setLastRewardPts] = useState(0);
  const [unlockedCardsCount, setUnlockedCardsCount] = useState(0);
  const [result, setResult] = useState<DiagnosisResult | null>(() => initialResult);
  const [viewingHistory, setViewingHistory] = useState(false);
  const [prevScreenBeforeDict, setPrevScreenBeforeDict] = useState<Screen>('home');
  const [prevScreenBeforeCustomizer, setPrevScreenBeforeCustomizer] = useState<Screen>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<ChallengeData | null>(() => initialChallenge);
  const [inProgress, setInProgress] = useState(false);
  const [pendingNav, setPendingNav] = useState<Screen | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [soundPromptOpen, setSoundPromptOpen] = useState(() => !hasSoundPreferenceSaved());

  const mainRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const inProgressRef = useRef(false);
  const screenRef = useRef<Screen>(screen);

  useEffect(() => {
    inProgressRef.current = inProgress;
  }, [inProgress]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  // Apply Dark/Light theme & active mode atmosphere to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const activeMode: PlayMode =
      screen === 'quiz'
        ? quizMode
        : screen === 'home'
          ? selectedHomeMode
          : 'standard';
    document.documentElement.setAttribute('data-mode', activeMode);
  }, [screen, quizMode, selectedHomeMode]);

  // Dynamic document.title per screen
  useEffect(() => {
    const titleMap: Record<Screen, string> = {
      home: 'Z世代検定 2026｜10問でわかるZ世代純度＆24タイプ診断',
      quiz: '出題中｜Z世代検定 2026',
      result: result ? `${result.archetype.name}（純度${result.purity}%）｜Z世代検定 2026` : '診断結果｜Z世代検定 2026',
      gacha: 'トレンドトレカガチャ｜Z世代検定 2026',
      dictionary: 'コレクション＆トレンド辞典｜Z世代検定 2026',
      customizer: '免許証カスタムスタジオ｜Z世代検定 2026',
    };
    document.title = titleMap[screen];
  }, [screen, result]);

  const dismissChallenge = useCallback(() => {
    playTap();
    trackEvent('challenge_dismiss');
    setChallenge(null);
    stripChallengeParamsFromUrl();
  }, []);

  useEffect(() => {
    // 念のため初期化前にもう一度 ?ch= 等のパラメータが無いことを保証してから計測を開始
    stripChallengeParamsFromUrl();
    initAnalytics({
      hasPlayedBefore: initialHistory.length > 0,
      hasChallengeParam: Boolean(initialChallenge),
      themeMode: theme,
      soundMuted: muted,
    });
    if (initialChallenge) {
      trackEvent('challenge_visit', {
        challenge_mode: initialChallenge.mode,
        challenge_purity_band: bucketPurity(initialChallenge.purity),
      });
    }
    if (initialCollectionBundle.loginBonusAwarded > 0) {
      trackEvent('daily_login_bonus', { login_streak: initialCollectionBundle.state.loginStreak });
      setToast(
        `🔥 連続ログイン ${initialCollectionBundle.state.loginStreak}日目！ボーナス +${initialCollectionBundle.loginBonusAwarded} Z-PT`
      );
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
    }
    // Normalize stale #quiz or empty #result hash after reload cleanly back to #home
    if (
      window.location.hash.startsWith('#quiz') ||
      (window.location.hash.startsWith('#result') && !initialResult)
    ) {
      try {
        window.history.replaceState({ screen: 'home' }, '', '#home');
      } catch {
        // Ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Multi-tab real-time sync (prevents cross-tab Z-PT/card rollback & stale headers!)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key || !e.key.startsWith('genz2026_')) return;
      setCollection(readLatestCollection());
      setMastery(loadMasteryBook());
      const nextHist = loadResultHistory();
      setResultHistory(nextHist);
      setDiscoveredTypeIds(loadDiscoveredArchetypes(nextHist));
      setTheme(loadThemeMode());
      setNickname(loadNickname());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Mid-quiz reload/tab-close confirmation guard
  useEffect(() => {
    if (!(screen === 'quiz' && inProgress)) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [screen, inProgress]);

  const closeAllInfoModals = useCallback(() => {
    setAboutOpen(false);
    setCreditsOpen(false);
    setGlossaryOpen(false);
    setWalletOpen(false);
  }, []);

  useEffect(() => {
    trackScreenView(screen);
  }, [screen]);

  // Hash-based History Sync with Mid-Quiz Back Guard!
  useEffect(() => {
    const onPopState = () => {
      const target = parseHashScreen();
      if (screenRef.current === 'quiz' && inProgressRef.current && target !== screenRef.current) {
        try {
          window.history.pushState({ screen: screenRef.current }, '', `#${screenRef.current}`);
        } catch {
          // Ignore
        }
        closeAllInfoModals();
        setPendingNav(target);
        return;
      }
      setPendingNav(null);
      setInProgress(false);
      if (target === 'result' && !result) {
        try {
          window.history.replaceState({ screen: 'home' }, '', '#home');
        } catch {
          // Ignore
        }
        setScreen('home');
      } else {
        setScreen(target);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [result, closeAllInfoModals]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const navigateTo = useCallback((next: Screen) => {
    setScreen(next);
    try {
      const hash = next === 'dictionary' ? '#dict' : `#${next}`;
      if (window.location.hash !== hash) {
        window.history.pushState({ screen: next }, '', hash);
      }
    } catch {
      // Ignore sandboxed history errors
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openCustomizer = useCallback(() => {
    playTap();
    trackEvent('result_open_customizer');
    setPrevScreenBeforeCustomizer(screenRef.current);
    navigateTo('customizer');
  }, [navigateTo]);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const syncCollectionState = useCallback((next: CollectionState) => {
    setCollection(next);
  }, []);

  const handleEquipCard = useCallback((cardId: string | null) => {
    const updated = mutateCollection((latest) => ({ ...latest, equippedCardId: cardId }));
    setCollection(updated);
  }, []);

  const handleSelectTheme = useCallback(
    (themeId: LicenseThemeId) => {
      const spec = getLicenseTheme(themeId);
      let toastMsg = '';
      const updated = mutateCollection((latest) => {
        const unlocked = latest.unlockedThemes.includes(themeId) || spec.costPts === 0;
        if (unlocked) {
          trackEvent('customizer_theme_equip', { equipped_theme: themeId });
          toastMsg = `🎨 免許証デザインを「${spec.name}」に変更しました！`;
          return { ...latest, equippedThemeId: themeId };
        }
        if (latest.zPoints < spec.costPts) {
          trackEvent('customizer_theme_shortage', { target_theme: themeId });
          toastMsg = `Z-PTが足りません（あと ${spec.costPts - latest.zPoints} Z-PT）`;
          return latest;
        }
        trackEvent('customizer_theme_unlock', { equipped_theme: themeId, theme_cost: spec.costPts });
        toastMsg = `✨「${spec.name}」を解放＆免許証に装着しました！（-${spec.costPts} Z-PT）`;
        return {
          ...latest,
          zPoints: latest.zPoints - spec.costPts,
          unlockedThemes: [...latest.unlockedThemes, themeId],
          equippedThemeId: themeId,
        };
      });
      setCollection(updated);
      if (toastMsg) showToast(toastMsg);
    },
    [showToast]
  );

  const handleSelectStamp = useCallback(
    (stampId: LicenseStampId) => {
      const spec = getLicenseStamp(stampId);
      let toastMsg = '';
      const updated = mutateCollection((latest) => {
        const unlocked = latest.unlockedStamps.includes(stampId) || spec.costPts === 0;
        if (unlocked) {
          trackEvent('customizer_stamp_equip', { equipped_stamp: stampId });
          toastMsg = `💮 免許証スタンプを「${spec.name}」に変更しました！`;
          return { ...latest, equippedStampId: stampId };
        }
        if (latest.zPoints < spec.costPts) {
          toastMsg = `Z-PTが足りません（あと ${spec.costPts - latest.zPoints} Z-PT）`;
          return latest;
        }
        trackEvent('customizer_stamp_unlock', { equipped_stamp: stampId, stamp_cost: spec.costPts });
        toastMsg = `✨「${spec.name}」を解放＆押印しました！（-${spec.costPts} Z-PT）`;
        return {
          ...latest,
          zPoints: latest.zPoints - spec.costPts,
          unlockedStamps: [...latest.unlockedStamps, stampId],
          equippedStampId: stampId,
        };
      });
      setCollection(updated);
      if (toastMsg) showToast(toastMsg);
    },
    [showToast]
  );

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    saveSoundMuted(next);
    setAnalyticsTag('sound_state', next ? 'muted' : 'on');
    trackEvent(next ? 'ui_sound_mute' : 'ui_sound_unmute');
    if (!next) {
      playTap();
      showToast('効果音をONにしました');
    } else {
      showToast('効果音をOFFにしました');
    }
  };

  const toggleTheme = () => {
    playTap();
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    saveThemeMode(next);
    setAnalyticsTag('theme_mode', next);
    trackEvent(next === 'dark' ? 'ui_theme_dark' : 'ui_theme_light');
  };

  const handleCustomAvatarChange = useCallback((nextDataUrl: string | null) => {
    setCustomAvatarUrl(nextDataUrl);
    saveCustomAvatar(nextDataUrl);
  }, []);

  const handleAvatarStyleChange = useCallback((nextStyle: AvatarStyleMode) => {
    setAvatarStyle(nextStyle);
    saveAvatarStyle(nextStyle);
  }, []);

  const handleRefineWithBehavior = useCallback(
    (answers: BehaviorAnswer[]) => {
      if (!result) return;
      const beforeCode = result.archetype.code;
      const refined = refineResultWithBehavior(result, answers);
      const changed = refined.archetype.code !== beforeCode;
      const typeDiscovery = recordDiscoveredArchetype(refined.archetype.id, resultHistory);
      setDiscoveredTypeIds(typeDiscovery.ids);
      setLastTypeIsNew(typeDiscovery.isNew);
      setResult(refined);
      saveLastResult(refined);
      setResultHistory(updateResultHistoryEntry(activeHistoryId, refined));
      trackEvent('behavior_step_complete', {
        precision_before: beforeCode,
        precision_after: refined.archetype.code,
        precision_changed: changed,
      });
      showToast(
        changed
          ? `✨ 精密診断反映！「${refined.archetype.name}」にアップデートしました！`
          : `✨ 精密診断完了！「${refined.archetype.name}」で確定しました！`
      );
    },
    [result, resultHistory, activeHistoryId, showToast]
  );

  const openHistoryEntry = useCallback(
    (entry: ResultHistoryEntry) => {
      setViewingHistory(true);
      setResult(entry.result);
      setActiveHistoryId(entry.id);
      setLastRewardPts(0);
      setUnlockedCardsCount(0);
      setLastTypeIsNew(false);
      saveLastResult(entry.result);
      navigateTo('result');
    },
    [navigateTo]
  );

  const requestNavigate = useCallback(
    (target: Screen, dictTab?: DictTab) => {
      playTap();
      if (screen === 'quiz' && inProgress && target !== screen) {
        trackEvent('quiz_abandon_dialog_open', { abandon_target: target });
        closeAllInfoModals();
        setPendingNav(target);
        if (dictTab) setDictInitialTab(dictTab);
        return;
      }
      if (target === 'dictionary') {
        setPrevScreenBeforeDict(screen === 'dictionary' ? 'home' : screen);
        if (dictTab) setDictInitialTab(dictTab);
      }
      setInProgress(false);
      navigateTo(target);
    },
    [screen, inProgress, navigateTo]
  );

  const startMode = useCallback(
    (mode: PlayMode) => {
      playTap();
      setSelectedHomeMode(mode);
      setInProgress(false);
      setSessionId((s) => s + 1);
      const history = loadQuestionHistory();
      setQuizMode(mode);
      const startDay = getTodayDateKey();
      if (mode === 'daily') {
        setQuizDailyDateKey(startDay);
      }
      const rawQuestions =
        mode === 'survival'
          ? pickSurvivalDeck(history)
          : mode === 'daily'
            ? pickDailyQuestions(startDay, 10)
            : pickRandomQuestions(mode, 10, history);
      const useTa = timeAttack && (mode === 'standard' || mode === 'hard' || mode === 'news');
      trackEvent('quiz_start', {
        quiz_mode: mode,
        time_attack: useTa,
        from_challenge: Boolean(challenge && challenge.mode === mode),
      });
      trackEvent(`quiz_start_${mode}`);
      setActiveQuestions(
        useTa
          ? rawQuestions.map((q) => ({
              ...q,
              timeLimitSec: q.timeLimitSec ?? 10,
              isNativeSpeed: Boolean(q.timeLimitSec),
            }))
          : rawQuestions
      );
      navigateTo('quiz');
    },
    [navigateTo, timeAttack, challenge]
  );

  /**
   * 他のページ（ガチャ・結果画面など）から検定へ移るときは、
   * いきなり問題を開始せずホームのスタート画面へ移動して該当モードを選択状態にする
   */
  const goToHomeWithMode = useCallback(
    (mode: PlayMode) => {
      playTap();
      setSelectedHomeMode(mode);
      setInProgress(false);
      navigateTo('home');
    },
    [navigateTo]
  );

  const handleFinishQuiz = useCallback(
    (records: AnswerRecord[], retiredEarly = false) => {
      const today = getTodayDateKey();
      const dailyKey = quizMode === 'daily' ? quizDailyDateKey : today;
      const latestCol = readLatestCollection();
      const alreadyDaily = quizMode === 'daily' && isDailyQuizDoneForDate(latestCol, dailyKey);
      const useTa = timeAttack && (quizMode === 'standard' || quizMode === 'hard' || quizMode === 'news');
      const diagnosed =
        quizMode === 'survival'
          ? evaluateSurvival(
              records,
              latestCol.bestSurvivalStreak ?? 0,
              nickname,
              retiredEarly,
              activeQuestions.length
            )
          : evaluateQuiz(records, quizMode, nickname, {
              isDailyPractice: alreadyDaily,
              timeAttack: useTa,
              dailyDateKey: dailyKey,
            });
      // Record ALL played questions across every mode so questions don't repeat!
      recordQuestionHistory(records.map((r) => r.question.id));

      const typeDiscovery = recordDiscoveredArchetype(diagnosed.archetype.id, resultHistory);
      setDiscoveredTypeIds(typeDiscovery.ids);
      setLastTypeIsNew(typeDiscovery.isNew);
      setViewingHistory(false);
      setResult(diagnosed);
      saveLastResult(diagnosed);
      const savedHist = appendResultHistory(diagnosed);
      setResultHistory(savedHist.entries);
      setActiveHistoryId(savedHist.entryId);
      setMastery(recordModeClear(diagnosed));

      // Score-proportional Z-PT awards (Time Attack +15 requires >= 5 correct; Survival daily cap 200 Z-PT!)
      const taBonus = useTa && diagnosed.scoreCount >= 5 ? 15 : 0;
      let earnedPts = 0;
      let newlyUnlocked = 0;
      let hitSurvivalCap = false;

      const updatedCol = mutateCollection((cur) => {
        const rawSurv = Math.min(160, diagnosed.scoreCount * 4 + (retiredEarly ? 0 : 10));
        const survCapLeft = getRemainingSurvivalPtsToday(cur, today);
        earnedPts =
          quizMode === 'survival'
            ? Math.min(rawSurv, survCapLeft)
            : quizMode === 'daily'
              ? alreadyDaily
                ? 0
                : 10 + diagnosed.scoreCount * 5
              : quizMode === 'hard'
                ? 10 + diagnosed.scoreCount * 5 + taBonus
                : 5 + diagnosed.scoreCount * 4 + taBonus;
        hitSurvivalCap = quizMode === 'survival' && rawSurv > survCapLeft;

        const nextOwned = new Set(cur.ownedIds);
        const nextCounts = { ...cur.cardCounts };
        newlyUnlocked = 0;
        records.forEach((r) => {
          if (!r.isCorrect) return;
          const cids = findCardIdsForQuestion(r.question);
          cids.forEach((cid) => {
            if (!nextOwned.has(cid)) {
              nextOwned.add(cid);
              nextCounts[cid] = (nextCounts[cid] ?? 0) + 1;
              newlyUnlocked += 1;
            }
          });
        });

        const nextDailyDates =
          quizMode === 'daily' && !cur.dailyQuizCompletedDates.includes(dailyKey)
            ? [...cur.dailyQuizCompletedDates, dailyKey].slice(-60)
            : cur.dailyQuizCompletedDates;
        const nextMaxDaily =
          quizMode === 'daily' && (!cur.maxDailyQuizDate || dailyKey > cur.maxDailyQuizDate)
            ? dailyKey
            : cur.maxDailyQuizDate;

        const prevSurvToday = cur.survivalEarnedDate === today ? cur.survivalEarnedToday : 0;
        return {
          ...cur,
          ownedIds: Array.from(nextOwned),
          cardCounts: nextCounts,
          zPoints: cur.zPoints + earnedPts,
          dailyQuizCompletedDate: quizMode === 'daily' ? dailyKey : cur.dailyQuizCompletedDate,
          dailyQuizCompletedDates: nextDailyDates,
          maxDailyQuizDate: nextMaxDaily,
          survivalEarnedDate: today,
          survivalEarnedToday:
            quizMode === 'survival' ? prevSurvToday + earnedPts : prevSurvToday,
          bestSurvivalStreak:
            quizMode === 'survival'
              ? Math.max(cur.bestSurvivalStreak ?? 0, diagnosed.scoreCount)
              : cur.bestSurvivalStreak ?? 0,
        };
      });

      setCollection(updatedCol);
      setLastRewardPts(earnedPts);
      setUnlockedCardsCount(newlyUnlocked);
      if (hitSurvivalCap) {
        showToast(`サバイバルの本日獲得上限（${DAILY_SURVIVAL_PT_CAP} Z-PT）に達しました（明日0時リセット）`);
      }

      const durSec = clearActiveQuizProgress();
      trackEvent('quiz_complete', {
        quiz_mode: quizMode,
        result_archetype: diagnosed.archetype.code,
        result_purity_band: bucketPurity(diagnosed.purity),
        result_passed: diagnosed.passed,
        result_score: diagnosed.scoreCount,
        quiz_duration_bucket: bucketSeconds(durSec),
        daily_is_practice: alreadyDaily,
        time_attack: useTa,
        retired_early: retiredEarly,
      });
      trackEvent(`quiz_complete_${quizMode}`);

      setInProgress(false);
      navigateTo('result');
    },
    [quizMode, quizDailyDateKey, activeQuestions.length, nickname, resultHistory, navigateTo, timeAttack, showToast]
  );

  const handleResultNicknameChange = useCallback(
    (nextName: string) => {
      const trimmed = truncateChars(nextName, 14);
      setNickname(trimmed);
      saveNickname(trimmed);
      const finalName = trimmed.trim() || '名無しのZ民';
      setResult((prev) => {
        if (!prev) return prev;
        const updated: DiagnosisResult = {
          ...prev,
          nickname: finalName,
        };
        saveLastResult(updated);
        return updated;
      });
      setResultHistory(updateResultHistoryNickname(activeHistoryId, finalName));
    },
    [activeHistoryId]
  );

  const confirmLeave = () => {
    playTap();
    clearActiveQuizProgress();
    trackEvent('quiz_abandon_confirm', { abandon_target: pendingNav ?? 'home' });
    const target = pendingNav ?? 'home';
    setPendingNav(null);
    setInProgress(false);
    if (target === 'dictionary') {
      setPrevScreenBeforeDict('home');
    }
    if (target === 'quiz') {
      startMode('standard');
    } else {
      navigateTo(target);
    }
  };

  const allMastered = useMemo(() => isAllModesMastered(mastery), [mastery]);
  const ownedCount = useMemo(() => new Set(collection.ownedIds).size, [collection.ownedIds]);

  const officialCreditLinks = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ label: string; url: string; trend: string }> = [];
    for (const q of QUIZ_QUESTIONS) {
      if (
        !q.linkUrl ||
        q.linkUrl.includes('youtube.com/results?') ||
        q.linkUrl.includes('tiktok.com/search?')
      ) {
        continue;
      }
      if (seen.has(q.linkUrl)) continue;
      seen.add(q.linkUrl);
      list.push({ label: q.linkLabel.replace(/を見る$|で遊ぶ$|を聴く$/, ''), url: q.linkUrl, trend: q.trendName });
    }
    return list;
  }, []);

  const chooseSoundPreference = (enableSound: boolean) => {
    const nextMuted = !enableSound;
    setMuted(nextMuted);
    setSoundMuted(nextMuted);
    saveSoundMuted(nextMuted);
    setSoundPromptOpen(false);
    setAnalyticsTag('sound_state', nextMuted ? 'muted' : 'on');
    trackEvent(enableSound ? 'sound_prompt_on' : 'sound_prompt_muted');
    if (enableSound) {
      playSoundOnChime();
    }
  };

  return (
    <IconContext.Provider value={{ weight: 'duotone' }}>
      <div className="app-shell" data-screen={screen}>
        <header className="top-bar">
          <button type="button" className="brand-pill" onClick={() => requestNavigate('home')}>
            <span className="brand-z" aria-hidden="true">Z</span>
            <span className="brand-label">
              Z世代検定<span className="brand-year"> 2026</span>
            </span>
          </button>

          {/* PC/Tablet 3-Tab Nav: 検定 / ガチャ / トレカ */}
          <nav className="pc-nav-tabs" aria-label="メインナビゲーション">
            <button
              type="button"
              className={`pc-nav-tab ${screen === 'home' || screen === 'quiz' || screen === 'result' || screen === 'customizer' ? 'active' : ''}`}
              onClick={() => requestNavigate('home')}
            >
              <Lightning size={16} aria-hidden="true" />
              <span>検定</span>
            </button>
            <button
              type="button"
              className={`pc-nav-tab ${screen === 'gacha' ? 'active' : ''}`}
              onClick={() => requestNavigate('gacha')}
            >
              <Gift size={16} aria-hidden="true" />
              <span>ガチャ</span>
            </button>
            <button
              type="button"
              className={`pc-nav-tab ${screen === 'dictionary' ? 'active' : ''}`}
              onClick={() => requestNavigate('dictionary', 'binder')}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>トレカ ({ownedCount}/{TREND_CARDS.length})</span>
            </button>
          </nav>

          {/* Right Status (History + Z-PT Wallet Popup + Theme + Sound) — strictly 1 row! */}
          <div className="top-bar-actions">
            {resultHistory.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => requestNavigate('dictionary', 'history')}
                aria-label={`診断履歴（${resultHistory.length}件）を見る`}
                title="診断履歴を見る"
              >
                <ClockCounterClockwise size={17} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="status-chip"
              onClick={() => {
                playTap();
                trackEvent('modal_wallet_open');
                setWalletOpen(true);
              }}
              title="Z-PT残高・貯める／使う"
            >
              <Coins size={15} color="#D97706" aria-hidden="true" />
              <span>{collection.zPoints} Z-PT</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'ライトモードへ切替' : 'ダークモードへ切替'}
              title={theme === 'dark' ? 'ライトモード' : 'ダークモード'}
            >
              {theme === 'dark' ? <Sun size={17} color="#FDE68A" aria-hidden="true" /> : <MoonStars size={17} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleSound}
              aria-pressed={!muted}
              aria-label={muted ? '効果音をオンにする' : '効果音をミュートにする'}
              title={muted ? '効果音OFF' : '効果音ON'}
            >
              {muted ? (
                <SpeakerSlash size={17} color="var(--ink-muted)" aria-hidden="true" />
              ) : (
                <SpeakerHigh size={17} color="var(--green-text)" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main ref={mainRef}>
          {screen === 'home' && (
            <HomeView
              selectedMode={selectedHomeMode}
              onSelectMode={(m) => {
                playTap();
                setSelectedHomeMode(m);
              }}
              theme={theme}
              challenge={challenge}
              onDismissChallenge={dismissChallenge}
              timeAttack={timeAttack}
              onToggleTimeAttack={() => {
                playTap();
                setTimeAttack((v) => !v);
              }}
              mastery={mastery}
              collection={collection}
              latestHistory={resultHistory[0] ?? null}
              historyCount={resultHistory.length}
              onOpenLatestResult={() => {
                if (resultHistory[0]) {
                  playTap();
                  openHistoryEntry(resultHistory[0]);
                }
              }}
              onStartMode={startMode}
              onOpenGacha={() => requestNavigate('gacha')}
              onOpenDictionary={(tab = 'binder') => requestNavigate('dictionary', tab)}
            />
          )}

          {screen === 'quiz' && (
            <QuizView
              key={`${quizMode}-${sessionId}`}
              questions={activeQuestions}
              mode={quizMode}
              timeAttack={timeAttack && (quizMode === 'standard' || quizMode === 'hard' || quizMode === 'news')}
              bestSurvivalStreak={collection.bestSurvivalStreak ?? 0}
              dailyDateKey={quizMode === 'daily' ? quizDailyDateKey : undefined}
              onProgressChange={setInProgress}
              onFinish={handleFinishQuiz}
            />
          )}

          {screen === 'gacha' && (
            <Suspense fallback={<div className="neo-card" style={{ textAlign: 'center', padding: 36, fontWeight: 900 }}>読み込み中…</div>}>
              <GachaView
                nickname={nickname}
                collection={collection}
                latestResult={result ?? resultHistory[0]?.result ?? null}
                allMastered={allMastered}
                challenge={challenge}
                customAvatarUrl={customAvatarUrl}
                avatarStyle={avatarStyle}
                onSyncCollectionState={syncCollectionState}
                onNicknameChange={handleResultNicknameChange}
                onCustomAvatarChange={handleCustomAvatarChange}
                onAvatarStyleChange={handleAvatarStyleChange}
                onEquipCard={handleEquipCard}
                onSelectTheme={handleSelectTheme}
                onSelectStamp={handleSelectStamp}
                onOpenAlbum={() => requestNavigate('dictionary', 'binder')}
                onGoToQuizHome={() => goToHomeWithMode('standard')}
                onToast={showToast}
              />
            </Suspense>
          )}

          {screen === 'customizer' && (
            <Suspense fallback={<div className="neo-card" style={{ textAlign: 'center', padding: 36, fontWeight: 900 }}>読み込み中…</div>}>
              <LicenseCustomizerStudio
                nickname={nickname}
                collection={collection}
                latestResult={result ?? resultHistory[0]?.result ?? null}
                allMastered={allMastered}
                challenge={challenge}
                customAvatarUrl={customAvatarUrl}
                avatarStyle={avatarStyle}
                onNicknameChange={handleResultNicknameChange}
                onCustomAvatarChange={handleCustomAvatarChange}
                onAvatarStyleChange={handleAvatarStyleChange}
                onEquipCard={handleEquipCard}
                onSelectTheme={handleSelectTheme}
                onSelectStamp={handleSelectStamp}
                onOpenGacha={() => requestNavigate('gacha')}
                onGoToQuizHome={() => goToHomeWithMode('standard')}
                onBack={() =>
                  navigateTo(prevScreenBeforeCustomizer === 'result' && result ? 'result' : 'home')
                }
                onToast={showToast}
              />
            </Suspense>
          )}

          {screen === 'result' && result && (
            <ResultView
              result={result}
              allMastered={allMastered}
              collection={collection}
              rewardPts={lastRewardPts}
              unlockedCardsCount={unlockedCardsCount}
              challenge={viewingHistory ? null : challenge}
              onDismissChallenge={dismissChallenge}
              customAvatarUrl={customAvatarUrl}
              avatarStyle={avatarStyle}
              historyCount={resultHistory.length}
              discoveredTypeCount={discoveredTypeIds.length}
              isNewType={lastTypeIsNew}
              onRefineWithBehavior={handleRefineWithBehavior}
              onOpenCustomizer={openCustomizer}
              onReplaySameMode={() => startMode(result.mode)}
              onRetryHome={() => requestNavigate('home')}
              onTrySurvival={() => startMode('survival')}
              onTryHard={() => startMode('hard')}
              onTrySameChallengeMode={(m) => startMode(m)}
              onOpenGacha={() => requestNavigate('gacha')}
              onOpenDictionary={() => requestNavigate('dictionary', 'binder')}
              onOpenTypeDex={() => requestNavigate('dictionary', 'types')}
              onOpenHistory={() => requestNavigate('dictionary', 'history')}
              onToast={showToast}
            />
          )}

          {screen === 'dictionary' && (
            <Suspense fallback={<div className="neo-card" style={{ textAlign: 'center', padding: 36, fontWeight: 900 }}>読み込み中…</div>}>
              <DictionaryView
                nickname={nickname}
                collection={collection}
                history={resultHistory}
                discoveredTypeIds={discoveredTypeIds}
                avatarStyle={avatarStyle}
                initialTab={dictInitialTab}
                onEquipCard={handleEquipCard}
                onOpenHistoryResult={openHistoryEntry}
                onOpenGacha={() => requestNavigate('gacha')}
                onBack={() => {
                  navigateTo(prevScreenBeforeDict === 'result' && result ? 'result' : 'home');
                }}
                onToast={showToast}
              />
            </Suspense>
          )}
        </main>

        <footer className="source-footer">
          <div>
            調査データ引用：サイバーエージェント次世代生活研究所／Simeji／SHIBUYA109 lab.／マイナビティーンズラボ／2026新語・流行語大賞 各公式発表
          </div>
          <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span>※本サイトは非公式の無料エンタメ検定アプリです。</span>
            <a
              href="https://x.com/tanasuke_fw"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-action-link"
            >
              <span>制作：@tanasuke_fw（𝕏）</span>
              <ArrowSquareOut size={13} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="footer-action-link"
              onClick={() => {
                playTap();
                trackEvent('modal_glossary_open');
                setGlossaryOpen(true);
              }}
            >
              <BookOpen size={13} aria-hidden="true" />
              <span>用語ガイド</span>
            </button>
            <button
              type="button"
              className="footer-action-link"
              onClick={() => {
                playTap();
                trackEvent('modal_credits_open');
                setCreditsOpen(true);
              }}
            >
              <FileText size={13} aria-hidden="true" />
              <span>クレジット</span>
            </button>
            <button
              type="button"
              className="footer-action-link"
              onClick={() => {
                playTap();
                trackEvent('modal_privacy_open');
                setAboutOpen(true);
              }}
            >
              <ShieldCheck size={13} aria-hidden="true" />
              <span>免責・プライバシーポリシー</span>
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Dock (Hidden during quiz so options & next CTA NEVER get covered!) */}
      {screen !== 'quiz' && (
        <nav className="mobile-bottom-nav" aria-label="モバイルメニュー">
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'home' || screen === 'result' || screen === 'customizer' ? 'active' : ''}`}
            onClick={() => requestNavigate('home')}
          >
            <Lightning size={20} aria-hidden="true" />
            <span>検定</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'gacha' ? 'active' : ''}`}
            onClick={() => requestNavigate('gacha')}
          >
            <Gift size={20} aria-hidden="true" />
            <span>ガチャ</span>
          </button>
          <button
            type="button"
            className={`mobile-nav-btn ${screen === 'dictionary' ? 'active' : ''}`}
            onClick={() => requestNavigate('dictionary', 'binder')}
          >
            <BookOpen size={20} aria-hidden="true" />
            <span>トレカ {ownedCount}/{TREND_CARDS.length}</span>
          </button>
        </nav>
      )}

      {/* Portal Modal: Terminology Guide (Plain-language glossary for newcomers!) */}
      <Modal
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        ariaLabelledBy="glossary-modal-title"
        maxWidth={480}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 id="glossary-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <BookOpen size={18} color="var(--green-text)" aria-hidden="true" />
              <span>用語ガイド（かんたん説明）</span>
            </h2>
            <button
              type="button"
              className="icon-btn"
              style={{ minHeight: 36, minWidth: 36, padding: 6 }}
              onClick={() => setGlossaryOpen(false)}
              aria-label="閉じる"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { term: 'Z-PT（ポイント）', desc: '検定クリアや毎日のログインでもらえるアプリ内ポイント。トレンドガチャや「免許カスタム交換所」で使えます（完全無料）。' },
              { term: 'Z世代純度（%）', desc: 'Z世代と上世代で回答率の差が大きい問題ほど配点が高くなる独自スコア。あなたのトレンド感度の目安です。' },
              { term: '界隈（かいわい）', desc: '「SNSスラング」「TikTok・ミーム」「推し・IP」「食・ビューティー」「音楽・ドラマ」など、興味・コミュニティの分野のこと。' },
              { term: '上世代 / 世代差（pt）', desc: 'サイバーエージェント調査の「Z世代（17〜28歳・412名）」と「上世代（29〜59歳・702名）」における「流行った」回答率のパーセントポイント差です。' },
              { term: '【裏】激ムズ / 制覇スタンプ帳', desc: '深層ネットミーム中心の上級モード。ガチ10問・裏激ムズ・サバイバルの3種を遊ぶとスタンプ帳に記録され、3冠印が解放されます。' },
            ].map((item) => (
              <div key={item.term} className="soft-panel" style={{ padding: '10px 12px' }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--green-text)', marginBottom: 3 }}>
                  {item.term}
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.55, color: 'var(--ink)' }}>
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="neo-btn neo-btn-sm"
            onClick={() => {
              playTap();
              setGlossaryOpen(false);
            }}
          >
            閉じる
          </button>
        </div>
      </Modal>

      {/* Portal Modal: Z-PT Wallet (Balance + Earn / Spend Quick Selector!) */}
      <Modal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        ariaLabelledBy="wallet-modal-title"
        maxWidth={400}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 id="wallet-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Coins size={20} color="#D97706" aria-hidden="true" />
              <span>Z-PT ウォレット</span>
            </h2>
            <button
              type="button"
              className="icon-btn"
              style={{ minHeight: 34, padding: '4px 9px' }}
              onClick={() => setWalletOpen(false)}
              aria-label="閉じる"
            >
              <X size={15} />
            </button>
          </div>

          <div
            style={{
              background: '#121A18',
              color: '#FFFFFF',
              borderRadius: 16,
              padding: '16px 14px',
              textAlign: 'center',
              border: '2.5px solid #121A18',
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#A7F3D0', marginBottom: 4 }}>
              現在の残高
            </div>
            <div className="mono-font" style={{ fontSize: 32, fontWeight: 900, color: '#4ADEAA', lineHeight: 1.1 }}>
              {collection.zPoints} <span style={{ fontSize: 16 }}>Z-PT</span>
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#D6EDE5', marginTop: 6 }}>
              トレカ図鑑 {ownedCount}/{TREND_CARDS.length}種 ／ タイプ図鑑 {discoveredTypeIds.length}/24種
            </div>
          </div>

          <div className="soft-panel" style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.55, padding: '9px 11px' }}>
            <strong style={{ color: 'var(--green-text)' }}>Z-PTとは？</strong> 検定やログボでもらえる無料ポイント。トレンドガチャや「免許証カスタム」の限定枠・スタンプ印の解放に使えます！
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <button
              type="button"
              className="neo-btn"
              onClick={() => {
                setWalletOpen(false);
                goToHomeWithMode('standard');
              }}
            >
              <Lightning size={18} aria-hidden="true" />
              <div style={{ textAlign: 'left', flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 900 }}>検定で貯める</div>
                <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.85 }}>通常5〜45PT・裏10〜60PT・タイムアタック(5問以上正解)+15PT（サバイバル1日上限{DAILY_SURVIVAL_PT_CAP}PT）</div>
              </div>
            </button>

            <button
              type="button"
              className="neo-btn neo-btn-yellow"
              onClick={() => {
                setWalletOpen(false);
                requestNavigate('gacha');
              }}
            >
              <Gift size={18} aria-hidden="true" />
              <div style={{ textAlign: 'left', flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 900 }}>ガチャで使う</div>
                <div style={{ fontSize: 11, fontWeight: 800, opacity: 0.85 }}>
                  {ownedCount >= TREND_CARDS.length
                    ? '全30種コンプ済！重複コレクションも楽しめます'
                    : '1回 15 Z-PT ／ 5連 50 Z-PT ／ 未所持確定 80 Z-PT'}
                </div>
              </div>
            </button>
          </div>
        </div>
      </Modal>

      {/* Portal Modal: Initial Sound ON/OFF Selection */}
      <Modal
        open={soundPromptOpen}
        onClose={() => chooseSoundPreference(false)}
        ariaLabelledBy="sound-prompt-title"
        maxWidth={380}
      >
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: '#4ADEAA',
              color: '#121A18',
              border: '2.5px solid #121A18',
              boxShadow: '3px 3px 0 #121A18',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-hidden="true"
          >
            <SpeakerHigh size={28} />
          </div>

          <h2 id="sound-prompt-title" style={{ margin: '2px 0 0', fontSize: 19, fontWeight: 900 }}>
            効果音をオンにしますか？
          </h2>

          <p className="body-copy" style={{ margin: 0, fontSize: 13 }}>
            クイズの正解・不正解音や早押しカウントダウン、ガチャ演出が楽しめます！
          </p>

          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 9, marginTop: 6 }}>
            <button
              type="button"
              className="neo-btn"
              onClick={() => chooseSoundPreference(true)}
            >
              <SpeakerHigh size={19} aria-hidden="true" />
              <span>音ありで遊ぶ（おすすめ）</span>
            </button>

            <button
              type="button"
              className="neo-btn neo-btn-white neo-btn-sm"
              onClick={() => chooseSoundPreference(false)}
            >
              <SpeakerSlash size={17} aria-hidden="true" />
              <span>ミュートで遊ぶ</span>
            </button>
          </div>

          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 2 }}>
            ※ 右上のスピーカーボタンでいつでも切替できます
          </div>
        </div>
      </Modal>

      {/* Portal Modal: Comprehensive Credits & References */}
      <Modal
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
        ariaLabelledBy="credits-modal-title"
        maxWidth={560}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 id="credits-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 6 }}>
            <FileText size={18} color="var(--pink-btn)" aria-hidden="true" />
            <span>クレジット・引用・参考資料一覧</span>
          </h2>
          <button
            type="button"
            className="icon-btn"
            style={{ minHeight: 34, padding: '4px 9px' }}
            onClick={() => setCreditsOpen(false)}
            aria-label="閉じる"
          >
            <X size={15} />
          </button>
        </div>

        <div
          className="body-copy"
          style={{
            fontSize: 12.5,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            maxHeight: '68vh',
            overflowY: 'auto',
            paddingRight: 4,
          }}
        >
          <div className="soft-panel">
            <div style={{ fontWeight: 900, marginBottom: 4 }}>👤 企画・制作</div>
            <a
              href="https://x.com/tanasuke_fw"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--pink-text)', fontWeight: 900, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <span>@tanasuke_fw（https://x.com/tanasuke_fw）</span>
              <ArrowSquareOut size={13} aria-hidden="true" />
            </a>
          </div>

          <div className="soft-panel">
            <div style={{ fontWeight: 900, marginBottom: 6 }}>📊 引用・参考にした公式調査・ランキングデータ</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 }}>
              <li>
                <a href="https://www.cyberagent.co.jp/news/detail/id=34093" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社サイバーエージェント 次世代生活研究所「Z世代ヒットトレンドランキング2026」（2026年11月調査／全国17〜59歳男女1,114名）
                </a>
              </li>
              <li>
                <a href="https://simeji.me/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  バイドゥ株式会社「Simeji presents Z世代トレンドアワード2026」（13〜29歳・11,443名調査）
                </a>
              </li>
              <li>
                <a href="https://shibuya109lab.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社SHIBUYA109エンタテイメント「SHIBUYA109 lab. トレンド大賞2026」（15〜24歳女性676名調査）
                </a>
              </li>
              <li>
                <a href="https://cm-marketinglab.mynavi.jp/teenslab/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社マイナビ「マイナビティーンズラボ 2026年10代女子が選ぶトレンドランキング」
                </a>
              </li>
              <li>
                <a href="https://mery.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社MERY「2026年Z世代トレンドランキング」（Z世代男女1,000名調査）
                </a>
              </li>
              <li>
                <a href="https://www.jiyu.co.jp/singo/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社自由国民社「2026 T&amp;D保険グループ 新語・流行語大賞」（2026年12月公式発表）
                </a>
              </li>
              <li>
                <a href="https://www.sanseido-publ.co.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社三省堂 辞書を編む人が選ぶ「今年の新語2026」
                </a>
              </li>
              <li>
                <a href="https://nettrend100.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社ドワンゴ・ピクシブ株式会社「ネット流行語100 2026」
                </a>
              </li>
              <li>
                <a href="https://xtrend.nikkei.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社日経BP『日経トレンディ』「2026年ヒット商品ベスト30」
                </a>
              </li>
              <li>
                <a href="https://searchaward.yahoo.co.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  LINEヤフー株式会社「Yahoo!検索大賞 2026」
                </a>
              </li>
              <li>
                <a href="https://amf.tokyo.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  株式会社AMF「JC・JK流行語大賞 2026」
                </a>
              </li>
              <li>
                <a href="https://www.zet.tokyo/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  αZ総研（旧・Z総研／N.D.Promotion等）「αZ世代が選ぶ2026年トレンドランキング」
                </a>
              </li>
              <li>
                <a href="https://www.kanken.or.jp/kotoshinokanji/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  日本漢字能力検定協会「今年の漢字 2026」／ 本屋大賞・マンガ大賞・日本ゲーム大賞 2026
                </a>
              </li>
              <li>
                <a href="https://www.billboard-japan.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>
                  Billboard JAPAN・Spotify 2026年年間ランキング ／ TikTokトレンド大賞 2026 ／ JOC公式記録
                </a>
              </li>
            </ul>
          </div>

          <div className="soft-panel">
            <div style={{ fontWeight: 900, marginBottom: 6 }}>
              🔗 問題解説・元ネタ確認で参照した公式サイト・公式動画（{officialCreditLinks.length}件）
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {officialCreditLinks.map((item) => (
                <li key={item.url}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'inherit', fontWeight: 700, wordBreak: 'break-all' }}
                  >
                    {item.trend}：{item.label}（{item.url}）
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="soft-panel">
            <div style={{ fontWeight: 900, marginBottom: 5 }}>🛠️ 使用技術・フォント・アイコン</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <li>Google Fonts（Dela Gothic One / Zen Maru Gothic / JetBrains Mono）</li>
              <li>Phosphor Icons（Duotone / MIT） / canvas-confetti / node-qrcode / React / Vite</li>
              <li>効果音：Web Audio API によるブラウザ内オリジナル合成音</li>
            </ul>
          </div>
        </div>
      </Modal>

      {/* Portal Modal: Privacy & Disclaimer */}
      <Modal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        ariaLabelledBy="about-modal-title"
        maxWidth={440}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 id="about-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={18} color="#00A846" aria-hidden="true" />
            <span>免責事項・プライバシーポリシー</span>
          </h2>
          <button
            type="button"
            className="icon-btn"
            style={{ minHeight: 34, padding: '4px 9px' }}
            onClick={() => setAboutOpen(false)}
            aria-label="閉じる"
          >
            <X size={15} />
          </button>
        </div>
        <div className="body-copy" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 9 }}>
          <p style={{ margin: 0 }}>
            <strong>1. 非公式の無料エンタメサイトについて</strong>
            <br />
            本サイトは個人制作の非公式・完全無料エンタメアプリです（課金要素・換金性のある景品はありません）。各問題・ランキング・トレカに記載された企業・団体・個人・作品・商標等の権利はすべて各権利者様に帰属し、本サイトとは一切関係ありません。
          </p>
          <p style={{ margin: 0 }}>
            <strong>2. 引用している公開調査データ（出典）</strong>
            <br />
            ・<a href="https://www.cyberagent.co.jp/news/detail/id=34093" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>サイバーエージェント次世代生活研究所「Z世代ヒットトレンドランキング2026」</a>
            <br />
            ・<a href="https://simeji.me/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>バイドゥ株式会社「Simeji presents Z世代トレンドアワード2026」</a>
            <br />
            ・<a href="https://shibuya109lab.jp/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>株式会社SHIBUYA109エンタテイメント「SHIBUYA109 lab.トレンド大賞2026」</a>
            <br />
            ・<a href="https://cm-marketinglab.mynavi.jp/teenslab/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>株式会社マイナビ「マイナビティーンズラボ 2026年トレンドランキング」</a>
            <br />
            ・<a href="https://www.jiyu.co.jp/singo/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', fontWeight: 800 }}>株式会社自由国民社「2026 T&amp;D保険グループ 新語・流行語大賞」</a>
          </p>
          <p style={{ margin: 0 }}>
            <strong>3. プライバシー・端末内保存について</strong>
            <br />
            ニックネーム・顔写真アイコン・プレイ記録・トレカ図鑑・Z-PTはお使いのブラウザ内（localStorage / sessionStorage）にのみ保存され、運営サーバーへ送信・保存しません。なお、フォント表示のため Google Fonts へアクセスします。挑戦状URLにはニックネームとスコアのみが含まれるため、本名等の個人情報は入力しないでください。
          </p>
          <p style={{ margin: 0 }}>
            <strong>4. アクセス解析ツールについて</strong>
            <br />
            本サイトでは、UI・問題構成・使いやすさの改善を目的として、Google Analytics 4・PostHog・Cloudflare Web Analytics 等のアクセス解析ツールを利用する場合があります。これらはCookie等を用いて画面のタップ傾向・スクロール・滞在時間・ページ遷移などの行動データを匿名で収集しますが、個人を特定する情報（ニックネーム等の入力テキストや顔写真等）はマスク処理のうえ収集しません。詳細は
            <a
              href="https://policies.google.com/technologies/partner-sites?hl=ja"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', fontWeight: 800, marginLeft: 3 }}
            >
              Googleのプライバシーポリシー
            </a>
            ・
            <a
              href="https://posthog.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', fontWeight: 800, marginLeft: 3 }}
            >
              PostHog Privacy Policy
            </a>
            をご確認ください。ブラウザのCookie無効化によりデータ収集を拒否することも可能です。
          </p>
          <p style={{ margin: 0 }}>
            <strong>5. 制作・お問い合わせ（修正・削除依頼）</strong>
            <br />
            制作：
            <a
              href="https://x.com/tanasuke_fw"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--pink-text)', fontWeight: 900, marginLeft: 4 }}
            >
              @tanasuke_fw（https://x.com/tanasuke_fw）
            </a>
            <br />
            表記の誤りや権利者様からの修正・削除のご連絡は上記Xアカウントまでお願いいたします。確認のうえ速やかに対応いたします。
          </p>
        </div>
      </Modal>

      {/* Portal Modal: Mid-Quiz Safe Exit Confirmation */}
      <Modal
        open={Boolean(pendingNav)}
        onClose={() => setPendingNav(null)}
        ariaLabelledBy="exit-modal-title"
      >
        <h2 id="exit-modal-title" style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 900 }}>
          診断を中断して移動しますか？
        </h2>
        <p className="body-copy" style={{ margin: '0 0 16px', fontSize: 13.5 }}>
          現在までの回答・チェック状況はリセットされます。
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          <button
            type="button"
            className="neo-btn neo-btn-sm"
            onClick={() => {
              playTap();
              setPendingNav(null);
            }}
          >
            診断を続ける
          </button>
          <button
            type="button"
            className="neo-btn neo-btn-white neo-btn-sm"
            onClick={confirmLeave}
          >
            中断して移動
          </button>
        </div>
      </Modal>

      {toast && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </IconContext.Provider>
  );
};

export default App;
