import React, { useEffect, useState } from 'react';
import { Check, HelpCircle, Sparkles, X } from 'lucide-react';
import { TOP30_RANKING, Top30Item } from '../data/rankings';
import { playTap } from '../utils/sound';

interface Top30CheckerViewProps {
  onProgressChange?: (inProgress: boolean) => void;
  onComplete: (checked: Set<number>) => void;
}

const SECTIONS = [
  { title: '👑 王道メジャー（1〜10位）', start: 0, end: 10, bg: '#FFFBE0' },
  { title: '🔥 定番トレンド（11〜20位）', start: 10, end: 20, bg: '#F2FFE0' },
  { title: '💀 界隈ディープ（21〜30位）', start: 20, end: 30, bg: '#F7F0FF' },
];

function getLiveRankHint(count: number): string {
  if (count === 0) return '知ってる項目をタップしてね👇';
  if (count <= 6) return 'ウォームアップ中…健康脳寄りかも🦕';
  if (count <= 11) return '現在：3級（上世代境界）レベル🔰';
  if (count <= 15) return '現在：2級Z世代レベル⚡';
  if (count <= 19) return '現在：1級Z世代（ゴールド圏内）🔥';
  return '現在：特級ドパガキ確定圏内👑';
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
    <div className="pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <section className="neo-card" style={{ background: '#E0FAFF', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span className="sticker-tag" style={{ background: '#141414', color: '#C8FF2E' }}>
            30秒スピード診断
          </span>
          <span className="mono-font" style={{ fontWeight: 900, fontSize: 14 }}>
            {checked.size} / 30 選択中
          </span>
        </div>
        <h1 style={{ margin: '6px 0 4px', fontSize: 19, fontWeight: 900, lineHeight: 1.38 }}>
          2026年トレンドTOP30
          <br />
          「知ってる！」を全部タップ👇
        </h1>
        <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#2b2b2b' }}>
          わからない項目は右上の <strong>？</strong> で説明を確認できます！
        </p>
      </section>

      {/* 3 Chunked Sections (reduces cognitive fatigue!) */}
      {SECTIONS.map((sec) => (
        <section key={sec.title} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div
            style={{
              background: sec.bg,
              border: '2px solid #141414',
              borderRadius: 12,
              padding: '7px 12px',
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
                <div key={`${item.rank}-${item.name}`} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    aria-pressed={isChecked}
                    className={`top30-tile ${isChecked ? 'checked' : ''}`}
                    style={{ width: '100%' }}
                    onClick={() => toggle(idx)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingRight: 26 }}>
                      <span
                        className="mono-font"
                        style={{
                          fontSize: 11.5,
                          fontWeight: 900,
                          background: isChecked ? '#141414' : '#F0F0F0',
                          color: isChecked ? '#C8FF2E' : '#141414',
                          padding: '2px 7px',
                          borderRadius: 6,
                          border: '1.5px solid #141414',
                        }}
                      >
                        #{item.rank}
                      </span>
                      <span
                        className={isChecked ? 'check-dot-pop' : ''}
                        style={{
                          width: 22,
                          height: 22,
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
                        {isChecked && <Check size={14} strokeWidth={3.5} />}
                      </span>
                    </div>

                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontWeight: 900, fontSize: 13.5, lineHeight: 1.3 }}>
                        {item.name}
                      </div>
                      {item.sub && (
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 2 }}>
                          {item.sub}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 6,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <span>{item.category}</span>
                      <span className="mono-font">{item.genZRate}%</span>
                    </div>
                  </button>

                  {/* Non-intrusive "?" info trigger */}
                  <button
                    type="button"
                    aria-label={`${item.name}の説明を見る`}
                    onClick={(e) => {
                      e.stopPropagation();
                      playTap();
                      setInfoItem(item);
                    }}
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      border: '1.5px solid rgba(20,20,20,0.35)',
                      background: 'rgba(255,255,255,0.9)',
                      color: '#141414',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <HelpCircle size={14} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* Gamified Floating Progress Dock */}
      <div className="sticky-cta">
        <div
          className="neo-card"
          style={{ padding: '11px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, fontWeight: 900 }}>
            <span>{getLiveRankHint(checked.size)}</span>
            <span className="mono-font">{checked.size}/30</span>
          </div>
          <div className="bar-track" style={{ height: 8 }}>
            <div
              className="bar-fill"
              style={{
                width: `${Math.min(100, (checked.size / 22) * 100)}%`,
                background: checked.size >= 16 ? '#FFE600' : 'var(--lime)',
              }}
            />
          </div>
          <button
            type="button"
            className={`neo-btn ${checked.size > 0 ? 'neo-btn-pink' : 'neo-btn-white'}`}
            onClick={() => onComplete(checked)}
            style={{ padding: '13px 16px', fontSize: 15 }}
          >
            <Sparkles size={18} aria-hidden="true" />
            <span>
              {checked.size > 0
                ? `${checked.size}個チェック完了！免許証を発行 →`
                : '0個（1つも知らない）で健康脳診断へ →'}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Description Modal */}
      {infoItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="info-modal-title"
          onClick={() => setInfoItem(null)}
        >
          <div className="modal-card pop-in" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="sticker-tag" style={{ background: 'var(--lime)' }}>
                総合 {infoItem.rank}位（Z世代 {infoItem.genZRate}%）
              </span>
              <button
                type="button"
                className="icon-btn"
                style={{ minHeight: 38, padding: '4px 10px' }}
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
          </div>
        </div>
      )}
    </div>
  );
};
