import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Copy,
  CreditCard,
  Dices,
  Download,
  ExternalLink,
  IdCard,
  MessageCircle,
  PackageOpen,
  Receipt,
  RefreshCw,
  RotateCcw,
  Share2,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  buildChallengeUrl,
  buildShareText,
  ChallengeData,
  DiagnosisResult,
  MODE_LABELS,
  RANDOM_NICKNAMES,
} from '../utils/scoring';
import { RARITY_META, TREND_CARDS, TrendCard } from '../data/cards';
import { CollectionState } from '../utils/storage';
import {
  renderArchetypeCardAsset,
  renderLicenseCardAsset,
  renderReceiptCardAsset,
  RenderedCardAsset,
} from '../utils/shareCard';
import { copyTextSafely } from '../utils/clipboard';
import { playFanfare, playRetroReveal, playScanBeep, playTap } from '../utils/sound';
import { RadarChart } from './RadarChart';

interface ResultViewProps {
  result: DiagnosisResult;
  allMastered: boolean;
  collection: CollectionState;
  unlockedCardsCount: number;
  challenge: ChallengeData | null;
  onNicknameChange: (nextName: string) => void;
  onEquipCard: (cardId: string | null) => void;
  onReplaySameMode: () => void;
  onRetryHome: () => void;
  onTryHard: () => void;
  onTrySameChallengeMode: (mode: ChallengeData['mode']) => void;
  onOpenGacha: () => void;
  onOpenDictionary: () => void;
  onToast: (msg: string) => void;
}

const SCAN_STEPS = [
  '1,114人の公式データと照合中…',
  '世代間ギャップ＆界隈を解析中…',
  'Z世代免許証＆脳内レシートを発行中🪪',
];

