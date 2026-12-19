import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowSquareOut,
  Crown,
  DownloadSimple,
  ShareNetwork,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { renderCompleteCardAsset, RenderedCardAsset } from '../utils/shareCard';
import { getSiteBaseUrl } from '../utils/siteUrl';
import { playSecretCompleteFanfare, playTap } from '../utils/sound';

interface CompleteCelebrationModalProps {
  open: boolean;
  nickname: string;
  totalPulls: number;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const CompleteCelebrationModal: React.FC<CompleteCelebrationModalProps> = ({
  open,
  nickname,
  totalPulls,
  onClose,
  onToast,
}) => {
  const [asset, setAsset] = useState<RenderedCardAsset | null>(null);
  const onCloseRef = useRef(onClose);
  const onToastRef = useRef(onToast);
  onCloseRef.current = onClose;
  onToastRef.current = onToast;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    playSecretCompleteFanfare();

    if (!reduced) {
      import('canvas-confetti')
        .then((mod) => {
          const fire = (originX: number, angle: number) =>
            mod.default({
              particleCount: 65,
              angle,
              spread: 68,
              origin: { x: originX, y: 0.65 },
              colors: ['#FDE68A', '#FF3B8D', '#4ADEAA', '#67E8F9', '#FFFFFF'],
              disableForReducedMotion: true,
            });
          fire(0.15, 60);
          fire(0.85, 120);
          window.setTimeout(() => {
            if (!cancelled) {
              mod.default({
                particleCount: 110,
                spread: 100,
                origin: { y: 0.45 },
                colors: ['#FDE68A', '#F59E0B', '#FF3B8D', '#4ADEAA'],
                disableForReducedMotion: true,
              });
            }
          }, 380);
        })
        .catch(() => {});
    }

    renderCompleteCardAsset(nickname, totalPulls)
      .then((built) => {
        if (cancelled) {
          URL.revokeObjectURL(built.objectUrl);
          return;
        }
        setAsset(built);
      })
      .catch(() => {
        if (!cancelled) onToastRef.current('コンプリート記念証の生成に失敗しました');
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, nickname, totalPulls]);

  useEffect(() => {
    return () => {
      if (asset) URL.revokeObjectURL(asset.objectUrl);
    };
  }, [asset]);

  if (!open || typeof document === 'undefined') return null;

  const shareUrl = getSiteBaseUrl();
  const shareText = [
    `👑 Z世代検定2026のトレカ図鑑、全30種類コンプリートして隠し演出＆限定称号【2026トレンド完全制覇者】を解放した！！`,
    `累計${totalPulls}回開封で完全制覇達成🔥 みんなは何種類集まった？👇`,
    shareUrl,
    '',
    `#Z世代検定2026`,
  ].join('\n');

  const canFileShare = Boolean(asset && navigator.canShare?.({ files: [asset.file] }));

  const handleDownload = () => {
    if (!asset) return;
    playTap();
    const a = document.createElement('a');
    a.href = asset.objectUrl;
    a.download = asset.file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast('全30種コンプリート記念画像（PNG）を保存しました！');
  };

  const handleShareX = () => {
    playTap();
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleNativeShare = async () => {
    if (!asset) return;
    playTap();
    try {
      await navigator.share({
        title: 'Z世代検定2026 全30種完全制覇！',
        text: shareText,
        files: [asset.file],
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload();
      }
    }
  };

  return createPortal(
    <div
      className="secret-complete-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="図鑑全30種コンプリート隠し演出"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="secret-complete-card pop-in">
        <div className="secret-complete-rays" aria-hidden="true" />

        <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="secret-badge-pill mono-font">
              <Sparkle size={14} weight="fill" aria-hidden="true" />
              <span>SECRET COMPLETE UNLOCKED!</span>
            </span>
            <button
              type="button"
              className="icon-btn"
              style={{ minHeight: 34, padding: '4px 9px', background: '#1C2925', color: '#FFFFFF', borderColor: 'rgba(253,230,138,0.5)' }}
              onClick={() => {
                playTap();
                onClose();
              }}
              aria-label="閉じる"
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#FDE68A', fontWeight: 900, fontSize: 13 }}>
              <Crown size={18} weight="fill" aria-hidden="true" />
              <span>限定称号：2026トレンド完全制覇者</span>
            </div>
            <h2 className="display-font" style={{ margin: '4px 0 4px', fontSize: 'clamp(1.35rem, 5vw, 1.75rem)', color: '#FFFFFF' }}>
              全30種類コンプリート達成！
            </h2>
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#D6EDE5' }}>
              記念画像を保存して「全種類集めた！」をSNSで自慢しよう！
            </p>
          </div>

          {asset ? (
            <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
              <img
                src={asset.objectUrl}
                alt="Z世代検定2026 全30種コンプリート記念画像"
                className="ph-no-capture"
                style={{
                  width: 'auto',
                  maxWidth: '100%',
                  maxHeight: '44vh',
                  objectFit: 'contain',
                  borderRadius: 14,
                  border: '2.5px solid #FDE68A',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.55)',
                  display: 'block',
                  margin: '0 auto',
                }}
              />
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '42px 0', color: '#FDE68A', fontWeight: 900 }}>
              ✨ 記念画像を生成中…
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button type="button" className="neo-btn" onClick={handleShareX}>
              <ShareNetwork size={18} aria-hidden="true" />
              <span>𝕏 で「全種類集めた！」をシェア</span>
              <ArrowSquareOut size={15} aria-hidden="true" />
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: canFileShare ? '1fr 1fr' : '1fr', gap: 8 }}>
              <button type="button" className="neo-btn neo-btn-yellow neo-btn-sm" onClick={handleDownload}>
                <DownloadSimple size={17} aria-hidden="true" />
                <span>記念画像を保存（PNG）</span>
              </button>
              {canFileShare && (
                <button type="button" className="neo-btn neo-btn-white neo-btn-sm" onClick={handleNativeShare}>
                  <ShareNetwork size={16} aria-hidden="true" />
                  <span>画像ごとアプリへ送る</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
