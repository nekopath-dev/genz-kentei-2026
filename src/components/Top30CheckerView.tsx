import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { TOP30_RANKING } from '../data/rankings';
import { playTap } from '../utils/sound';

interface Top30CheckerViewProps {
  onComplete: (checked: Set<number>) => void;
}

export const Top30CheckerView: React.FC<Top30CheckerViewProps> = ({ onComplete }) => {
  const [checked, setChecked] = useState<Set<number>>(new Set());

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
      <div className="neo-card" style={{ background: '#E0FAFF', padding: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <span className="sticker-tag" style={{ background: '#141414', color: '#C8FF2E' }}>
            30秒スピード診断
          </span>
          <span className="mono-font" style={{ fontWeight: 900, fontSize: 14 }}>
            {checked.size} / 30 選択中
          </span>
        </div>
        <h2 style={{ margin: '6px 0 4px', fontSize: 19, fontWeight: 900 }}>
          2026年トレンドTOP30
          <br />
          「知ってる・見たことある！」を全部タップ👇
        </h2>
        <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#333' }}>
          サイバーエージェント公式TOP30からあなたのZ世代純度＆界隈タイプを瞬時に計算します！
        </p>
      </div>

      <div className="top30-grid">
        {TOP30_RANKING.map((item, idx) => {
          const isChecked = checked.has(idx);
          return (
            <button
              key={`${item.rank}-${item.name}`}
              className={`top30-tile ${isChecked ? 'checked' : ''}`}
              onClick={() => toggle(idx)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span
                  className="mono-font"
                  style={{
                    fontSize: 11,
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
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    border: '2px solid #141414',
                    background: isChecked ? '#FF2E93' : '#FFFFFF',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isChecked && <Check size={14} strokeWidth={3.5} />}
                </span>
              </div>

              <div style={{ marginTop: 8 }}>
                <div style={{ fontWeight: 900, fontSize: 13.5, lineHeight: 1.3 }}>
                  {item.name}
                </div>
                {item.sub && (
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#444', marginTop: 2 }}>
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
                  fontSize: 10.5,
                  fontWeight: 800,
                  color: '#555',
                }}
              >
                <span>{item.category}</span>
                <span className="mono-font">{item.genZRate}%</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sticky-cta">
        <button
          className="neo-btn neo-btn-pink"
          onClick={() => onComplete(checked)}
          style={{ padding: '15px 18px', fontSize: 16 }}
        >
          <Sparkles size={19} />
          <span>{checked.size}個チェック完了！免許証＆レシートを発行 →</span>
        </button>
      </div>
    </div>
  );
};