export const ResultView: React.FC<ResultViewProps> = ({
  result,
  allMastered,
  collection,
  unlockedCardsCount,
  challenge,
  onNicknameChange,
  onEquipCard,
  onReplaySameMode,
  onRetryHome,
  onTryHard,
  onTrySameChallengeMode,
  onOpenGacha,
  onOpenDictionary,
  onToast,
}) => {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [scanning, setScanning] = useState(!prefersReduced);
  const [scanIdx, setScanIdx] = useState(0);
  const [cardTab, setCardTab] = useState<'license' | 'archetype' | 'receipt'>('license');
  const [licenseAsset, setLicenseAsset] = useState<RenderedCardAsset | null>(null);
  const [archetypeAsset, setArchetypeAsset] = useState<RenderedCardAsset | null>(null);
  const [receiptAsset, setReceiptAsset] = useState<RenderedCardAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const [editName, setEditName] = useState(result.nickname === '名無しのZ民' ? '' : result.nickname);
  const [expandedLogIdx, setExpandedLogIdx] = useState<number | null>(null);

  const ownedCards: TrendCard[] = React.useMemo(() => {
    const ownedSet = new Set(collection.ownedIds);
    const order = { LR: 0, UR: 1, SSR: 2, SR: 3, R: 4 };
    return TREND_CARDS.filter((c) => ownedSet.has(c.id)).sort(
      (a, b) => order[a.rarity] - order[b.rarity] || a.item.rank - b.item.rank
    );
  }, [collection.ownedIds]);

  const equippedCard: TrendCard | null = React.useMemo(() => {
    if (!collection.equippedCardId) return null;
    return ownedCards.find((c) => c.id === collection.equippedCardId) ?? null;
  }, [collection.equippedCardId, ownedCards]);

  const [dispPurity, setDispPurity] = useState(prefersReduced ? result.purity : 0);
  const [dispAge, setDispAge] = useState(prefersReduced ? result.mentalAge : 50);
  const [dispDev, setDispDev] = useState(prefersReduced ? result.deviation : 40);

  const celebratedRef = useRef(false);
  const nameDebounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (prefersReduced) {
      setScanning(false);
      return;
    }
    setScanning(true);
    setScanIdx(0);
    playScanBeep(0);
    const t1 = window.setTimeout(() => {
      setScanIdx(1);
      playScanBeep(1);
    }, 480);
    const t2 = window.setTimeout(() => {
      setScanIdx(2);
      playScanBeep(2);
    }, 960);
    const t3 = window.setTimeout(() => {
      setScanning(false);
    }, 1420);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (scanning) return;

    if (!celebratedRef.current) {
      celebratedRef.current = true;
      if (result.purity < 32) {
        playRetroReveal();
      } else {
        playFanfare();
      }
      if (!prefersReduced) {
        import('canvas-confetti')
          .then((mod) => {
            const fire = mod.default;
            if (result.purity >= 90) {
              fire({
                particleCount: 100,
                spread: 75,
                origin: { y: 0.55 },
                colors: ['#FFE600', '#FFD000', '#C8FF2E', '#FF2E93', '#00D4FF'],
                disableForReducedMotion: true,
              });
            } else if (result.purity >= 60) {
              fire({
                particleCount: 70,
                spread: 65,
                origin: { y: 0.55 },
                colors: ['#C8FF2E', '#00D4FF', '#FFE600'],
                disableForReducedMotion: true,
              });
            } else {
              fire({
                particleCount: 38,
                spread: 60,
                origin: { y: 0.6 },
                colors: ['#A78BFA', '#C8FF2E', '#FFE600'],
                disableForReducedMotion: true,
              });
            }
          })
          .catch(() => {});
      }
    }

    if (prefersReduced) {
      setDispPurity(result.purity);
      setDispAge(result.mentalAge);
      setDispDev(result.deviation);
      return;
    }

    const start = performance.now();
    const duration = 680;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDispPurity(Math.round(result.purity * eased));
      setDispAge(Math.round(52 + (result.mentalAge - 52) * eased));
      setDispDev(Math.round(36 + (result.deviation - 36) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scanning, result.purity, result.mentalAge, result.deviation, prefersReduced]);

  useEffect(() => {
    let cancelled = false;
    let localLic: RenderedCardAsset | null = null;
    let localArch: RenderedCardAsset | null = null;
    let localRec: RenderedCardAsset | null = null;

    setRendering(true);
    Promise.all([
      renderLicenseCardAsset(result, allMastered, equippedCard),
      renderArchetypeCardAsset(result, equippedCard),
      renderReceiptCardAsset(result, equippedCard),
    ])
      .then(([lic, arch, rec]) => {
        if (cancelled) {
          URL.revokeObjectURL(lic.objectUrl);
          URL.revokeObjectURL(arch.objectUrl);
          URL.revokeObjectURL(rec.objectUrl);
          return;
        }
        localLic = lic;
        localArch = arch;
        localRec = rec;
        setLicenseAsset(lic);
        setArchetypeAsset(arch);
        setReceiptAsset(rec);
        setRendering(false);
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      if (localLic) URL.revokeObjectURL(localLic.objectUrl);
      if (localArch) URL.revokeObjectURL(localArch.objectUrl);
      if (localRec) URL.revokeObjectURL(localRec.objectUrl);
    };
  }, [result, allMastered, equippedCard]);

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

  const activeAsset =
    cardTab === 'license' ? licenseAsset : cardTab === 'archetype' ? archetypeAsset : receiptAsset;
  const canNativeFileShare =
    typeof navigator !== 'undefined' &&
    Boolean(activeAsset && navigator.canShare?.({ files: [activeAsset.file] }));

  const handleNativeShareImage = async () => {
    playTap();
    if (!activeAsset) return;
    try {
      await navigator.share({
        title: 'Z世代検定 2026',
        text: buildShareText(result, challenge),
        files: [activeAsset.file],
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload(cardTab);
      }
    }
  };

  const handleDownload = (type: 'license' | 'archetype' | 'receipt') => {
    playTap();
    const asset =
      type === 'license' ? licenseAsset : type === 'archetype' ? archetypeAsset : receiptAsset;
    if (!asset) return;
    const a = document.createElement('a');
    a.href = asset.objectUrl;
    a.download = asset.file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast(
      type === 'license'
        ? '🪪 免許証を保存しました！反応しない場合は画像を長押し保存してね'
        : type === 'archetype'
          ? '🎴 16タイプ・キャラカードを保存しました！SNSに貼ろう！'
          : '🧾 脳内レシートを保存しました！ストーリーに貼ろう！'
    );
  };

  const handleShareX = () => {
    playTap();
    const text = buildShareText(result, challenge);
    const challengeUrl = buildChallengeUrl(result);
    const intent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(challengeUrl)}`;
    window.open(intent, '_blank', 'noopener,noreferrer');
  };

  const handleShareLine = () => {
    playTap();
    const text = `${buildShareText(result, challenge)}\n${buildChallengeUrl(result)}`;
    const lineUrl = `https://line.me/R/share?text=${encodeURIComponent(text)}`;
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyChallenge = async () => {
    playTap();
    const url = buildChallengeUrl(result);
    const msg = challenge
      ? `${buildShareText(result, challenge)}\n${url}`
      : `🔥【Z世代検定2026 挑戦状】\n${result.nickname}の記録：Z世代純度 ${result.purity}%（${result.grade}・脳内${result.mentalAge}歳）\nこの記録、超えられる？👇\n${url}`;
    const ok = await copyTextSafely(msg);
    onToast(ok ? '⚔️ 挑戦状リンクをコピーしました！友達に送ろう！' : 'コピーに失敗しました');
  };

  const handleCopyText = async () => {
    playTap();
    const ok = await copyTextSafely(buildShareText(result, challenge));
    onToast(ok ? '📋 シェア用テキストをコピーしました！' : 'コピーに失敗しました');
  };

  if (scanning) {
    return (
      <section
        className="neo-card pop-in"
        aria-live="polite"
        style={{
          background: '#141414',
          color: '#FFFFFF',
          textAlign: 'center',
          padding: '48px 20px',
          minHeight: 360,
          maxWidth: 520,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <div style={{ fontSize: 54 }} className="pulse-urgent" aria-hidden="true">
          🪪
        </div>
        <h1 className="display-font" style={{ margin: 0, fontSize: 23, color: '#C8FF2E' }}>
          Z世代純度を解析中…
        </h1>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#EAEAEA' }}>
          {SCAN_STEPS[scanIdx]}
        </p>
        <div className="bar-track" style={{ maxWidth: 260, height: 12, background: '#333' }}>
          <div
            className="bar-fill"
            style={{
              width: `${((scanIdx + 1) / SCAN_STEPS.length) * 100}%`,
              background: '#C8FF2E',
            }}
          />
        </div>
      </section>
    );
  }

  const challengeDiff = challenge ? result.purity - challenge.purity : null;
  const challengeModeMismatch = challenge && challenge.mode !== result.mode;

  return (
    <div className="pop-in result-layout">
      {/* LEFT COLUMN (PC) / TOP (Mobile): Score, Radar, Log & Next Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {challenge && challengeDiff !== null && (
          <section
            className="challenge-banner pop-in"
            style={{
              background:
                challengeDiff > 0
                  ? 'linear-gradient(90deg, #007A33 0%, #007799 100%)'
                  : challengeDiff === 0
                    ? 'linear-gradient(90deg, #996300 0%, #B83A00 100%)'
                    : 'linear-gradient(90deg, #5B21B6 0%, #B8005A 100%)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 900, fontSize: 15 }}>
              <Trophy size={19} aria-hidden="true" />
              <span>
                {challengeDiff > 0
                  ? `勝利！！${challenge.name}さんを +${challengeDiff}% 差で撃破！`
                  : challengeDiff === 0
                    ? `完全ドロー！${challenge.name}さんと純度シンクロ100%！`
                    : `惜敗…！${challenge.name}さんに ${Math.abs(challengeDiff)}% 差で敗北！`}
              </span>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 4 }}>
              あなた：{result.purity}% vs {challenge.name}：{challenge.purity}%
              {challengeModeMismatch && '（※参考記録：別モード対決）'}
            </div>
            {challengeModeMismatch && (
              <button
                type="button"
                className="neo-btn neo-btn-yellow neo-btn-sm"
                style={{ marginTop: 9 }}
                onClick={() => onTrySameChallengeMode(challenge.mode)}
              >
                <Swords size={15} aria-hidden="true" />
                <span>同じ「{MODE_LABELS[challenge.mode]}」でガチ再戦する！</span>
              </button>
            )}
          </section>
        )}

        {/* Hero Score Card */}
        <section
          className="neo-card"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF0 100%)',
            textAlign: 'center',
            padding: '20px 16px 16px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
            <span
              className="sticker-tag"
              style={{
                background: result.passed ? '#007A33' : '#141414',
                color: result.passed ? '#FFFFFF' : '#FFE600',
                fontSize: 12.5,
                padding: '4px 12px',
              }}
            >
              {result.passed ? '🎉 検定 合格！' : '💀 検定 不合格'}
            </span>
            <span
              className="sticker-tag mono-font"
              style={{
                background: result.archetype.primaryColor,
                color: '#FFFFFF',
                fontSize: 13,
                padding: '4px 12px',
              }}
            >
              TYPE: {result.archetype.code}
            </span>
            <span
              className="sticker-tag"
              style={{
                background: result.gradeColor,
                color: result.gradeTextColor,
                fontSize: 12.5,
                padding: '4px 12px',
              }}
            >
              {result.gradeEmoji} {result.grade}
            </span>
          </div>

          <h1 className="display-font" style={{ margin: '0 0 4px', fontSize: 23, lineHeight: 1.3 }}>
            {result.title}
          </h1>
          <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 800, color: 'var(--pink-text)' }}>
            {result.subtitle}
          </p>
          <p style={{ margin: '0 0 14px', fontSize: 12.5, fontWeight: 900, color: '#141414' }}>
            {result.viralHook}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              marginBottom: 12,
            }}
          >
            <div style={{ background: '#141414', color: '#C8FF2E', borderRadius: 16, padding: '11px 6px', border: '2.5px solid #141414' }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#FFFFFF' }}>Z世代純度</div>
              <div className="mono-font" style={{ fontSize: 29, fontWeight: 800, lineHeight: 1.15 }}>
                {dispPurity}%
              </div>
            </div>

            <div style={{ background: '#FFE600', color: '#141414', borderRadius: 16, padding: '11px 6px', border: '2.5px solid #141414' }}>
              <div style={{ fontSize: 11.5, fontWeight: 800 }}>脳内年齢</div>
              <div className="mono-font" style={{ fontSize: 27, fontWeight: 800, lineHeight: 1.15 }}>
                {dispAge}
                <span style={{ fontSize: 14 }}>歳</span>
              </div>
            </div>

            <div style={{ background: '#E0FAFF', color: '#141414', borderRadius: 16, padding: '11px 6px', border: '2.5px solid #141414' }}>
              <div style={{ fontSize: 11.5, fontWeight: 800 }}>Z世代偏差値</div>
              <div className="mono-font" style={{ fontSize: 29, fontWeight: 800, lineHeight: 1.15 }}>
                {dispDev}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <span
              style={{
                background: '#FFF7DF',
                border: '1.5px solid #141414',
                borderRadius: 999,
                padding: '3px 10px',
                fontSize: 12,
                fontWeight: 900,
              }}
            >
              🪙 クリア報酬 +30 Z-PT 獲得！
            </span>
            {unlockedCardsCount > 0 && (
              <span
                style={{
                  background: '#F2FFE0',
                  border: '1.5px solid var(--green-text)',
                  color: 'var(--green-text)',
                  borderRadius: 999,
                  padding: '3px 10px',
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                🎴 新規トレカ {unlockedCardsCount}枚 図鑑解放！
              </span>
            )}
            {result.speedBonusPct > 0 && (
              <span
                style={{
                  background: '#FFE8F4',
                  border: '1.5px solid var(--pink-btn)',
                  color: 'var(--pink-btn)',
                  borderRadius: 999,
                  padding: '3px 10px',
                  fontSize: 12,
                  fontWeight: 900,
                }}
              >
                ⚡ 早押しボーナス +{result.speedBonusPct}%
              </span>
            )}
          </div>

          <p className="body-copy" style={{ margin: '0 0 12px', textAlign: 'left' }}>
            {result.comment}
          </p>

          <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, textAlign: 'left' }}>
            <div style={{ fontSize: 13, fontWeight: 800 }}>
              🏷️ 認定界隈：<strong>{result.kaiwaiEmoji} {result.kaiwaiName}</strong>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700 }}>
              💘 相性◎：<strong>{result.bestMatch}</strong> ／ 😈 要注意フレネミー：<strong>{result.frenemyMatch}</strong>
            </div>
            <div
              style={{
                marginTop: 3,
                paddingTop: 7,
                borderTop: '1.5px dashed rgba(20,20,20,0.2)',
                fontSize: 12.5,
                fontWeight: 800,
                color: 'var(--pink-text)',
              }}
            >
              🪪 免許の条件等：{result.licenseCondition}
            </div>
          </div>
        </section>

        {/* 5-Axis Radar Chart */}
        <section className="neo-card">
          <h2 style={{ margin: '0 0 4px', fontWeight: 900, fontSize: 15.5 }}>
            📡 5大界隈シンクロ・レーダー
          </h2>
          <p style={{ margin: '0 0 6px', fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
            強いトレンド領域と、これからキャッチアップすべき界隈が一目でわかる！
          </p>
          <RadarChart scores={result.axisScores} />
        </section>

        {/* Collapsible Diagnosis Log */}
        <details className="neo-card log-details" style={{ padding: '14px 16px' }}>
          <summary
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontWeight: 900,
              fontSize: 15,
            }}
          >
            <span>🧾 今回の診断ログを見る（{result.scoreCount}/{result.totalCount}）</span>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <p style={{ margin: '8px 0 10px', fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
            気になったワードをタップすると意味・解説が開きます👇
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {result.receiptItems.map((item, i) => {
              const isOpen = expandedLogIdx === i;
              return (
                <div
                  key={`${item.label}-${i}`}
                  className="soft-panel"
                  style={{
                    padding: '9px 11px',
                    background: item.hit ? '#F2FFE0' : '#F8F8F6',
                  }}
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
                      color: '#141414',
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    <span style={{ lineHeight: 1.4 }}>{item.label}</span>
                    <span
                      className="mono-font"
                      style={{
                        color: item.hit ? 'var(--green-text)' : 'var(--ink-muted)',
                        fontSize: 12,
                        flexShrink: 0,
                      }}
                    >
                      {item.rightText}
                    </span>
                  </button>
                  {isOpen && item.explanation && (
                    <p className="body-copy" style={{ margin: '7px 0 0', fontSize: 13, paddingTop: 7, borderTop: '1px dashed rgba(20,20,20,0.2)' }}>
                      {item.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </details>

        {/* Next Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button type="button" className="neo-btn neo-btn-yellow" onClick={onOpenGacha}>
            <PackageOpen size={18} aria-hidden="true" />
            <span>貯まった Z-PT でトレンドガチャを引く！</span>
          </button>

          {result.mode !== 'hard' && (
            <button type="button" className="neo-btn neo-btn-pink" onClick={onTryHard}>
              <Skull size={18} aria-hidden="true" />
              <span>【裏】激ムズ界隈検定（上世代1.4%の壁）に挑戦！</span>
            </button>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onReplaySameMode}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>もう1回遊ぶ</span>
            </button>
            <button type="button" className="neo-btn neo-btn-cyan neo-btn-sm" onClick={onOpenDictionary}>
              <BookOpen size={15} aria-hidden="true" />
              <span>トレカ図鑑へ</span>
            </button>
          </div>

          <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={onRetryHome}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>トップ画面へ戻る</span>
          </button>
        </div>
      </div>

      {/* RIGHT COLUMN (PC Sticky) / MIDDLE (Mobile): Share Card Studio */}
      <section className="neo-card pc-sticky-col" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontWeight: 900, fontSize: 16 }}>📸 あなた専用カードを発行！</h2>
          <span className="sticker-tag" style={{ fontSize: 11, background: 'var(--lime)' }}>
            SNS保存OK
          </span>
        </div>

        <div className="soft-panel" style={{ padding: '10px 11px' }}>
          <label
            htmlFor="result-name-input"
            style={{ display: 'block', fontSize: 12, fontWeight: 900, marginBottom: 6 }}
          >
            🪪 カードに印字する名前を変更（14文字まで・即時反映）
          </label>
          <div style={{ display: 'flex', gap: 7 }}>
            <input
              id="result-name-input"
              className="neo-input"
              style={{ minHeight: 44, padding: '8px 12px' }}
              type="text"
              maxLength={14}
              placeholder="例：渋谷のドパガキ"
              value={editName}
              onChange={(e) => handleNameInput(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              style={{ flexShrink: 0, background: '#FFE600', borderRadius: 12 }}
              onClick={handleRandomName}
              title="おまかせ通り名を入れる"
            >
              <Dices size={16} aria-hidden="true" />
              <span>おまかせ</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="シェアカードの種類"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'license'}
            className={`tab-btn ${cardTab === 'license' ? 'active' : ''}`}
            style={{ fontSize: 12, padding: '9px 4px' }}
            onClick={() => {
              playTap();
              setCardTab('license');
            }}
          >
            <CreditCard size={14} aria-hidden="true" />
            <span>免許証</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'archetype'}
            className={`tab-btn ${cardTab === 'archetype' ? 'active' : ''}`}
            style={{ fontSize: 12, padding: '9px 4px' }}
            onClick={() => {
              playTap();
              setCardTab('archetype');
            }}
          >
            <IdCard size={14} aria-hidden="true" />
            <span>16タイプ</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cardTab === 'receipt'}
            className={`tab-btn ${cardTab === 'receipt' ? 'active' : ''}`}
            style={{ fontSize: 12, padding: '9px 4px' }}
            onClick={() => {
              playTap();
              setCardTab('receipt');
            }}
          >
            <Receipt size={14} aria-hidden="true" />
            <span>レシート</span>
          </button>
        </div>

        {/* Equipped Gacha Card Customizer! */}
        <div className="soft-panel" style={{ padding: '10px 11px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
            <span style={{ fontSize: 12, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Star size={14} color="#B87A00" aria-hidden="true" />
              ガチャ推しトレカをカードに装着
            </span>
            <span className="mono-font" style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink-muted)' }}>
              所持 {ownedCards.length}/30
            </span>
          </div>
          {ownedCards.length > 0 ? (
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onEquipCard(null);
                }}
                style={{
                  flexShrink: 0,
                  minHeight: 34,
                  padding: '4px 10px',
                  borderRadius: 999,
                  border: '2px solid #141414',
                  background: !equippedCard ? '#141414' : '#FFFFFF',
                  color: !equippedCard ? '#C8FF2E' : '#141414',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                装着なし
              </button>
              {ownedCards.map((c) => {
                const isEq = equippedCard?.id === c.id;
                const rMeta = RARITY_META[c.rarity];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      onEquipCard(c.id);
                      onToast(`★ [${c.rarity}] ${c.item.name} をカードに装着しました！`);
                    }}
                    style={{
                      flexShrink: 0,
                      minHeight: 34,
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: '2px solid #141414',
                      background: isEq ? rMeta.frameBg : '#FFFFFF',
                      color: '#141414',
                      fontSize: 11.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                      boxShadow: isEq ? '2px 2px 0 #141414' : 'none',
                    }}
                  >
                    {c.emoji} [{c.rarity}] {c.item.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              className="neo-btn neo-btn-white neo-btn-sm"
              onClick={onOpenGacha}
            >
              <PackageOpen size={14} aria-hidden="true" />
              <span>無料トレンドガチャで推しトレカを引いて装着する！</span>
            </button>
          )}
        </div>

        <div
          role="tabpanel"
          style={{
            background: '#F2F1EA',
            border: 'var(--border-subtle)',
            borderRadius: 16,
            padding: 10,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <div
            className={(cardTab === 'license' || cardTab === 'archetype') && !rendering ? 'holo-wrap' : undefined}
            style={{
              width: '100%',
              maxWidth: cardTab === 'license' ? '100%' : cardTab === 'archetype' ? 350 : 260,
              aspectRatio:
                cardTab === 'license'
                  ? '1200 / 675'
                  : cardTab === 'archetype'
                    ? '1 / 1'
                    : '900 / 1600',
              background: '#E8E6DC',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {activeAsset && !rendering ? (
              <img
                src={activeAsset.objectUrl}
                alt={
                  cardTab === 'license'
                    ? `${result.nickname}のZ世代認定免許証：${result.archetype.name}・純度${result.purity}%`
                    : cardTab === 'archetype'
                      ? `${result.nickname}の16タイプ診断カード：${result.archetype.code} ${result.archetype.name}`
                      : `${result.nickname}のZ世代脳内レシート：純度${result.purity}%`
                }
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-muted)' }}>
                <Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: 5 }} aria-hidden="true" />
                カードを生成中…
              </span>
            )}
          </div>
        </div>

        <p style={{ margin: '-4px 0 0', fontSize: 11.5, textAlign: 'center', color: 'var(--ink-muted)', fontWeight: 700 }}>
          💡 スマホで保存できない場合は、上の画像を<strong>長押しして「写真に保存」</strong>もできます
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {canNativeFileShare ? (
            <button type="button" className="neo-btn neo-btn-yellow btn-sheen" onClick={handleNativeShareImage}>
              <Share2 size={18} aria-hidden="true" />
              <span>画像ごとSNS・LINEへシェアする</span>
            </button>
          ) : (
            <button type="button" className="neo-btn neo-btn-yellow" onClick={() => handleDownload(cardTab)}>
              <Download size={18} aria-hidden="true" />
              <span>
                {cardTab === 'license'
                  ? '免許証画像を保存する（PNG）'
                  : cardTab === 'archetype'
                    ? '16タイプ・キャラカードを保存する（PNG）'
                    : '脳内レシートを保存する（ストーリー用）'}
              </span>
            </button>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="neo-btn neo-btn-dark neo-btn-sm" onClick={handleShareX}>
              <Share2 size={15} aria-hidden="true" />
              <span>{challenge ? '𝕏 で勝敗を報告' : '𝕏 で結果を晒す'}</span>
              <ExternalLink size={12} aria-hidden="true" />
              <span className="sr-only">（新しいタブで開く）</span>
            </button>
            <button type="button" className="neo-btn neo-btn-line neo-btn-sm" onClick={handleShareLine}>
              <MessageCircle size={15} aria-hidden="true" />
              <span>LINEで友達に送る</span>
              <ExternalLink size={12} aria-hidden="true" />
              <span className="sr-only">（新しいタブで開く）</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={handleCopyChallenge}>
              <Swords size={15} aria-hidden="true" />
              <span>挑戦状URLコピー</span>
            </button>
            <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={handleCopyText}>
              <Copy size={15} aria-hidden="true" />
              <span>テキストをコピー</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
