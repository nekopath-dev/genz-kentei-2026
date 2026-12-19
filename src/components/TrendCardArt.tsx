import React from 'react';
import { RARITY_META, TrendCard } from '../data/cards';

interface TrendCardArtProps {
  card: TrendCard;
  size?: number;
}

/**
 * 絵文字1文字から脱却した、レアリティ別のカスタム幾何学エンブレム＋モチーフSVG
 */
export const TrendCardArt: React.FC<TrendCardArtProps> = ({ card, size = 64 }) => {
  const meta = RARITY_META[card.rarity];
  const isHigh = card.rarity === 'LR' || card.rarity === 'UR';
  const uid = `tc-${card.cardNo}`;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={card.accentHex} stopOpacity="0.32" />
          <stop offset="100%" stopColor={meta.badgeBg} stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="22"
        fill={`url(#${uid})`}
        stroke="#121A18"
        strokeWidth="4.5"
      />
      {isHigh ? (
        <>
          <polygon
            points="50,11 58,28 77,31 63,44 66,63 50,54 34,63 37,44 23,31 42,28"
            fill="#FFFFFF"
            fillOpacity="0.22"
          />
          <circle cx="50" cy="50" r="32" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="5 4" strokeOpacity="0.6" />
        </>
      ) : (
        <circle cx="50" cy="50" r="30" fill="#FFFFFF" fillOpacity="0.24" />
      )}
      <circle cx="50" cy="50" r="26" fill="#FFFFFF" stroke="#121A18" strokeWidth="3.5" />
      {card.item.name === 'モモンガ' ? (
        /* オリジナル白いふわふわモモンガ風SVG（雲やシマリスと誤認させない！） */
        <g aria-hidden="true">
          {/* ふわふわ尻尾 */}
          <path
            d="M66 60 C74 56 75 43 68 38 C64 35 60 40 61 46"
            fill="#E0F2FE"
            stroke="#121A18"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* 両耳 */}
          <ellipse cx="38" cy="34" rx="5.5" ry="7" fill="#FFFFFF" stroke="#121A18" strokeWidth="2.4" />
          <ellipse cx="62" cy="34" rx="5.5" ry="7" fill="#FFFFFF" stroke="#121A18" strokeWidth="2.4" />
          <ellipse cx="38" cy="35" rx="2.5" ry="3.6" fill="#BAE6FD" />
          <ellipse cx="62" cy="35" rx="2.5" ry="3.6" fill="#BAE6FD" />
          {/* 飛膜＆まるい体 */}
          <path
            d="M32 54 Q30 40 50 38 Q70 40 68 54 Q66 66 50 66 Q34 66 32 54 Z"
            fill="#FFFFFF"
            stroke="#121A18"
            strokeWidth="2.5"
          />
          {/* キラキラ大きな瞳＋ほっぺ */}
          <circle cx="42" cy="50" r="3.4" fill="#121A18" />
          <circle cx="58" cy="50" r="3.4" fill="#121A18" />
          <circle cx="43.2" cy="48.8" r="1.2" fill="#FFFFFF" />
          <circle cx="59.2" cy="48.8" r="1.2" fill="#FFFFFF" />
          <ellipse cx="37" cy="55" rx="3.4" ry="2" fill="#FDA4AF" />
          <ellipse cx="63" cy="55" rx="3.4" ry="2" fill="#FDA4AF" />
          {/* かわいこぶり口 */}
          <path d="M47 55 Q50 58 53 55" fill="none" stroke="#121A18" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      ) : card.item.name === 'パペットスンスン' ? (
        /* 青いふわふわパペット風SVG */
        <g aria-hidden="true">
          <circle cx="50" cy="51" r="16" fill="#2563EB" stroke="#121A18" strokeWidth="2.6" />
          <circle cx="44" cy="45" r="4.5" fill="#FFFFFF" stroke="#121A18" strokeWidth="2" />
          <circle cx="56" cy="45" r="4.5" fill="#FFFFFF" stroke="#121A18" strokeWidth="2" />
          <circle cx="44.8" cy="45.2" r="2" fill="#121A18" />
          <circle cx="56.8" cy="45.2" r="2" fill="#121A18" />
          <ellipse cx="50" cy="52" rx="4.2" ry="3.2" fill="#1D4ED8" stroke="#121A18" strokeWidth="1.8" />
          <path d="M43 58 Q50 63 57 58" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : (
        <text
          x="50"
          y="53"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="28"
        >
          {card.emoji}
        </text>
      )}
      <rect x="60" y="68" width="32" height="19" rx="7" fill="#121A18" />
      <text
        x="76"
        y="80.5"
        textAnchor="middle"
        fontSize="10"
        fontWeight="900"
        fontFamily="JetBrains Mono, monospace"
        fill="#4ADEAA"
      >
        #{String(card.cardNo).padStart(2, '0')}
      </text>
    </svg>
  );
};
