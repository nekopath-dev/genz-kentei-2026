import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowsOutSimple,
  Camera,
  ChatCircleDots,
  CheckCircle,
  Coins,
  Copy,
  DiceFive,
  DownloadSimple,
  Export,
  Gift,
  IdentificationCard,
  Lock,
  Palette,
  PencilSimple,
  ShareNetwork,
  Sparkle,
  Star,
  Trash,
  X,
} from '@phosphor-icons/react';
import { RARITY_META, TREND_CARDS, TrendCard } from '../data/cards';
import {
  getLicenseStamp,
  getLicenseTheme,
  LICENSE_STAMPS,
  LICENSE_THEMES,
  LicenseStampId,
  LicenseThemeId,
} from '../data/licenseThemes';
import { compressAvatarFile } from '../utils/avatarHelper';
import {
  buildChallengeUrl,
  buildShareText,
  buildStoryCaption,
  ChallengeData,
  createProvisionalSampleResult,
  DiagnosisResult,
  RANDOM_NICKNAMES,
} from '../utils/scoring';
import { copyTextSafely } from '../utils/clipboard';
import { buildLineShareUrl, buildNativeSharePlan } from '../utils/shareFlow';
import {
  LICENSE_STICKER_PCT,
  renderLicenseCardAsset,
  renderStoryCardAsset,
  RenderedCardAsset,
  STORY_STICKER_PCT,
} from '../utils/shareCard';
import { playCorrect, playTap } from '../utils/sound';
import { trackEvent } from '../utils/analytics';
import { AvatarStyleMode, CollectionState } from '../utils/storage';
import { TrendCardArt } from './TrendCardArt';
import { Modal } from './Modal';

export type CustomizerTab = 'theme' | 'card' | 'profile';
type PreviewAspect = 'x' | 'story';

interface HighlightFx {
  key: number;
  label: string;
  area: 'frame' | 'sticker' | 'profile';
  fullFrame: boolean;
}

interface LicenseCustomizerStudioProps {
  nickname: string;
  collection: CollectionState;
  latestResult: DiagnosisResult | null;
  allMastered: boolean;
  challenge?: ChallengeData | null;
  customAvatarUrl: string | null;
  avatarStyle: AvatarStyleMode;
  initialTab?: CustomizerTab;
  onNicknameChange: (nextName: string) => void;
  onCustomAvatarChange: (nextDataUrl: string | null) => void;
  onAvatarStyleChange: (nextStyle: AvatarStyleMode) => void;
  onEquipCard: (cardId: string | null) => void;
  onSelectTheme: (themeId: LicenseThemeId) => void;
  onSelectStamp: (stampId: LicenseStampId) => void;
  onOpenGacha: () => void;
  onGoToQuizHome: () => void;
  onBack?: () => void;
  onToast: (msg: string) => void;
}

const TAB_ORDER: CustomizerTab[] = ['theme', 'card', 'profile'];

