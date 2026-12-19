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
      <text
        x="50"
        y="53"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="28"
      >
        {card.emoji}
      </text>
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
