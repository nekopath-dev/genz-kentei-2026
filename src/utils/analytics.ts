/**
 * 行動計測モジュール（Google Analytics 4 / PostHog / Microsoft Clarity マルチ対応・完全無料構成）
 * - 環境変数を1つ設定するだけで自動起動（未設定時はローカルで安全にスキップ）：
 *   1) VITE_GA_ID       : Google Analytics 4 測定ID（例: G-XXXXXXXXXX）
 *   2) VITE_POSTHOG_KEY : PostHog Project API Key（例: phc_xxxx）※月100万イベント＆5,000録画＆ヒートマップ無料
 *      VITE_POSTHOG_HOST: 任意（デフォルト https://us.i.posthog.com、EU環境は https://eu.i.posthog.com）
 *   3) VITE_CLARITY_ID  : Microsoft Clarity Project ID（任意・後方互換）
 * - SPAの画面別滞在時間・設問ごとの離脱地点・挑戦状URLコピー回数・各SNSシェア率・ガチャ＆カスタム行動を網羅計測
 * - プライバシー厳守：ニックネーム・本名・顔写真等の個人情報（PII）は一切送信しません
 */

interface PostHogQueueClient {
  __SV?: number;
  _i?: unknown[];
  init?: (token: string, config?: Record<string, unknown>, name?: string) => void;
  capture?: (eventName: string, properties?: Record<string, unknown>) => void;
  register?: (properties: Record<string, unknown>) => void;
  push?: (args: unknown[]) => void;
}

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] };
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    posthog?: PostHogQueueClient;
    __GENZ_ANALYTICS_LOG__?: Array<{
      ts: number;
      type: 'event' | 'tag';
      name: string;
      value?: string;
    }>;
  }
}

export type AnalyticsScreen = 'home' | 'quiz' | 'gacha' | 'result' | 'dictionary' | 'customizer';

let initialized = false;
let sessionStartMs = Date.now();
let currentScreen: AnalyticsScreen | null = null;
let screenEnteredMs = Date.now();
const visitedScreens = new Set<string>();
let activeQuizState: { mode: string; qNum: number; total: number; startedMs: number } | null = null;
let exitTracked = false;

function recordDevLog(type: 'event' | 'tag', name: string, value?: string) {
  if (typeof window === 'undefined') return;
  if (!import.meta.env.DEV) return;
  if (!window.__GENZ_ANALYTICS_LOG__) window.__GENZ_ANALYTICS_LOG__ = [];
  window.__GENZ_ANALYTICS_LOG__.push({ ts: Date.now(), type, name, value });
  if (window.__GENZ_ANALYTICS_LOG__.length > 300) {
    window.__GENZ_ANALYTICS_LOG__.shift();
  }
}

export function bucketSeconds(sec: number): string {
  if (sec <= 3) return '0-3s';
  if (sec <= 10) return '4-10s';
  if (sec <= 30) return '11-30s';
  if (sec <= 60) return '31-60s';
  if (sec <= 180) return '1-3m';
  if (sec <= 600) return '3-10m';
  return '10m+';
}

export function bucketPurity(purity: number): string {
  if (purity >= 95) return '95-100';
  if (purity >= 72) return '72-94';
  if (purity >= 50) return '50-71';
  if (purity >= 30) return '30-49';
  return '0-29';
}

/** セッション属性・スーパープロパティ登録（GA4 / PostHog / Clarity 横断） */
export function setAnalyticsTag(key: string, value: string | string[]) {
  if (typeof window === 'undefined') return;
  const serialized = Array.isArray(value) ? value.join(',') : String(value);
  recordDevLog('tag', key, serialized);
  try {
    window.clarity?.('set', key, value);
  } catch {
    // Ignore third-party script errors
  }
  try {
    window.posthog?.register?.({ [key]: serialized });
  } catch {
    // Ignore
  }
}

/** カスタムイベント送信（GA4 / PostHog / Clarity すべてへ同時送信） */
export function trackEvent(eventName: string, tags?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return;
  if (tags) {
    for (const [k, v] of Object.entries(tags)) {
      if (v === undefined || v === null) continue;
      setAnalyticsTag(k, String(v));
    }
  }
  recordDevLog('event', eventName);
  try {
    window.clarity?.('event', eventName);
  } catch {
    // Ignore
  }
  try {
    window.gtag?.('event', eventName, tags ?? {});
  } catch {
    // Ignore
  }
  try {
    window.posthog?.capture?.(eventName, tags ?? {});
  } catch {
    // Ignore
  }
}