export const LicenseCustomizerStudio: React.FC<LicenseCustomizerStudioProps> = ({
  nickname,
  collection,
  latestResult,
  allMastered,
  challenge = null,
  customAvatarUrl,
  avatarStyle,
  initialTab = 'theme',
  onNicknameChange,
  onCustomAvatarChange,
  onAvatarStyleChange,
  onEquipCard,
  onSelectTheme,
  onSelectStamp,
  onOpenGacha,
  onGoToQuizHome,
  onBack,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizerTab>(initialTab);
  const [aspect, setAspect] = useState<PreviewAspect>('x');
  const [editName, setEditName] = useState(nickname);
  const [licenseAsset, setLicenseAsset] = useState<RenderedCardAsset | null>(null);
  const [storyAsset, setStoryAsset] = useState<RenderedCardAsset | null>(null);
  const [rendering, setRendering] = useState(true);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [highlight, setHighlight] = useState<HighlightFx | null>(null);

  const nameDebounceRef = useRef<number | null>(null);
  const pendingNameRef = useRef<string | null>(null);
  const onNicknameChangeRef = useRef(onNicknameChange);
  onNicknameChangeRef.current = onNicknameChange;
  const fxTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEditName(nickname);
  }, [nickname]);

  useEffect(() => {
    return () => {
      if (nameDebounceRef.current) {
        window.clearTimeout(nameDebounceRef.current);
        nameDebounceRef.current = null;
      }
      if (pendingNameRef.current !== null) {
        onNicknameChangeRef.current(pendingNameRef.current);
        pendingNameRef.current = null;
      }
      if (fxTimerRef.current) window.clearTimeout(fxTimerRef.current);
    };
  }, []);

  const isProvisional = !latestResult;
  const previewResult = useMemo(() => {
    if (latestResult) {
      return latestResult.nickname === nickname
        ? latestResult
        : { ...latestResult, nickname: nickname.trim() || '名無しのZ民' };
    }
    return createProvisionalSampleResult(nickname);
  }, [latestResult, nickname]);

  const ownedSet = useMemo(() => new Set(collection.ownedIds), [collection.ownedIds]);
  const ownedCards = useMemo(() => {
    const order = { LR: 0, UR: 1, SSR: 2, SR: 3, R: 4 } as const;
    return TREND_CARDS.filter((c) => ownedSet.has(c.id)).sort(
      (a, b) => order[a.rarity] - order[b.rarity] || a.cardNo - b.cardNo
    );
  }, [ownedSet]);

  const equippedCard: TrendCard | null = useMemo(() => {
    if (!collection.equippedCardId) return null;
    return TREND_CARDS.find((c) => c.id === collection.equippedCardId) ?? null;
  }, [collection.equippedCardId]);

  const equippedTheme = getLicenseTheme(collection.equippedThemeId);
  const unlockedThemeSet = useMemo(
    () => new Set(collection.unlockedThemes ?? ['classic']),
    [collection.unlockedThemes]
  );
  const equippedStamp = getLicenseStamp(collection.equippedStampId);
  const unlockedStampSet = useMemo(
    () => new Set(collection.unlockedStamps ?? ['default']),
    [collection.unlockedStamps]
  );

  // Render live 16:9 & 9:16 assets cleanly whenever any customization changes
  useEffect(() => {
    let cancelled = false;
    const created: RenderedCardAsset[] = [];
    setRendering(true);
    Promise.all([
      renderLicenseCardAsset(
        previewResult,
        allMastered,
        equippedCard,
        challenge,
        customAvatarUrl,
        collection.equippedThemeId,
        collection.equippedStampId,
        avatarStyle
      ),
      renderStoryCardAsset(
        previewResult,
        equippedCard,
        challenge,
        customAvatarUrl,
        collection.equippedThemeId,
        avatarStyle
      ),
    ])
      .then(([lic, story]) => {
        if (cancelled) {
          URL.revokeObjectURL(lic.objectUrl);
          URL.revokeObjectURL(story.objectUrl);
          return;
        }
        created.push(lic, story);
        setLicenseAsset(lic);
        setStoryAsset(story);
        setRendering(false);
      })
      .catch(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      created.forEach((a) => URL.revokeObjectURL(a.objectUrl));
    };
  }, [
    previewResult,
    allMastered,
    equippedCard,
    challenge,
    customAvatarUrl,
    collection.equippedThemeId,
    collection.equippedStampId,
    avatarStyle,
  ]);

  const triggerFx = (label: string, area: HighlightFx['area'], fullFrame: boolean) => {
    if (fxTimerRef.current) window.clearTimeout(fxTimerRef.current);
    setHighlight({ key: Date.now(), label, area, fullFrame });
    fxTimerRef.current = window.setTimeout(() => setHighlight(null), 1700);
  };

  const handlePickTheme = (themeId: LicenseThemeId) => {
    const spec = getLicenseTheme(themeId);
    const alreadyUnlocked = unlockedThemeSet.has(themeId) || spec.costPts === 0;
    const canAfford = collection.zPoints >= spec.costPts;
    onSelectTheme(themeId);
    if (alreadyUnlocked || canAfford) {
      triggerFx(`🎨 ${spec.name} に変更！`, 'frame', true);
    }
  };

  const handlePickStamp = (stampId: LicenseStampId) => {
    const spec = getLicenseStamp(stampId);
    const alreadyUnlocked = unlockedStampSet.has(stampId) || spec.costPts === 0;
    const canAfford = collection.zPoints >= spec.costPts;
    onSelectStamp(stampId);
    if (alreadyUnlocked || canAfford) {
      triggerFx(`💮 ${spec.name} を押印！`, 'profile', false);
    }
  };

  const handlePickCard = (card: TrendCard | null) => {
    if (!card) {
      playTap();
      trackEvent('customizer_card_unequip');
      onEquipCard(null);
      setHighlight(null);
      onToast('トレカの装着を外しました');
      return;
    }
    const already = collection.equippedCardId === card.id;
    if (already) {
      playTap();
      trackEvent('customizer_card_unequip');
      onEquipCard(null);
      setHighlight(null);
      onToast('トレカの装着を外しました');
      return;
    }
    playCorrect();
    trackEvent('customizer_card_equip', { equipped_card_rarity: card.rarity, equipped_card_no: card.cardNo });
    onEquipCard(card.id);
    const meta = RARITY_META[card.rarity];
    const isFull = card.rarity === 'LR' || card.rarity === 'UR';
    triggerFx(`✨ ${meta.equipEffectShort} を反映！`, 'sticker', isFull);
  };

  const flushPendingName = () => {
    if (nameDebounceRef.current) {
      window.clearTimeout(nameDebounceRef.current);
      nameDebounceRef.current = null;
    }
    if (pendingNameRef.current !== null) {
      const val = pendingNameRef.current;
      pendingNameRef.current = null;
      trackEvent('customizer_nickname_edit');
      onNicknameChange(val);
    }
  };

  const handleNameInput = (val: string) => {
    setEditName(val);
    pendingNameRef.current = val;
    if (nameDebounceRef.current) window.clearTimeout(nameDebounceRef.current);
    nameDebounceRef.current = window.setTimeout(() => {
      nameDebounceRef.current = null;
      pendingNameRef.current = null;
      trackEvent('customizer_nickname_edit');
      onNicknameChange(val);
      triggerFx('🪪 名前を更新しました！', 'profile', false);
    }, 280);
  };

  const handleRandomName = () => {
    playTap();
    if (nameDebounceRef.current) {
      window.clearTimeout(nameDebounceRef.current);
      nameDebounceRef.current = null;
    }
    pendingNameRef.current = null;
    trackEvent('customizer_nickname_random');
    const pick = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
    setEditName(pick);
    onNicknameChange(pick);
    triggerFx(`🎲 「${pick}」に変更！`, 'profile', false);
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressAvatarFile(file);
      playCorrect();
      trackEvent('customizer_avatar_upload');
      onCustomAvatarChange(dataUrl);
      triggerFx('📷 顔写真を反映しました！', 'profile', false);
      onToast('免許証のアイコン画像を変更しました！');
    } catch {
      onToast('画像を読み込めませんでした。別の画像をお試しください');
    }
  };

  const activeAsset = aspect === 'x' ? licenseAsset : storyAsset;
  const canNativeFileShare =
    typeof navigator !== 'undefined' &&
    Boolean(activeAsset && navigator.canShare?.({ files: [activeAsset.file] }));

  const handleDownload = () => {
    playTap();
    if (!activeAsset) return;
    trackEvent(aspect === 'x' ? 'customizer_save_png_x' : 'customizer_save_png_story');
    const a = document.createElement('a');
    a.href = activeAsset.objectUrl;
    a.download = activeAsset.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onToast(
      aspect === 'x'
        ? '免許証カード（PNG）を保存しました！'
        : 'ストーリー用9:16画像（PNG）を保存しました！'
    );
  };

  const handleShareX = () => {
    playTap();
    trackEvent('customizer_share_x', { share_archetype: previewResult.archetype.code, share_aspect: aspect });
    const text = buildShareText(previewResult, challenge, avatarStyle);
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareOtherSns = async () => {
    playTap();
    if (!activeAsset) return;
    const text =
      aspect === 'x'
        ? buildShareText(previewResult, challenge, avatarStyle)
        : buildStoryCaption(previewResult, avatarStyle);
    const challengeUrl = buildChallengeUrl(previewResult, avatarStyle);
    const canShareFiles =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.canShare?.({ files: [activeAsset.file] }));
    const plan = buildNativeSharePlan({
      kind: aspect,
      file: activeAsset.file,
      fullText: text,
      challengeUrl,
      canShareFiles,
    });
    trackEvent('customizer_share_native', {
      share_archetype: previewResult.archetype.code,
      share_aspect: aspect,
    });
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

  const handleShareLine = () => {
    playTap();
    trackEvent('customizer_share_line', { share_archetype: previewResult.archetype.code });
    const text = buildShareText(previewResult, challenge, avatarStyle);
    const lineUrl = buildLineShareUrl(text, buildChallengeUrl(previewResult, avatarStyle));
    window.open(lineUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyCaption = async () => {
    playTap();
    const text =
      aspect === 'x'
        ? buildShareText(previewResult, challenge, avatarStyle)
        : buildStoryCaption(previewResult, avatarStyle);
    const ok = await copyTextSafely(text);
    if (ok) {
      trackEvent('customizer_copy_text', { share_aspect: aspect });
    }
    onToast(ok ? 'シェア文面＋URLをコピーしました！' : 'コピーできませんでした');
  };

  return (
    <div className="pop-in customizer-studio">
      {/* Compact Top Bar ONLY when opened standalone from ResultView (avoids double header inside Gacha tab!) */}
      {onBack && (
        <div className="neo-card customizer-header-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                playTap();
                onBack();
              }}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>結果へ戻る</span>
            </button>
            <h1 className="display-font" style={{ margin: 0, fontSize: 18, lineHeight: 1.25 }}>
              免許証カスタムスタジオ
            </h1>
          </div>
          <div
            className="soft-panel mono-font"
            style={{
              padding: '5px 11px',
              fontSize: 13.5,
              fontWeight: 900,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              flexShrink: 0,
            }}
          >
            <Coins size={15} color="#D97706" aria-hidden="true" />
            <span>{collection.zPoints} Z-PT</span>
          </div>
        </div>
      )}

      {/* Main Responsive Split: Sticky Preview (Top on Mobile / Left on PC) + 3-Tab Controls */}
      <div className="customizer-split">
        {/* LIVE STICKY PREVIEW PANEL */}
        <section className="neo-card customizer-preview-panel" aria-label="免許証リアルタイムプレビュー">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 900, fontSize: 13.5 }}>
              <IdentificationCard size={17} color="var(--green-text)" aria-hidden="true" />
              <span>{isProvisional ? '仮免許証プレビュー' : 'リアルタイムプレビュー'}</span>
            </div>
            <div
              className="customizer-aspect-toggle"
              role="group"
              aria-label="プレビュー比率切替"
            >
              <button
                type="button"
                aria-pressed={aspect === 'x'}
                className={aspect === 'x' ? 'active' : ''}
                onClick={() => {
                  playTap();
                  trackEvent('customizer_aspect_x');
                  setAspect('x');
                }}
              >
                🪪 16:9
              </button>
              <button
                type="button"
                aria-pressed={aspect === 'story'}
                className={aspect === 'story' ? 'active' : ''}
                onClick={() => {
                  playTap();
                  trackEvent('customizer_aspect_story');
                  setAspect('story');
                }}
              >
                📱 9:16
              </button>
            </div>
          </div>

          {/* Live Rendered Image Frame with Targeted Spot Highlights */}
          <div className="customizer-preview-stage">
            <button
              type="button"
              className="customizer-preview-btn"
              onClick={() => {
                if (activeAsset && !rendering) {
                  playTap();
                  setZoomOpen(true);
                }
              }}
              aria-label="免許証プレビューを大きく拡大表示"
              style={{
                aspectRatio: aspect === 'x' ? '1200 / 675' : '1080 / 1920',
                maxHeight: aspect === 'story' ? 360 : undefined,
                maxWidth: aspect === 'story' ? 205 : '100%',
              }}
            >
              {activeAsset ? (
                <img
                  src={activeAsset.objectUrl}
                  alt={aspect === 'x' ? 'カスタム中のZ世代認定免許証' : 'カスタム中のストーリー9:16画像'}
                  className="ph-no-capture"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    display: 'block',
                    opacity: rendering ? 0.58 : 1,
                    transition: 'opacity 0.16s ease',
                  }}
                />
              ) : (
                <div style={{ padding: 28, fontSize: 12.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
                  免許証を描画中…
                </div>
              )}

              {activeAsset && !rendering && (
                <span className="customizer-zoom-pill">
                  <ArrowsOutSimple size={12} aria-hidden="true" /> 拡大
                </span>
              )}

              {highlight && (
                <div key={highlight.key} className="equip-anim-overlay" aria-live="polite">
                  <div className="equip-anim-sweep" />
                  {highlight.fullFrame && (
                    <div className="equip-spot-ring" style={{ inset: '0px', borderRadius: 10 }} />
                  )}
                  {highlight.area === 'sticker' && (
                    <div
                      className="equip-spot-ring"
                      style={{
                        ...(aspect === 'x' ? LICENSE_STICKER_PCT : STORY_STICKER_PCT),
                        borderRadius: 8,
                      }}
                    />
                  )}
                  {highlight.area === 'profile' && aspect === 'x' && (
                    <div
                      className="equip-spot-ring"
                      style={{ left: '5.3%', top: '21.5%', width: '24.2%', height: '57.5%', borderRadius: 10 }}
                    />
                  )}
                  <div className="equip-callout-pill" style={{ top: '44%' }}>
                    {highlight.label}
                  </div>
                </div>
              )}
            </button>
          </div>

          {/* Active Setup Status Chips */}
          <div className="customizer-status-chips">
            <span className="customizer-chip">🎨 枠：{equippedTheme.name}</span>
            <span className="customizer-chip">
              🎴 カード：{equippedCard ? `[${equippedCard.rarity}] ${equippedCard.item.name}` : '未装着'}
            </span>
            <span className="customizer-chip">🪪 名前：<span data-clarity-mask="true">{previewResult.nickname}</span></span>
          </div>

          {/* Desktop Save/Share inside Left Preview Column (shown below controls on mobile so sticky preview stays ultra-compact!) */}
          <div className="customizer-desktop-actions">
            {isProvisional ? (
              <div className="soft-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, lineHeight: 1.45 }}>
                  <strong>仮免許証サンプル表示中</strong>（着せ替えは保存されます！）
                </div>
                <button
                  type="button"
                  className="neo-btn neo-btn-sm"
                  style={{ width: 'auto' }}
                  onClick={onGoToQuizHome}
                >
                  <span>検定を受けて本免許を発行</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="neo-btn neo-btn-sm"
                    style={{ whiteSpace: 'nowrap' }}
                    disabled={!activeAsset}
                    onClick={handleDownload}
                  >
                    <DownloadSimple size={16} aria-hidden="true" />
                    <span>PNGを保存</span>
                  </button>
                  <button
                    type="button"
                    className="neo-btn neo-btn-dark neo-btn-sm"
                    style={{ whiteSpace: 'nowrap' }}
                    disabled={!activeAsset}
                    onClick={handleShareOtherSns}
                  >
                    <Export size={15} aria-hidden="true" />
                    <span>
                      {canNativeFileShare
                        ? aspect === 'story'
                          ? 'ストーリーへシェア'
                          : '画像つきシェア'
                        : aspect === 'story'
                          ? '保存＋URLコピー'
                          : '保存＋文面コピー'}
                    </span>
                  </button>
                </div>
                {aspect === 'story' && (
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 800,
                      color: 'var(--ink)',
                      background: 'var(--surface-soft)',
                      border: '1.5px solid rgba(128,128,128,0.22)',
                      borderRadius: 10,
                      padding: '6px 9px',
                      textAlign: 'center',
                      lineHeight: 1.45,
                    }}
                  >
                    共有先で Instagram →「ストーリーズ」を選択。URLはコピーされるのでリンクスタンプに貼れます
                  </div>
                )}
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
                      className="neo-btn neo-btn-white neo-btn-sm"
                      style={{ padding: '7px 6px', fontSize: 12, whiteSpace: 'nowrap' }}
                      onClick={handleShareX}
                    >
                      <ShareNetwork size={14} aria-hidden="true" />
                      <span>𝕏（文面）</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="neo-btn neo-btn-white neo-btn-sm"
                    style={{ padding: '7px 6px', fontSize: 12, whiteSpace: 'nowrap' }}
                    onClick={handleShareLine}
                  >
                    <ChatCircleDots size={14} color="#06C755" aria-hidden="true" />
                    <span>LINEで送る</span>
                  </button>
                  <button
                    type="button"
                    className="neo-btn neo-btn-white neo-btn-sm"
                    style={{ padding: '7px 6px', fontSize: 12, whiteSpace: 'nowrap' }}
                    onClick={handleCopyCaption}
                  >
                    <Copy size={14} aria-hidden="true" />
                    <span>文面コピー</span>
                  </button>
                </div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textAlign: 'center', lineHeight: 1.4 }}>
                  {aspect === 'story'
                    ? canNativeFileShare
                      ? '※共有シートには画像のみ渡し、挑戦状URLを自動コピーします'
                      : '※「保存＋URLコピー」で画像保存とURLコピーを同時に行えます'
                    : canNativeFileShare
                      ? '※画像つきシェアは文面も自動コピー。LINEで送るは文面＋URLを送ります'
                      : '※LINE・𝕏は文面＋URLを送ります。画像は「PNGを保存」して添付できます'}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3-TAB CONTROLS PANEL */}
        <section className="neo-card customizer-controls-panel">
          <div
            role="tablist"
            aria-label="カスタム項目タブ"
            className="customizer-3tabs"
            onKeyDown={(e) => {
              const curIdx = TAB_ORDER.indexOf(activeTab);
              let nextIdx = -1;
              if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % TAB_ORDER.length;
              else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
              else if (e.key === 'Home') nextIdx = 0;
              else if (e.key === 'End') nextIdx = TAB_ORDER.length - 1;
              if (nextIdx >= 0) {
                e.preventDefault();
                playTap();
                setActiveTab(TAB_ORDER[nextIdx]);
                const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                btns[nextIdx]?.focus();
              }
            }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'theme'}
              tabIndex={activeTab === 'theme' ? 0 : -1}
              className={`tab-btn ${activeTab === 'theme' ? 'active' : ''}`}
              onClick={() => {
                playTap();
                trackEvent('customizer_tab_theme');
                setActiveTab('theme');
              }}
            >
              <Palette size={15} aria-hidden="true" />
              <span>枠テーマ<span className="customizer-tab-count"> ({unlockedThemeSet.size}/{LICENSE_THEMES.length})</span></span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'card'}
              tabIndex={activeTab === 'card' ? 0 : -1}
              className={`tab-btn ${activeTab === 'card' ? 'active' : ''}`}
              onClick={() => {
                playTap();
                trackEvent('customizer_tab_card');
                setActiveTab('card');
              }}
            >
              <Star size={15} aria-hidden="true" />
              <span>推しトレカ<span className="customizer-tab-count"> ({ownedCards.length})</span></span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'profile'}
              tabIndex={activeTab === 'profile' ? 0 : -1}
              className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => {
                playTap();
                trackEvent('customizer_tab_profile');
                setActiveTab('profile');
              }}
            >
              <PencilSimple size={15} aria-hidden="true" />
              <span>名前・顔</span>
            </button>
          </div>

          {/* TAB 1: FRAME THEMES (Z-PT UNLOCK & EQUIP) */}
          {activeTab === 'theme' && (
            <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                タップで即着せ替え！未解放テーマは Z-PT で解放できます（一度解放すればずっと自由に変更OK）。
              </div>
              <div className="customizer-theme-grid">
                {LICENSE_THEMES.map((t) => {
                  const unlocked = unlockedThemeSet.has(t.id) || t.costPts === 0;
                  const isEquipped = equippedTheme.id === t.id;
                  const canAfford = collection.zPoints >= t.costPts;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`theme-shop-card customizer-theme-btn ${isEquipped ? 'is-equipped' : ''}`}
                      onClick={() => handlePickTheme(t.id)}
                      style={{ opacity: !unlocked && !canAfford ? 0.72 : 1 }}
                    >
                      <div className="theme-shop-swatch" style={{ background: t.swatch, height: 42 }}>
                        <span
                          style={{
                            background: isEquipped ? '#121A18' : 'rgba(255,255,255,0.92)',
                            color: isEquipped ? '#4ADEAA' : '#121A18',
                            fontSize: 10.5,
                            fontWeight: 900,
                            padding: '2px 8px',
                            borderRadius: 999,
                            border: '1.5px solid #121A18',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          {isEquipped ? (
                            <>
                              <CheckCircle size={12} weight="fill" aria-hidden="true" />
                              <span>装着中</span>
                            </>
                          ) : unlocked ? (
                            '所持済'
                          ) : (
                            <>
                              <Lock size={11} aria-hidden="true" />
                              <span>{t.costPts} Z-PT</span>
                            </>
                          )}
                        </span>
                      </div>
                      <div style={{ padding: '9px 10px', textAlign: 'left', width: '100%' }}>
                        <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--ink)' }}>{t.name}</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 2, lineHeight: 1.4 }}>
                          {isEquipped
                            ? '現在プレビューに反映中'
                            : unlocked
                              ? 'タップで着せ替え'
                              : canAfford
                                ? `タップで ${t.costPts} Z-PT 解放＆装着`
                                : `あと ${t.costPts - collection.zPoints} Z-PT`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {/* Bonus Z-PT Sink: Custom Red Stamp Seal Exchange! */}
              <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 11px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 900 }}>💮 免許証スタンプ印（余ったZ-PTで解放！）</span>
                  <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--green-text)' }}>
                    現在：{equippedStamp.name}
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {LICENSE_STAMPS.map((st) => {
                    const unlocked = unlockedStampSet.has(st.id) || st.costPts === 0;
                    const isEq = equippedStamp.id === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handlePickStamp(st.id)}
                        style={{
                          minHeight: 36,
                          padding: '5px 10px',
                          borderRadius: 999,
                          border: `2px solid ${isEq ? st.color : 'var(--ink)'}`,
                          background: isEq ? '#121A18' : 'var(--card-bg)',
                          color: isEq ? '#4ADEAA' : 'var(--ink)',
                          fontSize: 11.5,
                          fontWeight: 900,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span style={{ color: isEq ? '#FDE68A' : st.color }}>●</span>
                        <span>{st.name}</span>
                        {!unlocked && <span className="mono-font" style={{ fontSize: 10.5, opacity: 0.85 }}>({st.costPts}PT)</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
              {equippedCard && (equippedCard.rarity === 'LR' || equippedCard.rarity === 'UR') && (
                <div className="soft-panel" style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--pink-text)', padding: '8px 10px' }}>
                  💡 いま [{equippedCard.rarity}] カード装着中のため、外枠はカードの{equippedCard.rarity === 'LR' ? '虹ホロ枠' : '金箔枠'}が優先表示されます（帯と内側枠にテーマが反映中！）。
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EQUIP OWNED TRADING CARDS */}
          {activeTab === 'card' && (
            <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                所持トレカを装着すると写真下にステッカーが追加！<strong>LRは虹ホロ枠・URは金箔枠</strong>へ進化します。
              </div>

              {ownedCards.length === 0 ? (
                <div className="soft-panel" style={{ textAlign: 'center', padding: '22px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 900 }}>まだ所持トレカがありません</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    毎日3回無料のトレンドガチャで推しカードを手に入れよう！
                  </div>
                  <button
                    type="button"
                    className="neo-btn neo-btn-yellow neo-btn-sm"
                    style={{ width: 'auto' }}
                    onClick={onOpenGacha}
                  >
                    <Gift size={16} aria-hidden="true" />
                    <span>トレンドガチャを引く</span>
                  </button>
                </div>
              ) : (
                <>
                  <div className="customizer-card-grid">
                    {ownedCards.map((c) => {
                      const isEq = collection.equippedCardId === c.id;
                      const meta = RARITY_META[c.rarity];
                      return (
                        <button
                          key={c.id}
                          type="button"
                          className={`customizer-card-tile ${isEq ? 'is-equipped' : ''}`}
                          onClick={() => handlePickCard(c)}
                        >
                          <TrendCardArt card={c} size={46} />
                          <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                              <span
                                className="mono-font"
                                style={{
                                  fontSize: 10,
                                  fontWeight: 900,
                                  padding: '1px 6px',
                                  borderRadius: 5,
                                  background: meta.badgeBg,
                                  color: meta.badgeText,
                                }}
                              >
                                {c.rarity}
                              </span>
                              {isEq && (
                                <span style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--pink-text)' }}>
                                  ★ 装着中
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12.5, fontWeight: 900, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {c.item.name}
                            </div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--green-text)', marginTop: 1 }}>
                              {meta.equipEffectShort}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: equippedCard ? '1fr 1fr' : '1fr', gap: 8 }}>
                    {equippedCard && (
                      <button
                        type="button"
                        className="neo-btn neo-btn-white neo-btn-sm"
                        onClick={() => handlePickCard(null)}
                      >
                        <X size={15} aria-hidden="true" />
                        <span>カードを外す</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="neo-btn neo-btn-yellow neo-btn-sm"
                      onClick={onOpenGacha}
                    >
                      <Gift size={15} aria-hidden="true" />
                      <span>ガチャでカードを増やす</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: NICKNAME & FACE PHOTO */}
          {activeTab === 'profile' && (
            <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label htmlFor="customizer-name-input" style={{ fontSize: 12.5, fontWeight: 900 }}>
                  免許証に印字するニックネーム（すぐ反映）
                </label>
                <div style={{ display: 'flex', gap: 7 }}>
                  <input
                    id="customizer-name-input"
                    type="text"
                    className="neo-input"
                    data-clarity-mask="true"
                    maxLength={14}
                    placeholder="例：みゆ、渋谷のドパガキ"
                    value={editName}
                    onChange={(e) => handleNameInput(e.target.value)}
                    onBlur={flushPendingName}
                  />
                  <button
                    type="button"
                    className="neo-btn neo-btn-white neo-btn-sm"
                    style={{ width: 'auto', padding: '8px 11px', flexShrink: 0 }}
                    onClick={handleRandomName}
                  >
                    <DiceFive size={17} aria-hidden="true" />
                    <span style={{ fontSize: 11.5 }}>おまかせ</span>
                  </button>
                </div>
              </div>

              <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900 }}>
                  キャラ絵テイスト（ストーリー映え切替）
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }} role="radiogroup" aria-label="キャラ絵テイスト">
                  {(
                    [
                      { id: 'auto' as const, label: '✨ 標準', name: '標準' },
                      { id: 'cute' as const, label: '🎀 キュート', name: 'キュート' },
                      { id: 'cool' as const, label: '😎 クール', name: 'クール' },
                    ]
                  ).map((opt) => {
                    const active = avatarStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`tab-btn ${active ? 'active' : ''}`}
                        style={{ padding: '8px 6px', fontSize: 12, fontWeight: 900 }}
                        onClick={() => {
                          playTap();
                          trackEvent('customizer_avatar_style', { avatar_style: opt.id });
                          onAvatarStyleChange(opt.id);
                          triggerFx(`🎨 テイストを「${opt.name}」に変更！`, 'profile', false);
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                {customAvatarUrl && (
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    ※現在はカスタム写真が表示中です。「キャラ絵に戻す」と反映されます
                  </div>
                )}
              </div>

              <div className="soft-panel" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900 }}>
                  顔写真アイコン（スマホ内の画像OK）
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarFileChange}
                />
                <div style={{ display: 'grid', gridTemplateColumns: customAvatarUrl ? '1fr 1fr' : '1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="neo-btn neo-btn-sm"
                    onClick={() => {
                      playTap();
                      fileInputRef.current?.click();
                    }}
                  >
                    <Camera size={16} aria-hidden="true" />
                    <span>{customAvatarUrl ? '別の写真を選ぶ' : '写真を選ぶ'}</span>
                  </button>
                  {customAvatarUrl && (
                    <button
                      type="button"
                      className="neo-btn neo-btn-white neo-btn-sm"
                      onClick={() => {
                        playTap();
                        trackEvent('customizer_avatar_reset');
                        onCustomAvatarChange(null);
                        triggerFx('✨ 24タイプキャラ絵に戻しました！', 'profile', false);
                        onToast('24タイプ公式キャラ絵に戻しました');
                      }}
                    >
                      <Trash size={15} aria-hidden="true" />
                      <span>キャラ絵に戻す</span>
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Sparkle size={13} color="var(--green-text)" aria-hidden="true" />
                  <span>画像は端末内だけで処理され、外部サーバーへは送信されません（保存した免許証画像に反映され、挑戦状リンク先では上のキャラ絵テイストが表示されます）。</span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Mobile Bottom Save / Share / Issue Real License Card */}
      <div className="neo-card customizer-mobile-actions">
        {isProvisional ? (
          <button
            type="button"
            className="neo-btn neo-btn-sm"
            onClick={onGoToQuizHome}
          >
            <span>検定を受けて本免許を発行する</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className="neo-btn neo-btn-sm"
                style={{ whiteSpace: 'nowrap' }}
                disabled={!activeAsset}
                onClick={handleDownload}
              >
                <DownloadSimple size={16} aria-hidden="true" />
                <span>PNGを保存</span>
              </button>
              <button
                type="button"
                className="neo-btn neo-btn-dark neo-btn-sm"
                style={{ whiteSpace: 'nowrap' }}
                disabled={!activeAsset}
                onClick={handleShareOtherSns}
              >
                <Export size={15} aria-hidden="true" />
                <span>
                  {canNativeFileShare
                    ? aspect === 'story'
                      ? 'ストーリーへシェア'
                      : '画像つきシェア'
                    : aspect === 'story'
                      ? '保存＋URLコピー'
                      : '保存＋文面コピー'}
                </span>
              </button>
            </div>
            {aspect === 'story' && (
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: 'var(--ink)',
                  background: 'var(--surface-soft)',
                  border: '1.5px solid rgba(128,128,128,0.22)',
                  borderRadius: 10,
                  padding: '6px 9px',
                  textAlign: 'center',
                  lineHeight: 1.45,
                }}
              >
                共有先で Instagram →「ストーリーズ」を選択。URLはコピーされるのでリンクスタンプに貼れます
              </div>
            )}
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
                  className="neo-btn neo-btn-white neo-btn-sm"
                  style={{ padding: '7px 6px', fontSize: 12, whiteSpace: 'nowrap' }}
                  onClick={handleShareX}
                >
                  <ShareNetwork size={14} aria-hidden="true" />
                  <span>𝕏（文面）</span>
                </button>
              )}
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ padding: '7px 6px', fontSize: 12, whiteSpace: 'nowrap' }}
                onClick={handleShareLine}
              >
                <ChatCircleDots size={14} color="#06C755" aria-hidden="true" />
                <span>LINEで送る</span>
              </button>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ padding: '7px 6px', fontSize: 12, whiteSpace: 'nowrap' }}
                onClick={handleCopyCaption}
              >
                <Copy size={14} aria-hidden="true" />
                <span>文面コピー</span>
              </button>
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textAlign: 'center', lineHeight: 1.4 }}>
              {aspect === 'story'
                ? canNativeFileShare
                  ? '※共有シートには画像のみ渡し、挑戦状URLを自動コピーします'
                  : '※「保存＋URLコピー」で画像保存とURLコピーを同時に行えます'
                : canNativeFileShare
                  ? '※画像つきシェアは文面も自動コピー。LINEで送るは文面＋URLを送ります'
                  : '※LINE・𝕏は文面＋URLを送ります。画像は「PNGを保存」して添付できます'}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Zoom Modal (Accessible Focus Trap & Scroll Lock) */}
      <Modal
        open={zoomOpen && Boolean(activeAsset)}
        onClose={() => setZoomOpen(false)}
        variant="lightbox"
        ariaLabel="免許証プレビュー拡大"
      >
        {activeAsset && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', maxWidth: 960, gap: 10 }}>
              <span style={{ color: '#FFFFFF', fontWeight: 900, fontSize: 14 }}>
                {aspect === 'x' ? '免許証カード（16:9）' : 'ストーリー用カード（9:16）'}
              </span>
              <button
                type="button"
                className="neo-btn neo-btn-white neo-btn-sm"
                style={{ width: 'auto', padding: '6px 14px' }}
                onClick={() => setZoomOpen(false)}
              >
                <X size={16} aria-hidden="true" />
                <span>閉じる</span>
              </button>
            </div>
            <img
              src={activeAsset.objectUrl}
              alt="拡大表示された免許証"
              className="lightbox-img ph-no-capture"
            />
          </>
        )}
      </Modal>
    </div>
  );
};
