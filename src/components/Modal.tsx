import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  maxWidth?: number;
  children: React.ReactNode;
}

/**
 * document.body 直下へ Portal 描画するモーダル
 * - transform を持つ親要素内でも position: fixed が確実に画面中央へ出る
 * - Esc キーで即座に閉じる & 背面スクロールをロック
 */
export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  maxWidth = 420,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      onClick={onClose}
    >
      <div
        className="modal-card pop-in"
        style={{ maxWidth, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};
