import React, { useEffect, useState } from 'react';
import { Check, Question, Sparkle, X } from '@phosphor-icons/react';
import { TOP30_RANKING, Top30Item } from '../data/rankings';
import { playTap } from '../utils/sound';
import { Modal } from './Modal';

interface Top30CheckerViewProps {
  onProgressChange?: (inProgress: boolean) => void;
  onComplete: (checked: Set<number>) => void;
}

const SECTIONS = [
  { title: '王道メジャー（No.01〜10）', start: 0, end: 10 },
  { title: '定番トレンド（No.11〜20）', start: 10, end: 20 },
  { title: '界隈ディープ（No.21〜30）', start: 20, end: 30 },
];

function getLiveRankHint(count: number): string {
  if (count === 0) return '知ってる項目をタップしてね';
  if (count <= 6) return 'ウォームアップ中…健康脳寄りかも';
  if (count <= 11) return '現在：3級ボーダーレベル';
  if (count <= 15) return '現在：2級Z世代レベル';
  if (count <= 19) return '現在：1級Z世代（ゴールド圏内）';
  return '現在：特級ドパガキ確定圏内';
}

export const Top30CheckerView: React.FC<Top30CheckerViewProps> = ({
  onProgressChange,
  onComplete,
}) => {
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [infoItem, setInfoItem] = useState<Top30Item | null>(null);

  useEffect(() => {
    onProgressChange?.(checked.size > 0);
  }, [checked.size, onProgressChange]);

  const toggle = (idx: number) => {
    playTap();
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <div className="pop-in top30-stage" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="neo-card" style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span className="sticker-tag" style={{ background: '#F59E0B', color: '#121A18' }}>
            TOP30 サクッと診断
          </span>
          <span className="mono-font" style={{ fontWeight: 900, fontSize: 14 }}>
            {checked.size} / 30 選択中
          </span>
        </div>
        <h1 style={{ margin: '6px 0 4px', fontSize: 19, fontWeight: 900, lineHeight: 1.38 }}>
          2026年トレンドTOP30
          <br />
          「知ってる！」を全部タップ
        </h1>
        <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
          わからない項目は右下の「？」ボタンで意味を確認できます。
        </p>
      </section>

      {SECTIONS.map((sec) => (
        <section key={sec.title} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div
            className="soft-panel"
            style={{
              padding: '8px 12px',
              fontWeight: 900,
              fontSize: 13.5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>{sec.title}</span>
            <span className="mono-font" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {TOP30_RANKING.slice(sec.start, sec.end).filter((_, i) => checked.has(sec.start + i)).length}/10
            </span>
          </div>

          <div className="top30-grid">
            {TOP30_RANKING.slice(sec.start, sec.end).map((item, localIdx) => {
              const idx = sec.start + localIdx;
              const isChecked = checked.has(idx);
              return (
                <div key={`${idx}-${item.name}`} style={{ position: 'relative', display: 'flex' }}>
                  <button
                    type="button"
                    aria-pressed={isChecked}
                    className={`top30-tile ${isChecked ? 'checked' : ''}`}
                    style={{ width: '100%', height: '100%', paddingBottom: 46 }}
                    onClick={() => toggle(idx)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span
                        className="mono-font"
                        style={{
                          fontSize: 11,
                          fontWeight: 900,
                          background: isChecked ? '#121A18' : 'var(--surface-soft)',
                          color: isChecked ? '#4ADEAA' : 'var(--ink)',
                          padding: '2px 7px',
                          borderRadius: 6,
                          border: '1.5px solid #141414',
                        }}
                      >
                        No.{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={isChecked ? 'check-dot-pop' : ''}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          border: '2px solid #141414',
                          background: isChecked ? 'var(--pink-btn)' : '#FFFFFF',
                          color: '#FFFFFF',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-hidden="true"
                      >
                        {isChecked && <Check size={14} weight="bold" />}
                      </span>
                    </div>

                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontWeight: 900, fontSize: 13.5, lineHeight: 1.32 }}>
                        {item.name}
                      </div>
                      {item.sub && (
                        <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.78, marginTop: 2 }}>
                          {item.sub}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 6,
                        fontSize: 11,
                        fontWeight: 800,
                        opacity: 0.78,
                      }}
                    >
                      {item.category} ・ {item.genZRate}%
                    </div>
                  </button>

                  {/* 44x44px safe touch target placed at bottom-right away from top-right check! */}
                  <button
                    type="button"
                    className="top30-info-btn"
                    aria-label={`${item.name}の意味を見る`}
                    onClick={(e) => {
                      e.stopPropagation();
                      playTap();
                      setInfoItem(item);
                    }}
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      right: 4,
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      border: 'none',
                      background: 'transparent',
                      color: isChecked ? '#121A18' : 'var(--ink-muted)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Question size={20} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <div className="sticky-cta">
        <div className="neo-card" style={{ padding: '11px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 900 }}>
            <span>{getLiveRankHint(checked.size)}</span>
            <span className="mono-font">{checked.size}/30</span>
          </div>
          <div className="bar-track" style={{ height: 8 }}>
            <div
              className="bar-fill"
              style={{
                width: `${Math.min(100, (checked.size / 22) * 100)}%`,
                background: checked.size >= 16 ? '#F59E0B' : 'var(--lime)',
              }}
            />
          </div>
          <button
            type="button"
            className={`neo-btn ${checked.size > 0 ? 'neo-btn-pink' : 'neo-btn-white'}`}
            onClick={() => onComplete(checked)}
            style={{ padding: '13px 16px', fontSize: 15 }}
          >
            <Sparkle size={19} aria-hidden="true" />
            <span>
              {checked.size > 0
                ? `${checked.size}個選択完了！結果＆カードを発行 →`
                : '0個（1つも知らない）で診断へ →'}
            </span>
          </button>
        </div>
      </div>

      {/* Portal Modal — Always visible in viewport center, Esc closes! */}
      <Modal
        open={Boolean(infoItem)}
        onClose={() => setInfoItem(null)}
        ariaLabelledBy="info-modal-title"
      >
        {infoItem && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="sticker-tag" style={{ background: 'var(--lime)', color: '#121A18' }}>
                総合 {infoItem.rank}位（Z世代回答 {infoItem.genZRate}%）
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 36, padding: '4px 10px' }}
                onClick={() => setInfoItem(null)}
                aria-label="閉じる"
              >
                <X size={15} />
              </button>
            </div>
            <h2 id="info-modal-title" style={{ margin: '0 0 8px', fontSize: 19, fontWeight: 900 }}>
              {infoItem.name}
            </h2>
            <p className="body-copy" style={{ margin: 0 }}>
              {infoItem.shortDesc}
            </p>
          </>
        )}
      </Modal>
    </div>
  );
};