function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  const w = window.innerWidth;
  if (w < 720) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getSafeReferrerHost(): string {
  try {
    if (!document.referrer) return 'direct';
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host || 'direct';
  } catch {
    return 'direct';
  }
}

function injectClarityScript(projectId: string) {
  if (typeof document === 'undefined' || !projectId) return;
  if (document.getElementById('ms-clarity-script')) return;

  window.clarity =
    window.clarity ||
    function (...args: unknown[]) {
      (window.clarity!.q = window.clarity!.q || []).push(args);
    };

  const script = document.createElement('script');
  script.id = 'ms-clarity-script';
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`;
  document.head.appendChild(script);
}

function injectGaScript(gaId: string) {
  if (typeof document === 'undefined' || !gaId) return;
  if (document.getElementById('ga4-script')) return;
  window.dataLayer = window.dataLayer || [];
  // IMPORTANT: Google gtag.js ONLY processes `arguments` objects (IArguments), NOT plain Arrays!
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', gaId, { send_page_view: false });

  const script = document.createElement('script');
  script.id = 'ga4-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(script);
}

function injectPostHogScript(apiKey: string, apiHost: string) {
  if (typeof document === 'undefined' || !apiKey) return;
  if (document.getElementById('posthog-script')) return;

  const cleanHost = apiHost.replace(/\/+$/, '');
  const assetHost = cleanHost.includes('eu.i.posthog.com')
    ? 'https://eu-assets.i.posthog.com'
    : 'https://us-assets.i.posthog.com';

  // Official lightweight PostHog pre-load stub so early events/tags queue safely before array.js loads
  const stub: unknown[] & PostHogQueueClient = [] as unknown as unknown[] & PostHogQueueClient;
  stub._i = [];
  const methods = ['capture', 'register', 'identify', 'reset', 'opt_out_capturing'];
  methods.forEach((m) => {
    (stub as unknown as Record<string, unknown>)[m] = (...args: unknown[]) => {
      stub.push([m, ...args]);
    };
  });
  stub.init = (token: string, config?: Record<string, unknown>, name?: string) => {
    stub._i!.push([token, config, name]);
  };
  stub.__SV = 1;
  window.posthog = stub;

  stub.init(apiKey, {
    api_host: cleanHost,
    person_profiles: 'identified_only',
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    enable_heatmaps: true,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: '[data-clarity-mask="true"]',
    },
  });

  const script = document.createElement('script');
  script.id = 'posthog-script';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `${assetHost}/static/array.js`;
  document.head.appendChild(script);
}

/** 離脱時の最終画面・滞在時間・クイズ途中離脱位置を記録 */
function recordExitSnapshot() {
  if (exitTracked) return;
  exitTracked = true;
  const now = Date.now();
  const totalSec = Math.max(0, Math.round((now - sessionStartMs) / 1000));
  const screenSec = Math.max(0, Math.round((now - screenEnteredMs) / 1000));
  const totalBucket = bucketSeconds(totalSec);
  const screenBucket = bucketSeconds(screenSec);

  setAnalyticsTag('session_duration_bucket', totalBucket);
  if (currentScreen) {
    setAnalyticsTag('exit_screen', currentScreen);
    setAnalyticsTag('exit_screen_dwell', screenBucket);
    trackEvent(`exit_from_${currentScreen}`, {
      exit_screen: currentScreen,
      exit_screen_dwell: screenBucket,
      session_duration_bucket: totalBucket,
      total_sec: totalSec,
    });
  }
  if (activeQuizState) {
    const dropLabel = `${activeQuizState.mode}_q${activeQuizState.qNum}`;
    setAnalyticsTag('quiz_drop_at', dropLabel);
    trackEvent('quiz_dropoff_mid_session', {
      quiz_drop_at: dropLabel,
      quiz_mode: activeQuizState.mode,
      quiz_q_num: activeQuizState.qNum,
    });
  }
}

export function initAnalytics(opts: {
  hasPlayedBefore: boolean;
  hasChallengeParam: boolean;
  themeMode: 'light' | 'dark';
  soundMuted: boolean;
}) {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  sessionStartMs = Date.now();

  const clarityId = (import.meta.env.VITE_CLARITY_ID ?? '').trim();
  const gaId = (import.meta.env.VITE_GA_ID ?? '').trim();
  const posthogKey = (import.meta.env.VITE_POSTHOG_KEY ?? '').trim();
  const posthogHost = (import.meta.env.VITE_POSTHOG_HOST ?? 'https://us.i.posthog.com').trim();

  if (gaId) {
    injectGaScript(gaId);
  }
  if (posthogKey) {
    injectPostHogScript(posthogKey, posthogHost);
  }
  if (clarityId) {
    injectClarityScript(clarityId);
  }

  const entrySource = opts.hasChallengeParam ? 'challenge_url' : 'organic_or_sns';
  const deviceType = getDeviceType();
  const refHost = getSafeReferrerHost();
  const visitType = opts.hasPlayedBefore ? 'returning' : 'first_visit';

  setAnalyticsTag('device_type', deviceType);
  setAnalyticsTag('entry_source', entrySource);
  setAnalyticsTag('referrer_host', refHost);
  setAnalyticsTag('visit_type', visitType);
  setAnalyticsTag('theme_mode', opts.themeMode);
  setAnalyticsTag('sound_state', opts.soundMuted ? 'muted' : 'on');

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source');
    const utmMedium = params.get('utm_medium');
    const utmCampaign = params.get('utm_campaign');
    if (utmSource) setAnalyticsTag('utm_source', utmSource.slice(0, 40));
    if (utmMedium) setAnalyticsTag('utm_medium', utmMedium.slice(0, 40));
    if (utmCampaign) setAnalyticsTag('utm_campaign', utmCampaign.slice(0, 40));
  } catch {
    // Ignore malformed query
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      recordExitSnapshot();
    } else if (document.visibilityState === 'visible') {
      exitTracked = false;
    }
  });
  window.addEventListener('pagehide', recordExitSnapshot);
}

/** SPA画面遷移の計測（前画面の滞在時間バケット＋現在画面タグ＋画面到達イベント） */
export function trackScreenView(next: AnalyticsScreen) {
  if (typeof window === 'undefined') return;
  if (currentScreen === next) return;
  const now = Date.now();
  let prevDwellBucket: string | undefined;
  const prevScreen = currentScreen;
  if (prevScreen) {
    const dwellSec = Math.max(0, Math.round((now - screenEnteredMs) / 1000));
    prevDwellBucket = bucketSeconds(dwellSec);
    setAnalyticsTag(`dwell_${prevScreen}`, prevDwellBucket);
  }
  currentScreen = next;
  screenEnteredMs = now;
  visitedScreens.add(next);

  setAnalyticsTag('current_screen', next);
  setAnalyticsTag('visited_screens', Array.from(visitedScreens));
  trackEvent(`screen_view_${next}`, {
    screen_name: next,
    ...(prevScreen && prevDwellBucket
      ? { prev_screen: prevScreen, prev_screen_dwell: prevDwellBucket }
      : {}),
  });

  try {
    window.gtag?.('event', 'page_view', {
      page_path: `/${next}`,
      page_location: `${window.location.origin}/#${next}`,
      page_title: document.title,
    });
  } catch {
    // Ignore
  }
  try {
    window.posthog?.capture?.('$pageview', {
      $current_url: `${window.location.origin}/#${next}`,
      screen_name: next,
    });
  } catch {
    // Ignore
  }
}

/** クイズ進行中の現在設問を追跡（途中離脱した何問目かを正確に記録） */
export function setActiveQuizProgress(mode: string, qNum: number, total: number) {
  if (!activeQuizState || activeQuizState.mode !== mode) {
    activeQuizState = { mode, qNum, total, startedMs: Date.now() };
  } else {
    activeQuizState.qNum = qNum;
    activeQuizState.total = total;
  }
  setAnalyticsTag('quiz_progress_last', `${mode}_q${qNum}`);
}

export function clearActiveQuizProgress(): number {
  const durSec = activeQuizState
    ? Math.max(1, Math.round((Date.now() - activeQuizState.startedMs) / 1000))
    : 0;
  activeQuizState = null;
  return durSec;
}
